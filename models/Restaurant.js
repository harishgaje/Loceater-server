const mongoose = require('mongoose');

const RestaurantSchema = new mongoose.Schema({
    // 🔒 MANAGER LINK (Crucial: This connects the restaurant to the logged-in Manager)
    managerId: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true, 
        unique: true 
    }, 

    // 🏪 BASIC INFO
    name: { type: String, required: true },
    address: { type: String, required: true },
    contactPhone: { type: String, required: true },
    timings: { type: String, required: true }, // e.g., "10:00 AM - 11:00 PM"
    imageUrl: { type: String, default: "" },

    // 🌍 LOCATION (From your code - KEEP THIS for "Nearby" search)
    location: {
        type: { type: String, default: "Point" },
        coordinates: [Number] // [Longitude, Latitude]
    },

    // 🍽️ SEARCH FILTERS
    cuisine: [String], // Array is better: ["Italian", "Pizza"] allows better filtering
    priceRange: { 
        min: { type: Number, default: 0 }, 
        max: { type: Number, default: 0 } 
    },
    
    // ⭐ SOCIAL PROOF
    rating: { type: Number, default: 4.0 },
    badges: [String], // e.g., ["Bestseller", "Pure Veg"]
    
    // 🚦 ADMIN CONTROL
    isApproved: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
});

// ✅ INDEXING (Crucial for fast "Nearby" queries)
RestaurantSchema.index({ location: "2dsphere" });

module.exports = mongoose.model('Restaurant', RestaurantSchema);