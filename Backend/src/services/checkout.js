/** Prices a customer's basket and turns it into an order. */
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const { Order } = require('../models/Order');
const { Service, Offer, SERVICE_CATEGORIES } = require('../models/Catalog');
const { Counter, nextNumber } = require('../models/Counter');
const { getSettings } = require('../models/Settings');
const { computeBill, bestOffer } = require('./billing');
const { moveMoney } = require('./wallet');
const { activeZones, placeIn, rulesFor } = require('./zones');
const { dayKey, atTime, addDays } = require('../utils/time');
const { HttpError, text } = require('../utils/http');

const MAX_LINES = 50;
const MAX_QUANTITY = 99;
const PICKUP_DAYS = 4; // today and the next three
const DELIVERY_AFTER_DAYS = 2;
const FIRST_ORDER_NUMBER = 1000;

/** Prices come from the catalogue; the app only says which items and how many. */
async function readItems(input) {
  if (!Array.isArray(input) || !input.length || input.length > MAX_LINES) {
    throw new HttpError(400, 'Add items to your order');
  }
  const quantities = new Map();
  for (const line of input) {
    const qty = Number(line?.qty);
    if (!mongoose.isValidObjectId(line?.id) || !Number.isInteger(qty) || qty < 1 || qty > MAX_QUANTITY) {
      throw new HttpError(400, 'Check the items in your order');
    }
    quantities.set(String(line.id), qty);
  }

  const services = await Service.find({ _id: { $in: [...quantities.keys()] }, available: true });
  if (services.length !== quantities.size) {
    throw new HttpError(409, 'An item is no longer available. Review your basket.');
  }
  return services.map((s) => ({
    serviceId: s._id,
    name: s.name,
    category: s.category,
    unit: s.pricingModel,
    qty: quantities.get(s.id),
    price: s.price,
    amount: s.price * quantities.get(s.id),
  }));
}

/** Charges, minimum order and pickup times follow the zone of `address`. */
async function quote(customer, input, address) {
  const items = await readItems(input);
  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);
  const [settings, zones, offers, hasOrdered] = await Promise.all([
    getSettings(),
    activeZones(),
    Offer.find({ active: true }),
    Order.exists({ customer: customer._id, cancelled: false }),
  ]);
  const { zone, outside } = address ? placeIn(zones, address.location) : { zone: null, outside: false };
  const rules = rulesFor(settings, zone);
  const bill = computeBill({
    subtotal,
    billing: rules.billing,
    offer: bestOffer(offers, subtotal, !hasOrdered),
  });
  return { items, bill, rules, slots: rules.slots, zone, outside };
}

/** The customer's saved address with this id, or null. */
const findAddress = (customer, id) =>
  customer.addresses.id(mongoose.isValidObjectId(id) ? id : null);

function readSchedule(body, slots) {
  const today = dayKey();
  const day = text(body?.pickupDay);
  const days = Array.from({ length: PICKUP_DAYS }, (_, i) => addDays(today, i));
  const slot = slots.find((s) => s.id === text(body?.slot) && s.open);
  if (!days.includes(day) || !slot) throw new HttpError(400, 'Choose a pickup day and time');
  if (atTime(day, slot.start) <= new Date()) {
    throw new HttpError(409, 'That pickup time has passed. Choose another.');
  }
  return { pickupDay: day, pickupSlot: slot.id, deliveryDay: addDays(day, DELIVERY_AFTER_DAYS) };
}

/** "FF-1057". Starts after the highest number already in use. */
async function nextOrderCode() {
  if (!(await Counter.exists({ _id: 'order' }))) {
    const codes = await Order.find().distinct('code');
    const highest = codes.reduce((max, code) => Math.max(max, Number(code.slice(3)) || 0), FIRST_ORDER_NUMBER);
    await Counter.updateOne({ _id: 'order' }, { $setOnInsert: { seq: highest } }, { upsert: true });
  }
  return `FF-${await nextNumber('order')}`;
}

function serviceName(items) {
  const categories = [...new Set(items.map((item) => item.category))];
  return categories.length > 1 ? 'Mixed services' : SERVICE_CATEGORIES[categories[0]];
}

const otp = () => String(crypto.randomInt(0, 10000)).padStart(4, '0');

async function placeOrder(customer, body) {
  const address = findAddress(customer, body?.addressId);
  const { items, bill, rules, slots, zone, outside } = await quote(customer, body?.items, address);
  if (bill.subtotal < rules.minOrder) {
    throw new HttpError(400, `The minimum order is ₹${rules.minOrder}`);
  }
  // The customer must have seen the amount that will be charged.
  if (Number(body?.expectedTotal) !== bill.total) {
    throw new HttpError(409, 'Prices have changed. Check the new total.');
  }

  const method = text(body?.payment);
  if (!['cod', 'wallet'].includes(method)) throw new HttpError(400, 'Choose a payment method');
  if (method === 'cod' && !rules.codEnabled) {
    throw new HttpError(409, 'Cash on delivery is not available');
  }

  if (!address) throw new HttpError(400, 'Choose an address');
  const instructions = text(body?.instructions);
  if (instructions.length > 200) throw new HttpError(400, 'Instructions can have up to 200 characters');
  const schedule = readSchedule(body, slots);

  const { freeDeliveryAbove: _unused, ...money } = bill;
  const draft = {
    ...money,
    ...schedule,
    customer: customer._id,
    customerName: customer.name,
    phone: customer.phone,
    address: address.line,
    area: address.area,
    location: address.location,
    zone: zone ? { id: zone._id, name: zone.name } : undefined,
    outsideZone: outside,
    service: serviceName(items),
    pieces: items.reduce((sum, item) => sum + item.qty, 0),
    items,
    payment: { method, paid: method === 'wallet' },
    instructions,
    pickupOtp: otp(),
    deliveryOtp: otp(),
    placedAt: new Date(),
  };

  const code = await nextOrderCode();
  const payment = { type: 'spent', title: 'Order payment', detail: `#${code}` };
  // The money is taken first, and returned if the order cannot be saved.
  if (method === 'wallet') await moveMoney(customer._id, { ...payment, amount: -bill.total });
  try {
    return await Order.create({ ...draft, code });
  } catch (err) {
    if (method === 'wallet') {
      await moveMoney(customer._id, {
        type: 'refund',
        title: 'Order not placed',
        detail: `#${code}`,
        amount: bill.total,
      });
    }
    throw err;
  }
}

module.exports = { quote, placeOrder, findAddress };
