const mongoose = require('mongoose');

const COMMISSION_TRIGGERS = {
  delivered_paid: 'Order is delivered and paid',
  delivered: 'Order is delivered',
};

const AUTO_NOTIFICATIONS = {
  orderStatus: 'Order status updates',
  driverAssignment: 'Driver assignment',
  referralJoined: 'Referral joined',
  commissionCredited: 'Commission credited',
};

const slotSchema = new mongoose.Schema(
  { id: String, label: String, start: String, end: String, open: Boolean },
  { _id: false },
);

const slot = (id, label, start, end, open = true) => ({ id, label, start, end, open });

const defaultSlots = () => [
  slot('8-10', '8 – 10 AM', '08:00', '10:00'),
  slot('10-12', '10 AM – 12 PM', '10:00', '12:00'),
  slot('14-16', '2 – 4 PM', '14:00', '16:00'),
  slot('17-19', '5 – 7 PM', '17:00', '19:00', false),
  slot('19-21', '7 – 9 PM', '19:00', '21:00'),
];

const settingsSchema = new mongoose.Schema({
  key: { type: String, default: 'main', unique: true },
  orderRules: {
    minOrder: { type: Number, default: 150 },
    codEnabled: { type: Boolean, default: true },
  },
  slots: { type: [slotSchema], default: defaultSlots },
  // Fees, GST and driver pay. Nothing extra is charged until an admin sets it.
  billing: {
    platformFee: { type: Number, default: 0 },
    pickupFee: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    freeDeliveryAbove: { type: Number, default: 0 }, // 0 means never free
    gst: {
      enabled: { type: Boolean, default: false },
      serviceRate: { type: Number, default: 18 },
      feeRate: { type: Number, default: 18 }, // fees and driver commission
      sac: { type: String, default: '999712' },
      gstin: { type: String, default: '' },
      legalName: { type: String, default: '' },
      address: { type: String, default: '' },
      state: { type: String, default: '' },
    },
    // A trip pays its distance times the rate per km. Drivers cannot be
    // assigned until the rate is set.
    driver: {
      pickupPerKm: { type: Number, default: 0 },
      deliveryPerKm: { type: Number, default: 0 },
      commissionRate: { type: Number, default: 0 },
    },
    // Where trip distances are measured from.
    shop: { address: String, lat: Number, lng: Number },
  },
  // Automatic assignment of trips to drivers by live location.
  dispatch: {
    enabled: { type: Boolean, default: true },
    radiusKm: { type: Number, default: 5 },
    offerSeconds: { type: Number, default: 120 }, // time a driver has to answer
    leadMinutes: { type: Number, default: 60 }, // search starts this long before pickup
  },
  // Nothing is paid out until an admin saves a complete set of rules.
  referral: {
    confirmed: { type: Boolean, default: false },
    levels: { type: [Number], default: () => [null, null, null] },
    trigger: { type: String, enum: Object.keys(COMMISSION_TRIGGERS), default: 'delivered_paid' },
    minOwnOrders: { type: Number, default: null },
    minWithdrawal: { type: Number, default: null },
  },
  autoNotifications: {
    orderStatus: { type: Boolean, default: true },
    driverAssignment: { type: Boolean, default: true },
    referralJoined: { type: Boolean, default: true },
    commissionCredited: { type: Boolean, default: true },
  },
  offerSettings: {
    autoApplyEnabled: { type: Boolean, default: true },
    allowStacking: { type: Boolean, default: false },
    maxStackedOffers: { type: Number, default: 2, min: 1, max: 5 },
    reversalPolicyOnCancel: {
      type: String,
      enum: ['before_pickup_only', 'always_restore', 'never_restore'],
      default: 'before_pickup_only',
    },
    restoreOnRefund: { type: Boolean, default: false },
    reservationTtlMinutes: { type: Number, default: 15, min: 1, max: 120 },
    walletCombinableWithOffers: { type: Boolean, default: true },
    maxWalletUsagePercent: { type: Number, default: 100, min: 0, max: 100 },
    showIneligibleOffers: { type: Boolean, default: true },
  },
});

const Settings = mongoose.model('Settings', settingsSchema);

/** The single settings document, created with defaults on first use. */
async function getSettings() {
  const existing = await Settings.findOne({ key: 'main' });
  if (existing) return existing;
  try {
    return await Settings.create({ key: 'main' });
  } catch (err) {
    // Another request created it first.
    if (err.code === 11000) return Settings.findOne({ key: 'main' });
    throw err;
  }
}

module.exports = { Settings, getSettings, COMMISSION_TRIGGERS, AUTO_NOTIFICATIONS };
