// controllers/userController.js
const User = require('../models/userModel');

class UserController {
  // GET all users (admin only)
  static async getAllUsers(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const offset = (page - 1) * limit;
      
      const users = await User.getAll(limit, offset);
      res.json({ users, page, limit });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // GET user by ID
  static async getUserById(req, res) {
    try {
      const user = await User.findById(req.params.id);
      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ user });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // UPDATE user
  static async updateUser(req, res) {
    try {
      const { id } = req.params;
      const updates = req.body;
      
      // Remove password from updates if present
      delete updates.password;
      delete updates.role; // Role changes require special permission
      
      const changes = await User.update(id, updates);
      if (changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      
      const updatedUser = await User.findById(id);
      res.json({ message: 'User updated', user: updatedUser });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }

  // DELETE user
  static async deleteUser(req, res) {
    try {
      const changes = await User.delete(req.params.id);
      if (changes === 0) {
        return res.status(404).json({ error: 'User not found' });
      }
      res.json({ message: 'User deleted successfully' });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
  }
}

module.exports = UserController;