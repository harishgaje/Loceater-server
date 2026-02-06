const mongoose = require('mongoose');

const TableSchema = new mongoose.Schema({
    managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Manager', required: true },
    restaurantId: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    tableNumber: { type: String, required: true }, // e.g., "T1", "A5"
    seats: { type: Number, required: true },       // e.g., 2, 4, 6
    isAvailable: { type: Boolean, default: true },
    // "Canvas" position for later visual mapping
    positionX: { type: Number, default: 0 },       
    positionY: { type: Number, default: 0 },
    shape: { type: String, default: "Square" }     // Square, Round
});

module.exports = mongoose.model('Table', TableSchema);