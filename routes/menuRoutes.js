const express = require('express');
const router = express.Router();
const Menu = require('../models/Menu'); // Make sure this path matches your structure

// 1. ADD MENU ITEM (Manager)
router.post('/add', async (req, res) => {
    try {
        const { restaurantId, name, description, price, category, isVeg, imageUrl } = req.body;

        const newItem = new Menu({
            restaurantId,
            name,
            description,
            price,
            category,
            isVeg,
            imageUrl
        });

        await newItem.save();
        res.json({ success: true, msg: "Item Added Successfully!", item: newItem });
    } catch (err) {
        console.error(err);
        res.status(500).json({ success: false, msg: err.message });
    }
});

// 2. GET MENU (Customer & Manager)
router.get('/restaurant/:restId', async (req, res) => {
    try {
        const menu = await Menu.find({ restaurantId: req.params.restId });
        res.json(menu);
    } catch (err) {
        res.status(500).json({ success: false, msg: "Server Error" });
    }
});

module.exports = router;