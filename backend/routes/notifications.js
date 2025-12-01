const express = require('express');
const router = express.Router();
const NotifyRequest = require('../models/NotifyRequest');
const Notification = require('../models/Notification');

// Create a notify request (customer)
router.post('/requests', async (req, res) => {
    try {
        const { productId, productName, name, email, phone, verified } = req.body;
        const nr = await NotifyRequest.create({ productId, productName, name, email, phone, verified: !!verified });
        res.status(201).json({ success: true, request: nr });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Admin: list notify requests
router.get('/requests', async (req, res) => {
    try {
        const list = await NotifyRequest.find().sort({ createdAt: -1 });
        res.json({ success: true, requests: list });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Create notification (internal)
router.post('/', async (req, res) => {
    try {
        const { productId, productName, message, email, phone } = req.body;
        const note = await Notification.create({ productId, productName, message, email, phone });
        res.status(201).json({ success: true, notification: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get notifications for a user by email or phone (query params)
router.get('/', async (req, res) => {
    try {
        const { email, phone } = req.query;
        let filter = {};
        if (email) filter.email = email;
        if (phone) filter.phone = phone;
        // If no email/phone provided, return all (admin)
        const notes = await Notification.find(filter).sort({ createdAt: -1 });
        res.json({ success: true, notifications: notes });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Mark notification read
router.post('/:id/read', async (req, res) => {
    try {
        const note = await Notification.findById(req.params.id);
        if (!note) return res.status(404).json({ success: false, message: 'Notification not found' });
        note.read = true;
        await note.save();
        res.json({ success: true, notification: note });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
