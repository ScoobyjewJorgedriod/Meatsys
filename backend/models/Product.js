const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Please provide a product name'],
        trim: true
    },
    icon: {
        type: String,
        required: [true, 'Please provide an icon/emoji']
    },
    image: {
        type: String,
        default: null
    },
    description: {
        type: String,
        required: [true, 'Please provide a description']
    },
    price: {
        type: Number,
        required: [true, 'Please provide a price'],
        min: 0
    },
    stock: {
        type: Number,
        default: 100
    },
    category: {
        type: String,
        default: 'other'
    },
    kilos: {
        type: Number,
        default: 0
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Product', productSchema);
