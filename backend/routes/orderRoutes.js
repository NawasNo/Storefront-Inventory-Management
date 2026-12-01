const express = require('express');
const { checkout, getOrders, getOrderById } = require('../controllers/orderController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(requireAuth);

router.post('/checkout', checkout);
router.get('/', getOrders);
router.get('/:id', getOrderById);

module.exports = router;
