const express = require('express');
const router = express.Router();
const Reservation = require('../models/Reservation');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');

// ✅ FIX 1: Import the Customer Model
// (Since you separated User into Manager/Customer, we need the Customer model for reservations)
const Customer = require('../models/Customer'); 

// --- HELPER: Parse Time String to Minutes ---
// Converts "09:30", "9:30 AM", "10 PM" to total minutes for comparison
function parseTimeToMinutes(timeStr) {
    if (!timeStr) return null;
    
    // Normalize string
    let time = timeStr.trim().toLowerCase();
    let isPM = time.includes('pm');
    let isAM = time.includes('am');
    
    // Remove AM/PM text
    time = time.replace('am', '').replace('pm', '').trim();
    
    let [hours, mins] = time.split(':').map(Number);
    if (isNaN(mins)) mins = 0; // Handle cases like "9 AM" (no minutes)

    // Convert 12h to 24h
    if (isPM && hours !== 12) hours += 12;
    if (isAM && hours === 12) hours = 0; // 12 AM is 00:00

    return (hours * 60) + mins;
}

// --- HELPER: Check if Time is Within Range ---
function isRestaurantOpen(timings, requestedTime) {
    if (!timings) return true; // If no timings set, assume open 24/7

    try {
        // Expected format: "9:00 AM - 10:00 PM" or "09:00 - 22:00"
        const parts = timings.split('-').map(t => t.trim());
        if (parts.length !== 2) return true; // Invalid format, skip check

        const openMins = parseTimeToMinutes(parts[0]);
        const closeMins = parseTimeToMinutes(parts[1]);
        const reqMins = parseTimeToMinutes(requestedTime);

        if (reqMins === null) return false;

        // Standard Case: 9 AM to 10 PM (Open < Close)
        if (openMins < closeMins) {
            return reqMins >= openMins && reqMins < closeMins;
        } 
        // Overnight Case: 5 PM to 2 AM (Open > Close)
        else {
            return reqMins >= openMins || reqMins < closeMins;
        }
    } catch (e) {
        console.error("Time Parse Error:", e);
        return true; // Fail safe
    }
}

// 1. BOOK A TABLE (Customer)
// Endpoint: POST /api/reservations/book
router.post('/book', async (req, res) => {
    try {
        console.log("📥 Received Booking Request:", req.body); 

        // 1. Destructure all fields
        const { userId, restaurantId, tableId, date, time, guests } = req.body;

        // 2. Validate Required Fields
        if (!userId || !restaurantId || !tableId || !date || !time || !guests) {
            console.log("❌ Missing Fields:", req.body);
            return res.status(400).json({ success: false, msg: "Missing required fields" });
        }

        // 3. Fetch Restaurant to check Timings
        const restaurant = await Restaurant.findById(restaurantId);
        if (!restaurant) {
            return res.status(404).json({ success: false, msg: "Restaurant not found" });
        }

        // --- 🕒 CHECK OPENING HOURS ---
        if (restaurant.timings && !isRestaurantOpen(restaurant.timings, time)) {
            return res.status(400).json({ 
                success: false, 
                msg: `Restaurant is closed at ${time}. Open hours: ${restaurant.timings}` 
            });
        }

        const newReservation = new Reservation({
            userId,
            restaurantId,
            tableId,
            date,
            time,
            guests, 
            status: "Pending"
        });

        await newReservation.save();
        console.log("✅ Booking Saved!");
        res.json({ success: true, msg: "Booking Request Sent!" });

    } catch (err) {
        console.error("❌ Booking Error:", err);
        res.status(500).json({ success: false, msg: err.message });
    }
});

// 2. GET RESERVATIONS FOR MANAGER
// Endpoint: GET /api/reservations/manager/:managerId
router.get('/manager/:managerId', async (req, res) => {
    try {
        const restaurant = await Restaurant.findOne({ managerId: req.params.managerId });

        if (!restaurant) {
            return res.status(404).json({ success: false, msg: "Restaurant not found" });
        }

        // ✅ FIX 2: Explicitly populate using the Customer model
        // We use 'model: Customer' to override the default 'User' ref in your schema.
        const reservations = await Reservation.find({ restaurantId: restaurant._id })
            .populate({ 
                path: 'userId', 
                model: Customer, // <--- Forces Mongoose to look in 'customers' collection
                select: 'name phone' 
            }) 
            .populate('tableId', 'tableNumber seats') 
            .sort({ createdAt: -1 });

        res.json(reservations);

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

// 3. UPDATE STATUS (Manager Accept/Reject)
router.put('/status/:id', async (req, res) => {
    try {
        const { status } = req.body; 

        let reservation = await Reservation.findById(req.params.id);
        if (!reservation) {
            return res.status(404).json({ success: false, msg: "Reservation not found" });
        }

        reservation.status = status;
        await reservation.save();

        res.json({ success: true, msg: `Reservation ${status}` });

    } catch (err) {
        console.error(err);
        res.status(500).send("Server Error");
    }
});

module.exports = router;