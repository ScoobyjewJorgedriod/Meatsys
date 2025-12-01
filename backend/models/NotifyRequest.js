const mongoose = require('mongoose');

const notifyRequestSchema = new mongoose.Schema({
    productId: { type: mongoose.Schema.Types.Mixed, required: true },
    productName: { type: String },
    name: { type: String },
    email: { type: String },
    phone: { type: String },
    verified: { type: Boolean, default: false },
    notified: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now },
    notifiedAt: { type: Date }
});

module.exports = mongoose.model('NotifyRequest', notifyRequestSchema);
