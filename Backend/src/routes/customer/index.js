const express = require('express');
const { requireCustomer } = require('../../middleware/customerAuth');

const router = express.Router();

router.use('/auth', require('./auth'));
// Everything below is for signed-in customers only.
router.use(requireCustomer);
router.use('/me', require('./profile'));
router.use(require('./orders'));
router.use(require('./wallet'));

module.exports = router;
