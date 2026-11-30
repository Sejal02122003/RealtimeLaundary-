const express = require('express');
const mongoose = require('mongoose');
const { HttpError, text } = require('../../utils/http');
const { readPoint } = require('../../services/location');

const MAX_ADDRESSES = 10;
// The one address that follows the customer's phone.
const CURRENT_LABEL = 'Current location';

const router = express.Router();

const view = (customer) => ({
  name: customer.name,
  phone: customer.phone,
  referralCode: customer.referralCode,
  addresses: customer.addresses.map(({ id, label, line, area, location }) => ({
    id,
    label,
    line,
    area,
    location: location?.lat === undefined ? null : { lat: location.lat, lng: location.lng },
  })),
  defaultAddressId: String(customer.defaultAddress ?? customer.addresses[0]?._id ?? ''),
});

const respond = (req, res) => res.json({ customer: view(req.customer) });

function field(value, label, max) {
  const result = text(value);
  if (!result || result.length > max) {
    throw new HttpError(400, `Enter the ${label} (up to ${max} characters)`);
  }
  return result;
}

router.get('/', respond);

router.patch('/', async (req, res) => {
  const name = text(req.body?.name);
  if (name.length < 2 || name.length > 40) throw new HttpError(400, 'Enter your name');
  req.customer.name = name;
  await req.customer.save();
  respond(req, res);
});

router.post('/addresses', async (req, res) => {
  if (req.customer.addresses.length >= MAX_ADDRESSES) {
    throw new HttpError(409, `You can save up to ${MAX_ADDRESSES} addresses`);
  }
  const { lat, lng } = req.body?.location ?? {};
  req.customer.addresses.push({
    label: field(req.body?.label, 'name', 20),
    line: field(req.body?.line, 'address', 200),
    area: field(req.body?.area, 'area', 30),
    location: Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : undefined,
  });
  await req.customer.save();
  respond(req, res);
});

/** Saves where the customer is now as their "Current location" address. */
router.post('/addresses/current', async (req, res) => {
  const { lat, lng } = readPoint(req.body?.location);
  const line = field(req.body?.line, 'address', 200);
  const area = field(req.body?.area, 'area', 30);
  const { addresses } = req.customer;
  let address = addresses.find((a) => a.label === CURRENT_LABEL);
  if (!address) {
    if (addresses.length >= MAX_ADDRESSES) {
      throw new HttpError(409, `You can save up to ${MAX_ADDRESSES} addresses`);
    }
    address = addresses.create({ label: CURRENT_LABEL, line, area });
    addresses.push(address);
  }
  address.set({ line, area, location: { lat, lng } });
  await req.customer.save();
  res.json({ customer: view(req.customer), addressId: address.id });
});

router.put('/addresses/default', async (req, res) => {
  const id = req.body?.id;
  if (!mongoose.isValidObjectId(id) || !req.customer.addresses.id(id)) {
    throw new HttpError(404, 'Address not found');
  }
  req.customer.defaultAddress = id;
  await req.customer.save();
  respond(req, res);
});

module.exports = router;
