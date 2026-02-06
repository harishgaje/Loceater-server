const mongoose = require('mongoose');

const MenuSchema = new mongoose.Schema({
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    name: { type: String, required: true },
    description: { type: String },
    price: { type: Number, required: true },
    category: { type: String, required: true }, // e.g., "Starters", "Main Course"
    isVeg: { type: Boolean, default: true },
    imageUrl: { type: String }, // URL or Base64
    isAvailable: { type: Boolean, default: true }
});

module.exports = mongoose.model('Menu', MenuSchema);