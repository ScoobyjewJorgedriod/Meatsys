const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const Cart = require('../models/Cart');

// Get all orders (for admin)
router.get('/admin/all', async (req, res) => {
    try {
        const orders = await Order.find().populate('userId', 'name email').populate('items.productId');
        res.status(200).json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get user orders
router.get('/user/:userId', async (req, res) => {
    try {
        const orders = await Order.find({ userId: req.params.userId }).populate('items.productId');
        res.status(200).json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Create order (checkout)
router.post('/', async (req, res) => {
    try {
        const { userId, items, subtotal, tax, total } = req.body;

        if (!userId || !items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'Invalid order data' });
        }

        // Generate order number
        const orderNumber = 'ORD-' + Date.now();

        const order = await Order.create({
            orderNumber,
            userId,
            items,
            subtotal,
            tax,
            total,
            status: 'pending'
        });

        // Clear user's cart
        await Cart.findOneAndUpdate({ userId }, { items: [] });

        res.status(201).json({ success: true, order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Update order status (Admin only)
router.put('/:id', async (req, res) => {
    try {
        const { status } = req.body;

        let order = await Order.findById(req.params.id);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        if (status) order.status = status;

        order = await order.save();

        res.status(200).json({ success: true, order });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Delete order (Admin only)
router.delete('/:id', async (req, res) => {
    try {
        const order = await Order.findByIdAndDelete(req.params.id);

        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        res.status(200).json({ success: true, message: 'Order deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
