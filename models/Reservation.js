const mongoose = require('mongoose');

const ReservationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    restaurantId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Restaurant',
        required: true
    },
    tableId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Table', 
        required: true
    },
    date: {
        type: String, // Storing as "YYYY-MM-DD"
        required: true
    },
    time: {
        type: String, // Storing as "HH:MM"
        required: true
    },
    // ✅ ADDED GUESTS FIELD HERE
    guests: {
        type: Number,
        required: true 
    },
    status: {
        type: String,
        enum: ['Pending', 'Confirmed', 'Rejected'],
        default: 'Pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Reservation', ReservationSchema);