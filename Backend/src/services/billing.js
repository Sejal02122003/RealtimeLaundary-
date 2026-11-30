/**
 * Every money calculation: the customer's bill, GST and the driver's pay. All
 * rates come from the admin's billing settings. Nothing here touches the database.
 *
 * Prices do not include GST. Services are supplied where the business is, so GST
 * is split equally into CGST and SGST.
 */

const round2 = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

/** What an offer takes off an item total, in whole rupees. */
function offerDiscount(offer, subtotal) {
  if (subtotal < offer.minimum) return 0;
  const off = offer.type === 'percent' ? Math.floor((subtotal * offer.value) / 100) : offer.value;
  return Math.min(off, subtotal);
}

/** The offer that saves this customer the most, applied automatically. */
function bestOffer(offers, subtotal, isFirstOrder) {
  return offers
    .filter((offer) => offer.active && (!offer.firstOrderOnly || isFirstOrder))
    .map((offer) => ({ code: offer.code, discount: offerDiscount(offer, subtotal) }))
    .filter((offer) => offer.discount > 0)
    .sort((a, b) => b.discount - a.discount)[0];
}

/** Half of the rate each for the centre and the state. */
const halfTax = (taxable, rate) => round2((taxable * rate) / 200);

/** The customer's bill for items worth `subtotal` rupees. */
function computeBill({ subtotal, billing, offer }) {
  const discount = offer?.discount ?? 0;
  const serviceValue = subtotal - discount;
  const { platformFee, freeDeliveryAbove } = billing;
  const freeDelivery = freeDeliveryAbove > 0 && subtotal >= freeDeliveryAbove;
  const deliveryFee = freeDelivery ? 0 : billing.deliveryFee;
  const feeValue = platformFee + deliveryFee;

  const { gst } = billing;
  const serviceRate = gst.enabled ? gst.serviceRate : 0;
  const feeRate = gst.enabled ? gst.feeRate : 0;
  const serviceHalf = halfTax(serviceValue, serviceRate);
  const feeHalf = halfTax(feeValue, feeRate);
  const tax = round2(2 * (serviceHalf + feeHalf));

  // Customers pay whole rupees; the invoice shows the rounding.
  const exact = round2(serviceValue + feeValue + tax);
  const total = Math.round(exact);

  return {
    subtotal,
    discount,
    offerCode: offer?.code ?? '',
    platformFee,
    deliveryFee,
    freeDeliveryAbove,
    tax,
    gst: {
      enabled: gst.enabled,
      serviceRate,
      feeRate,
      sac: gst.sac,
      serviceTaxable: serviceValue,
      feeTaxable: feeValue,
      serviceCgst: serviceHalf,
      serviceSgst: serviceHalf,
      feeCgst: feeHalf,
      feeSgst: feeHalf,
      // Copied onto the order so its invoice never changes later.
      seller: gst.enabled
        ? { legalName: gst.legalName, gstin: gst.gstin, address: gst.address, state: gst.state }
        : undefined,
    },
    roundOff: round2(total - exact),
    total,
  };
}

/**
 * What one trip pays a driver: the distance times the rate per km, less the
 * platform's commission and its GST.
 */
function driverPay(billing, type, distanceKm) {
  const { driver, gst } = billing;
  const perKm = driver[`${type}PerKm`] ?? 0;
  const gross = round2(distanceKm * perKm);
  const commission = round2((gross * driver.commissionRate) / 100);
  const commissionGstRate = gst.enabled && commission > 0 ? gst.feeRate : 0;
  const commissionGst = round2((commission * commissionGstRate) / 100);
  return {
    perKm,
    gross,
    commissionRate: driver.commissionRate,
    commission,
    commissionGstRate,
    commissionGst,
    net: round2(gross - commission - commissionGst),
  };
}

module.exports = { round2, offerDiscount, bestOffer, computeBill, driverPay };
