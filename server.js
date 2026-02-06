const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

// --- 1. IMPORT ROUTES ---
const authRoutes = require('./routes/authRoutes');
const restaurantRoutes = require('./routes/restaurantRoutes');

const app = express();
const reservationRoutes = require('./routes/reservationRoutes');

// --- 2. MIDDLEWARE ---
app.use(express.json()); 
app.use(cors()); // Critical for Android-to-Server communication

// --- 3. DATABASE CONNECTION ---
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/locapp';

mongoose.connect(MONGO_URI)
    .then(() => console.log("✅ Connected to MongoDB: locapp"))
    .catch(err => console.error("❌ Could not connect to MongoDB", err));

// --- 4. USE ROUTES ---
app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes); // Matches Retrofit paths
app.use('/api/tables', require('./routes/tableRoutes'));
app.use('/api/reservations', reservationRoutes);
app.use('/api/menu', require('./routes/menuRoutes'));
// --- 5. START SERVER ---
const PORT = process.env.PORT || 5000;

// Merged into one professional listener
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server running on port ${PORT}`);
    console.log(`🌐 For Android Emulator, use http://10.0.2.2:${PORT}`);
    console.log(`🏠 For Local Browser, use http://localhost:${PORT}`);
});