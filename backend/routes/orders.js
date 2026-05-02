const express = require('express');
const router = express.Router();
const { createOrder, getUserOrders, getOrderById, getAllOrders, updateOrderStatus } = require('../controllers/orderController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

router.use(authMiddleware);

router.post('/', createOrder);
router.get('/my', getUserOrders);
router.get('/:id', getOrderById);

// Admin only
router.get('/', adminMiddleware, getAllOrders);
router.patch('/:id/status', adminMiddleware, updateOrderStatus);

module.exports = router;
