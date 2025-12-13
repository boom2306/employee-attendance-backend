const db = require('../utils/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'attendance_secret_123';

const authController = {
    // Register
    async register(req, res) {
        try {
            console.log('Register request received:', req.body);
            
            const { username, email, password } = req.body;
            
            // Validation
            if (!username || !email || !password) {
                return res.status(400).json({ 
                    error: 'Missing fields',
                    required: ['username', 'email', 'password']
                });
            }
            
            // Check if user exists
            const checkSql = 'SELECT * FROM users WHERE username = ? OR email = ?';
            db.get(checkSql, [username, email], async (err, existingUser) => {
                if (err) {
                    console.error('Database error:', err);
                    return res.status(500).json({ error: 'Database error' });
                }
                
                if (existingUser) {
                    return res.status(400).json({ error: 'Username or email already exists' });
                }
                
                // Hash password
                const hashedPassword = await bcrypt.hash(password, 10);
                
                // Insert user
                const insertSql = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
                db.run(insertSql, [username, email, hashedPassword], function(err) {
                    if (err) {
                        console.error('Insert error:', err);
                        return res.status(500).json({ error: 'Failed to create user' });
                    }
                    
                    // Generate token
                    const token = jwt.sign(
                        { id: this.lastID, username, role: 'admin' },
                        JWT_SECRET,
                        { expiresIn: '24h' }
                    );
                    
                    // Set cookie
                    res.cookie('token', token, {
                        httpOnly: true,
                        maxAge: 24 * 60 * 60 * 1000, // 24 hours
                        sameSite: 'lax'
                    });
                    
                    // Send response
                    res.status(201).json({
                        success: true,
                        message: 'User registered successfully',
                        userId: this.lastID
                    });
                });
            });
            
        } catch (error) {
            console.error('Register error:', error);
            res.status(500).json({ error: 'Registration failed' });
        }
    },
    
    // Login
    async login(req, res) {
        try {
            console.log('Login request received:', req.body);
            
            const { username, password } = req.body;
            
            if (!username || !password) {
                return res.status(400).json({ error: 'Username and password required' });
            }
            
            const sql = 'SELECT * FROM users WHERE username = ?';
            db.get(sql, [username], async (err, user) => {
                if (err) {
                    console.error('Database error:', err);
                    return res.status(500).json({ error: 'Database error' });
                }
                
                if (!user) {
                    return res.status(401).json({ error: 'Invalid credentials' });
                }
                
                // Verify password
                const validPassword = await bcrypt.compare(password, user.password);
                if (!validPassword) {
                    return res.status(401).json({ error: 'Invalid credentials' });
                }
                
                // Generate token
                const token = jwt.sign(
                    { id: user.id, username: user.username, role: user.role || 'admin' },
                    JWT_SECRET,
                    { expiresIn: '24h' }
                );
                
                // Set cookie
                res.cookie('token', token, {
                    httpOnly: true,
                    maxAge: 24 * 60 * 60 * 1000,
                    sameSite: 'lax'
                });
                
                // Send response
                res.json({
                    success: true,
                    message: 'Login successful',
                    user: {
                        id: user.id,
                        username: user.username,
                        role: user.role
                    }
                });
            });
            
        } catch (error) {
            console.error('Login error:', error);
            res.status(500).json({ error: 'Login failed' });
        }
    },
    
    // Logout
    logout(req, res) {
        res.clearCookie('token');
        res.json({ success: true, message: 'Logged out successfully' });
    }
};

module.exports = authController;