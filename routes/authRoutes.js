const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/authMiddleware');

// ✅ CORRECT: POST method for these endpoints
router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/logout', authMiddleware, authController.logout);

// Test route
router.get('/test', (req, res) => {
    res.json({ message: 'Auth route working' });
});

module.exports = router;