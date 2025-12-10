const db = require('../utils/database');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const JWT_SECRET = process.env.JWT_SECRET;

const authController = {
  // Register admin user
  async register(req, res) {
    try {
      const { username, email, password } = req.body;
      
      if (!username || !email || !password) {
        return res.status(400).json({ error: 'All fields are required' });
      }

      const checkSql = `SELECT * FROM users WHERE username = ? OR email = ?`;
      db.get(checkSql, [username, email], async (err, existingUser) => {
        if (err) return res.status(500).json({ error: err.message });
        if (existingUser) return res.status(400).json({ error: 'Username or email already exists' });

        const hashedPassword = await bcrypt.hash(password, 10);
        const insertSql = `INSERT INTO users (username, email, password) VALUES (?, ?, ?)`;
        
        db.run(insertSql, [username, email, hashedPassword], function(err) {
          if (err) return res.status(500).json({ error: err.message });
          
          const token = jwt.sign({ id: this.lastID, username, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });
          
          res.cookie('token', token, { httpOnly: true, maxAge: 86400000 });
          res.status(201).json({ message: 'Admin registered successfully', userId: this.lastID });
        });
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // Login
  async login(req, res) {
    try {
      const { username, password } = req.body;
      if (!username || !password) return res.status(400).json({ error: 'Username and password required' });

      const sql = `SELECT * FROM users WHERE username = ?`;
      db.get(sql, [username], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return res.status(401).json({ error: 'Invalid credentials' });

        const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, JWT_SECRET, { expiresIn: '24h' });
        res.cookie('token', token, { httpOnly: true, maxAge: 86400000 });
        res.json({ message: 'Login successful', user: { id: user.id, username: user.username, role: user.role } });
      });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  },

  // Logout
  logout(req, res) {
    res.clearCookie('token');
    res.json({ message: 'Logged out successfully' });
  }
};

module.exports = authController;