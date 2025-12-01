const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.Mixed },
    productName: { type: String },
    message: { type: String },
    email: { type: String },
    phone: { type: String },
    read: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Notification', notificationSchema);
