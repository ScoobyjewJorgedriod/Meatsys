const express = require('express');
const router = express.Router();
const Cart = require('../models/Cart');

// Get user cart
router.get('/:userId', async (req, res) => {
    try {
        let cart = await Cart.findOne({ userId: req.params.userId }).populate('items.productId');

        if (!cart) {
            cart = await Cart.create({ userId: req.params.userId, items: [] });
        }

        res.status(200).json({ success: true, cart });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Add to cart
router.post('/add/:userId', async (req, res) => {
    try {
        const { userId } = req.params;
        const { productId, name, icon, price, quantity } = req.body;

        if (!productId || !quantity) {
            return res.status(400).json({ success: false, message: 'Product ID and quantity required' });
        }

        let cart = await Cart.findOne({ userId });

        if (!cart) {
            cart = await Cart.create({
                userId,
                items: [{
                    productId,
                    name,
                    icon,
                    price,
                    quantity
                }]
            });
        } else {
            // Check if item already in cart
            const itemIndex = cart.items.findIndex(item => item.productId.toString() === productId);

            if (itemIndex > -1) {
                cart.items[itemIndex].quantity += quantity;
            } else {
                cart.items.push({
                    productId,
                    name,
                    icon,
                    price,
                    quantity
                });
            }
        }

        cart = await cart.save();

        res.status(200).json({ success: true, cart });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Remove from cart
router.post('/remove/:userId/:productId', async (req, res) => {
    try {
        const { userId, productId } = req.params;

        const cart = await Cart.findOne({ userId });

        if (!cart) {
            return res.status(404).json({ success: false, message: 'Cart not found' });
        }

        cart.items = cart.items.filter(item => item.productId.toString() !== productId);

        await cart.save();

        res.status(200).json({ success: true, cart });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Clear cart
router.post('/clear/:userId', async (req, res) => {
    try {
        const { userId } = req.params;

        await Cart.findOneAndUpdate({ userId }, { items: [] });

        res.status(200).json({ success: true, message: 'Cart cleared' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
