const express = require('express');
const { Order, STAGE } = require('../../models/Order');
const { Service, SERVICE_CATEGORIES } = require('../../models/Catalog');
const { getSettings } = require('../../models/Settings');
const { quote, placeOrder } = require('../../services/checkout');
const { cancelOrder } = require('../../services/orders');
const { billView, invoiceView } = require('../../services/invoices');
const { HttpError, text } = require('../../utils/http');

const LIST_LIMIT = 100;

const router = express.Router();

router.get('/catalog', async (_req, res) => {
  const [services, settings] = await Promise.all([
    Service.find({ available: true }).sort({ _id: 1 }),
    getSettings(),
  ]);
  res.json({
    categories: SERVICE_CATEGORIES,
    services: services.map((s) => ({
      id: s.id,
      category: s.category,
      name: s.name,
      unit: s.pricingModel,
      price: s.price,
    })),
    slots: settings.slots.filter((s) => s.open).map(({ id, label, start }) => ({ id, label, start })),
    rules: {
      minOrder: settings.orderRules.minOrder,
      codEnabled: settings.orderRules.codEnabled,
    },
  });
});

router.post('/quote', async (req, res) => {
  const { items, bill } = await quote(req.customer, req.body?.items);
  res.json({
    items: items.map(({ serviceId, name, qty, amount }) => ({ id: serviceId, name, qty, amount })),
    bill: { ...bill, gst: { ...bill.gst, seller: undefined } },
  });
});

const canCancel = (order) => !order.cancelled && order.stage < STAGE.PICKED_UP;

function view(order, slots) {
  const delivered = order.stage === STAGE.DELIVERED;
  // The latest time each stage was reached.
  const times = {};
  for (const { stage, at } of order.stageTimes) times[stage] = at;

  return {
    code: order.code,
    status: order.cancelled ? 'cancelled' : delivered ? 'delivered' : 'active',
    stage: order.stage,
    times,
    service: order.service,
    pieces: order.pieces,
    items: order.items.map(({ serviceId, name, qty, amount }) => ({ id: serviceId, name, qty, amount })),
    bill: billView(order),
    payment: order.payment.method,
    paid: order.payment.paid,
    refunded: order.refunded,
    refundRequested: Boolean(order.refundRequest),
    placedAt: order.placedAt,
    pickupDay: order.pickupDay ?? null,
    deliveryDay: order.deliveryDay ?? null,
    slotLabel: slots.find((s) => s.id === order.pickupSlot)?.label ?? '',
    address: order.address,
    area: order.area,
    driverName: order.driverName,
    // Only the code for the next hand-over is shown.
    otp:
      order.cancelled || delivered
        ? null
        : order.stage < STAGE.PICKED_UP
          ? { type: 'pickup', code: order.pickupOtp }
          : { type: 'delivery', code: order.deliveryOtp },
    hasInvoice: Boolean(order.invoice?.number),
    canCancel: canCancel(order),
    canRequestRefund:
      !order.cancelled && !canCancel(order) && !order.refundRequest && order.refunded < order.total,
  };
}

/** A customer can only ever reach their own orders. */
async function findOrder(req) {
  const order = await Order.findOne({ code: text(req.params.code), customer: req.customer._id });
  if (!order) throw new HttpError(404, 'Order not found');
  return order;
}

async function respond(res, order, status = 200) {
  const { slots } = await getSettings();
  res.status(status).json({ order: view(order, slots) });
}

router.get('/orders', async (req, res) => {
  const [orders, { slots }] = await Promise.all([
    Order.find({ customer: req.customer._id }).sort({ placedAt: -1 }).limit(LIST_LIMIT),
    getSettings(),
  ]);
  res.json({ orders: orders.map((order) => view(order, slots)) });
});

router.post('/orders', async (req, res) => {
  await respond(res, await placeOrder(req.customer, req.body), 201);
});

router.get('/orders/:code', async (req, res) => {
  await respond(res, await findOrder(req));
});

router.get('/orders/:code/invoice', async (req, res) => {
  const order = await findOrder(req);
  if (!order.invoice?.number) throw new HttpError(404, 'The invoice is ready after delivery');
  res.json({ invoice: invoiceView(order) });
});

router.post('/orders/:code/cancel', async (req, res) => {
  const order = await findOrder(req);
  if (!canCancel(order)) {
    throw new HttpError(409, 'The clothes are already picked up. Ask for a refund instead.');
  }
  await cancelOrder(order);
  await respond(res, await findOrder(req));
});

router.post('/orders/:code/refund-request', async (req, res) => {
  const order = await findOrder(req);
  const reason = text(req.body?.reason);
  if (!reason || reason.length > 300) throw new HttpError(400, 'Tell us what went wrong');
  if (order.cancelled || canCancel(order) || order.refunded >= order.total) {
    throw new HttpError(409, 'A refund cannot be requested for this order');
  }
  if (order.refundRequest) throw new HttpError(409, 'A refund request is already open');
  order.refundRequest = { reason, requestedAt: new Date() };
  await order.save();
  await respond(res, order);
});

module.exports = router;
