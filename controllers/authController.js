const Customer = require('../models/Customer');
const Manager = require('../models/Manager');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || "loceater_secret_key_123";

exports.register = async (req, res) => {
    const { name, email, phone, password, role } = req.body;

    try {
        console.log(`--- REGISTER REQUEST (${role}) ---`);
        const lowerEmail = email.toLowerCase();
        
        // Normalize role (handle "Manager", "manager", "Customer", etc.)
        const lowerRole = role ? role.toLowerCase() : 'customer';

        // --- 🔒 STEP 1: CHECK FOR DUPLICATES (Email & Phone) ---
        
        // 1. Check Email in BOTH tables
        const emailInCustomer = await Customer.findOne({ email: lowerEmail });
        const emailInManager = await Manager.findOne({ email: lowerEmail });

        if (emailInCustomer || emailInManager) {
            return res.status(400).json({ 
                success: false, 
                message: 'This Email is already registered. Please Login.' 
            });
        }

        // 2. Check Phone in BOTH tables
        const phoneInCustomer = await Customer.findOne({ phone: phone });
        const phoneInManager = await Manager.findOne({ phone: phone });

        if (phoneInCustomer || phoneInManager) {
            return res.status(400).json({ 
                success: false, 
                message: 'This Phone Number is already registered. Please Login.' 
            });
        }

        // --- ✅ STEP 2: CREATE NEW USER ---

        // Encrypt Password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        let newUser;

        // Save based on Normalized Role
        if (lowerRole === 'manager') {
            newUser = new Manager({
                name,
                email: lowerEmail,
                phone,
                password: hashedPassword,
                isManager: true
            });
        } else {
            // Default to Customer
            newUser = new Customer({
                name,
                email: lowerEmail,
                phone,
                password: hashedPassword,
                isManager: false
            });
        }

        await newUser.save();
        console.log(`✅ Saved new ${lowerRole}: ${lowerEmail}`);

        res.json({
            success: true,
            message: "Registration Successful! Please Login."
        });

    } catch (err) {
        console.error("Register Error:", err);
        res.status(500).json({ success: false, message: 'Server Error: ' + err.message });
    }
};

exports.login = async (req, res) => {
    const { email, password } = req.body;

    try {
        console.log("--- LOGIN ATTEMPT ---");
        const lowerEmail = email.toLowerCase();
        
        let user = null;
        let isManager = false;

        // 1. Try finding in Customer table
        user = await Customer.findOne({ email: lowerEmail });

        // 2. If not, try finding in Manager table
        if (!user) {
            user = await Manager.findOne({ email: lowerEmail });
            if (user) isManager = true;
        }

        // 3. User Not Found
        if (!user) {
            return res.status(400).json({ success: false, message: 'User not found. Please Register.' });
        }

        // 4. Verify Password
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ success: false, message: 'Invalid Credentials' });
        }

        console.log(`✅ Logged in as ${isManager ? "MANAGER" : "CUSTOMER"}: ${lowerEmail}`);

        // 5. Generate Token
        const token = jwt.sign(
            { userId: user.id, isManager: isManager }, 
            JWT_SECRET, 
            { expiresIn: '7d' }
        );

        res.json({
            success: true,
            message: "Login Successful",
            token,
            userId: user.id,
            name: user.name,
            isManager: isManager
        });

    } catch (err) {
        console.error("Login Error:", err);
        res.status(500).json({ success: false, message: 'Server Error' });
    }
};