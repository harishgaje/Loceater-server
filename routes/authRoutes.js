const express = require('express');
const router = express.Router();

// Import the controller we just made
const authController = require('../controllers/authController');

// Define the endpoints
// POST http://localhost:5000/api/auth/register
router.post('/register', authController.register);

// POST http://localhost:5000/api/auth/login
router.post('/login', authController.login);

module.exports = router;