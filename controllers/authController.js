// controllers/authController.js
const db = require('../utils/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET || 'your_secret_key';

const authController = {
  // Register new user
  async register(req, res) {
    try {
      const { username, email, password } = req.body;
      
      // Check required fields
      if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      // Check if user exists
      const checkUserSql = `SELECT * FROM users WHERE username = ? OR email = ?`;
      db.get(checkUserSql, [username, email], async (err, existingUser) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        if (existingUser) {
          return res.status(400).json({ error: 'Username or email already exists' });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);
        
        // Insert new user
        const insertSql = `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`;
        db.run(insertSql, [username, email, hashedPassword], function(err) {
          if (err) {
            return res.status(500).json({ error: err.message });
          }
          
          // Generate JWT token
          const token = jwt.sign(
            { id: this.lastID, username, email },
            JWT_SECRET,
            { expiresIn: '1h' }
          );
          
          // Set cookie
          res.cookie('token', token, {
            httpOnly: true,
            maxAge: 3600000 // 1 hour
          });
          
          res.status(201).json({
            message: 'User registered successfully',
            user: {
              id: this.lastID,
              username,
              email
            }
          });
        });
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // Login user
  async login(req, res) {
    try {
      const { username, password } = req.body;
      
      if (!username || !password) {
        return res.status(400).json({ error: 'Username and password required' });
      }

      // Find user
      const sql = `SELECT * FROM users WHERE username = ?`;
      db.get(sql, [username], async (err, user) => {
        if (err) {
          return res.status(500).json({ error: err.message });
        }
        
        if (!user) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Verify password
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
          return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Generate token
        const token = jwt.sign(
          { id: user.id, username: user.username, email: user.email },
          JWT_SECRET,
          { expiresIn: '1h' }
        );
        
        // Set cookie
        res.cookie('token', token, {
          httpOnly: true,
          maxAge: 3600000
        });
        
        res.json({
          message: 'Login successful',
          user: {
            id: user.id,
            username: user.username,
            email: user.email
          }
        });
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // Logout user
  logout(req, res) {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
  },

  // Get current user profile
  getProfile(req, res) {
    try {
      // User info should be in req.user from middleware
      if (!req.user) {
        return res.status(401).json({ error: 'Not authenticated' });
      }
      
      res.json({ user: req.user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
};

module.exports = authController;