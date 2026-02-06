const express = require('express');
const router = express.Router();
const Table = require('../models/Table');
const Reservation = require('../models/Reservation');
const Restaurant = require('../models/Restaurant'); // Required for checking timings

// --- HELPER FUNCTIONS ---

// 1. Parse "9:00 AM", "21:00", "10 PM" to minutes
function parseTimeToMinutes(timeStr) {
    if (!timeStr) return null;
    let time = timeStr.trim().toLowerCase();
    let isPM = time.includes('pm');
    let isAM = time.includes('am');
    time = time.replace('am', '').replace('pm', '').trim();
    let [hours, mins] = time.split(':').map(Number);
    if (isNaN(mins)) mins = 0;
    if (isPM && hours !== 12) hours += 12;
    if (isAM && hours === 12) hours = 0;
    return (hours * 60) + mins;
}

// 2. Check if Restaurant is Open
function isRestaurantOpen(timings, requestedTime) {
    if (!timings) return true; // Assume open if no timings set
    try {
        const parts = timings.split('-').map(t => t.trim());
        if (parts.length !== 2) return true;

        const openMins = parseTimeToMinutes(parts[0]);
        const closeMins = parseTimeToMinutes(parts[1]);
        const reqMins = parseTimeToMinutes(requestedTime);

        if (reqMins === null) return false;

        if (openMins < closeMins) {
            return reqMins >= openMins && reqMins < closeMins;
        } else {
            return reqMins >= openMins || reqMins < closeMins;
        }
    } catch (e) {
        return true;
    }
}

// 3. Check for Reservation Conflict (Assuming 1 Hour Duration)
function isTimeConflict(reqTime, resTime) {
    const reqMins = parseTimeToMinutes(reqTime);
    const resMins = parseTimeToMinutes(resTime);
    if (reqMins === null || resMins === null) return false;
    
    // Conflict if requested time is inside the [Reservation, Reservation + 60mins) window
    return reqMins >= resMins && reqMins < (resMins + 60);
}

// 4. Calculate when table is free (Reservation Time + 1 Hour)
function addHours(timeStr, hoursToAdd) {
    let mins = parseTimeToMinutes(timeStr);
    if (mins === null) return "Unknown";
    mins += (hoursToAdd * 60);
    
    // Convert back to HH:mm 24h format
    let h = Math.floor(mins / 60) % 24;
    let m = mins % 60;
    return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

// ==========================================
//                 ROUTES
// ==========================================

// @route   GET /api/tables/restaurant/:restId
// @desc    Get tables with Status (Reserved/Closed/Available)
router.get('/restaurant/:restId', async (req, res) => {
    try {
        const { date, time } = req.query; // e.g., ?date=2025-05-20&time=19:00
        const restaurantId = req.params.restId;

        // 1. Fetch Basic Data
        const restaurant = await Restaurant.findById(restaurantId);
        const tables = await Table.find({ restaurantId });

        // If no date/time provided, return raw tables
        if (!date || !time) {
            return res.json(tables.map(t => ({ ...t.toObject(), isReserved: false, availableTime: "Now" })));
        }

        // 2. Check if Restaurant is Closed
        if (restaurant && restaurant.timings && !isRestaurantOpen(restaurant.timings, time)) {
            return res.json(tables.map(table => ({
                ...table.toObject(),
                isReserved: true, // Block booking
                availableTime: `Closed (Open: ${restaurant.timings})`
            })));
        }

        // 3. Fetch Reservations for that Day
        const reservations = await Reservation.find({ restaurantId, date });

        // 4. Map Tables with Status
        const tablesWithStatus = tables.map(table => {
            const tableObj = table.toObject();

            // Check for conflict
            const conflict = reservations.find(resv => 
                resv.tableId.toString() === table._id.toString() &&
                resv.status !== 'Rejected' && // Ignore rejected bookings
                resv.status !== 'Completed' &&
                isTimeConflict(time, resv.time)
            );

            if (conflict) {
                tableObj.isReserved = true;
                tableObj.availableTime = addHours(conflict.time, 1); // Free after 1 hour
            } else {
                tableObj.isReserved = false;
                tableObj.availableTime = "Now";
            }

            return tableObj;
        });

        res.json(tablesWithStatus);

    } catch (err) {
        console.error("Get Tables Error:", err);
        res.status(500).send("Server Error");
    }
});

// @route   POST /api/tables/add
// @desc    Add a new table (Manager only)
router.post('/add', async (req, res) => {
    try {
        const { restaurantId, tableNumber, seats } = req.body;

        if (!restaurantId || !tableNumber || !seats) {
            return res.status(400).json({ success: false, msg: "All fields are required" });
        }

        const newTable = new Table({
            restaurantId,
            tableNumber,
            seats,
            isReserved: false
        });

        await newTable.save();
        res.json({ success: true, msg: "Table Added Successfully", table: newTable });

    } catch (err) {
        console.error("Add Table Error:", err);
        res.status(500).json({ success: false, msg: "Server Error" });
    }
});

module.exports = router;