// models/userModel.js
const db = require('../utils/database');
const bcrypt = require('bcryptjs');

class User {
  // CREATE operation (CRUD from Lecture 6)
  static async create(username, email, password, role = 'user') {
    const hashedPassword = await bcrypt.hash(password, 10);
    return new Promise((resolve, reject) => {
      const sql = `INSERT INTO users (username, email, password, role) VALUES (?, ?, ?, ?)`;
      db.run(sql, [username, email, hashedPassword, role], function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }

  // READ operation - Find by username
  static findByUsername(username) {
    return new Promise((resolve, reject) => {
      const sql = `SELECT * FROM users WHERE username = ?`;
      db.get(sql, [username], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  // READ operation - Find by ID
  static findById(id) {
    return new Promise((resolve, reject) => {
      const sql = `SELECT id, username, email, role, created_at FROM users WHERE id = ?`;
      db.get(sql, [id], (err, row) => {
        if (err) reject(err);
        else resolve(row);
      });
    });
  }

  // READ operation - Get all users (with pagination)
  static getAll(limit = 10, offset = 0) {
    return new Promise((resolve, reject) => {
      const sql = `SELECT id, username, email, role, created_at FROM users LIMIT ? OFFSET ?`;
      db.all(sql, [limit, offset], (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  // UPDATE operation
  static update(id, updates) {
    return new Promise((resolve, reject) => {
      const fields = [];
      const values = [];
      
      for (const [key, value] of Object.entries(updates)) {
        fields.push(`${key} = ?`);
        values.push(value);
      }
      
      values.push(id);
      const sql = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;
      
      db.run(sql, values, function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // DELETE operation
  static delete(id) {
    return new Promise((resolve, reject) => {
      const sql = `DELETE FROM users WHERE id = ?`;
      db.run(sql, [id], function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Password verification (using bcryptjs from Lecture 7)
  static async verifyPassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }
}

module.exports = User;