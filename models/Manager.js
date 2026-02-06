const mongoose = require('mongoose');

const ManagerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String },
    password: { type: String, required: true },
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', default: null }, // Link to their restaurant
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Manager', ManagerSchema);