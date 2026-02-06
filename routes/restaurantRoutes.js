const express = require('express');
const router = express.Router();
const Restaurant = require('../models/Restaurant');
// ✅ Uses 'Manager' model since you have separate models
const Manager = require('../models/Manager'); 

// --- HELPER: Haversine Formula for Distance ---
function getDistanceFromLatLonInKm(lat1, lon1, lat2, lon2) {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat1)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

function deg2rad(deg) {
    return deg * (Math.PI / 180);
}

// @route   GET /api/restaurants/nearby
// @desc    Get restaurants sorted by distance
router.get('/nearby', async (req, res) => {
    try {
        const { lat, lng } = req.query;

        if (!lat || !lng) {
            return res.status(400).json({ msg: "Latitude and Longitude required" });
        }

        const userLat = parseFloat(lat);
        const userLng = parseFloat(lng);

        const restaurants = await Restaurant.find({});

        const nearbyRestaurants = restaurants.map(rest => {
            let restLat = rest.lat;
            let restLng = rest.lng;
            if (rest.location && rest.location.coordinates) {
                restLng = rest.location.coordinates[0];
                restLat = rest.location.coordinates[1];
            }

            const dist = getDistanceFromLatLonInKm(userLat, userLng, restLat, restLng);

            return {
                ...rest._doc,
                lat: restLat,
                lng: restLng,
                distanceValue: dist,
                distance: dist.toFixed(1) + " km",
                cuisine: rest.cuisine || [],
                priceRange: rest.priceRange || { min: 100, max: 500 }
            };
        })
        .filter(r => r.distanceValue <= 10000.0) 
        .sort((a, b) => a.distanceValue - b.distanceValue);

        res.json(nearbyRestaurants);

    } catch (err) {
        console.error("Nearby Error:", err.message);
        res.status(500).send("Server Error");
    }
});

// @route   GET /api/restaurants
// @desc    Get All Restaurants
router.get('/', async (req, res) => {
    try {
        const { lat, lng } = req.query;
        let userLat = null;
        let userLng = null;

        if (lat && lng) {
            userLat = parseFloat(lat);
            userLng = parseFloat(lng);
        }

        const restaurants = await Restaurant.find().sort({ createdAt: -1 });

        const formatted = restaurants.map(rest => {
            let restLat = rest.lat;
            let restLng = rest.lng;
            if (rest.location && rest.location.coordinates) {
                restLng = rest.location.coordinates[0];
                restLat = rest.location.coordinates[1];
            }

            let distString = "N/A";
            if (userLat !== null && userLng !== null) {
                const dist = getDistanceFromLatLonInKm(userLat, userLng, restLat, restLng);
                distString = dist.toFixed(1) + " km";
            }

            return {
                ...rest._doc,
                lat: restLat,
                lng: restLng,
                distance: distString,
                cuisine: rest.cuisine || [],
                priceRange: rest.priceRange || { min: 100, max: 500 }
            };
        });

        res.json(formatted);
    } catch (err) {
        res.status(500).json({ success: false, msg: err.message });
    }
});

// @route   POST /api/restaurants/register
// @desc    Register a new restaurant
router.post('/register', async (req, res) => {
    const { managerId, name, cuisine, address, timings, contactPhone, imageUrl, lat, lng } = req.body;

    try {
        const existingRestaurant = await Restaurant.findOne({ managerId });
        if (existingRestaurant) {
            return res.status(400).json({ success: false, msg: 'Manager already owns a restaurant' });
        }

        const cuisineArray = cuisine ? cuisine.split(',').map(item => item.trim()) : [];
        
        const locationData = {
            type: "Point",
            coordinates: [lng ? parseFloat(lng) : 0, lat ? parseFloat(lat) : 0]
        };

        const newRestaurant = new Restaurant({
            managerId,
            name,
            address,
            // ✅ FIX: Map 'contactPhone' (from Android) to 'phone' (Database Schema)
            phone: contactPhone, 
            timings,
            imageUrl: imageUrl || "",
            cuisine: cuisineArray,
            location: locationData, 
            isApproved: true,
            lat: lat ? parseFloat(lat) : 0,
            lng: lng ? parseFloat(lng) : 0
        });

        await newRestaurant.save();

        // ✅ Update Manager model
        await Manager.findByIdAndUpdate(managerId, { restaurantId: newRestaurant._id });

        res.json({ success: true, msg: 'Restaurant Registered Successfully', restaurant: newRestaurant });

    } catch (err) {
        console.error("Error registering restaurant:", err);
        res.status(500).json({ success: false, msg: 'Server Error: ' + err.message });
    }
});

// @route   PUT /api/restaurants/update/:managerId
// @desc    Update existing restaurant details
router.put('/update/:managerId', async (req, res) => {
    try {
        const { name, cuisine, address, timings, contactPhone, imageUrl, lat, lng } = req.body;
        
        const updateData = {
            name,
            address,
            phone: contactPhone, // Map correctly
            timings,
            imageUrl,
            cuisine: cuisine ? cuisine.split(',') : [],
            lat: lat ? parseFloat(lat) : 0,
            lng: lng ? parseFloat(lng) : 0,
            location: {
                type: "Point",
                coordinates: [lng ? parseFloat(lng) : 0, lat ? parseFloat(lat) : 0]
            }
        };

        const updatedRestaurant = await Restaurant.findOneAndUpdate(
            { managerId: req.params.managerId },
            updateData,
            { new: true }
        );

        if (!updatedRestaurant) {
            return res.status(404).json({ success: false, msg: "Restaurant not found" });
        }

        res.json({ success: true, msg: "Profile Updated!", restaurant: updatedRestaurant });

    } catch (err) {
        res.status(500).json({ success: false, msg: err.message });
    }
});

// @route   GET /api/restaurants/manager/:managerId
// @desc    Get Manager's Restaurant (Sends full object for "My Restaurant" fix)
router.get('/manager/:managerId', async (req, res) => {
    try {
        const restaurant = await Restaurant.findOne({ managerId: req.params.managerId });
        
        if (!restaurant) {
            return res.json({ success: false, exists: false });
        }

        res.json({ 
            success: true, 
            exists: true, 
            restaurantId: restaurant._id, 
            restaurant: restaurant // ✅ Sends Full Object
        });

    } catch (err) {
        res.status(500).json({ success: false, msg: err.message });
    }
});

module.exports = router;