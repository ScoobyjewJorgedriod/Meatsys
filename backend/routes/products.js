const express = require('express');
const router = express.Router();
const Product = require('../models/Product');
const NotifyRequest = require('../models/NotifyRequest');
const Notification = require('../models/Notification');

// Get all products
router.get('/', async (req, res) => {
    try {
        const products = await Product.find();
        res.status(200).json({ success: true, products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get product by ID
router.get('/:id', async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        res.status(200).json({ success: true, product });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Create product (Admin only)
router.post('/', async (req, res) => {
    try {
        const { name, icon, image, description, price, stock, category, kilos } = req.body;

        if (!name || !icon || !description || !price) {
            return res.status(400).json({ success: false, message: 'All fields are required' });
        }

        const product = await Product.create({
            name,
            icon,
            image: image || null,
            description,
            price,
            stock: stock || 100,
            category: category || 'other',
            kilos: kilos || 0
        });

        res.status(201).json({ success: true, product });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Update product (Admin only)
router.put('/:id', async (req, res) => {
    try {
        let product = await Product.findById(req.params.id);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        const { name, icon, image, description, price, stock, category, kilos } = req.body;

        if (name) product.name = name;
        if (icon) product.icon = icon;
        if (image) product.image = image;
        if (description) product.description = description;
        if (price) product.price = price;
        if (stock !== undefined) product.stock = stock;
        if (category) product.category = category;
        if (kilos !== undefined) product.kilos = kilos;

        // detect stock increase from <=0 to >0
        const prevStock = product.stock;

        product = await product.save();

        // If restocked, process notify requests server-side
        try {
            const newStock = product.stock;
            if ((prevStock === undefined || prevStock <= 0) && newStock > 0) {
                // find pending notify requests for this product
                const requests = await NotifyRequest.find({ productId: req.params.id, notified: false });
                let notificationsCreated = 0;
                for (const reqItem of requests) {
                    const note = new Notification({
                        productId: req.params.id,
                        productName: product.name,
                        message: `${product.name} is back in stock!`,
                        email: reqItem.email || null,
                        phone: reqItem.phone || null
                    });
                    await note.save();
                    reqItem.notified = true;
                    reqItem.notifiedAt = new Date();
                    await reqItem.save();
                    notificationsCreated++;
                    // TODO: integrate SMS/email sender here (SendGrid/Twilio)
                }
                // create staff notification summarizing
                if (notificationsCreated > 0) {
                    const staffNote = new Notification({
                        productId: req.params.id,
                        productName: product.name,
                        message: `${product.name} was restocked and ${notificationsCreated} notify request(s) were processed.`,
                        email: null,
                        phone: null
                    });
                    await staffNote.save();
                }
            }
        } catch (notifyErr) {
            console.error('Error processing notify requests:', notifyErr);
        }

        res.status(200).json({ success: true, product });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Delete product (Admin only)
router.delete('/:id', async (req, res) => {
    try {
        const product = await Product.findByIdAndDelete(req.params.id);

        if (!product) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }

        res.status(200).json({ success: true, message: 'Product deleted successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
