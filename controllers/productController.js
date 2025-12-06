// controllers/productController.js
const db = require('../utils/database');

class ProductController {
  // CREATE product
  static createProduct(req, res) {
    const { name, description, price, stock } = req.body;
    
    // Parameterized query to prevent SQL injection (Lecture 7)
    const sql = `INSERT INTO products (name, description, price, stock) VALUES (?, ?, ?, ?)`;
    
    db.run(sql, [name, description, price, stock], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      res.status(201).json({
        id: this.lastID,
        name,
        description,
        price,
        stock
      });
    });
  }

  // READ all products
  static getAllProducts(req, res) {
    const sql = `SELECT * FROM products`;
    db.all(sql, [], (err, rows) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      res.json({ products: rows });
    });
  }

  // READ single product
  static getProductById(req, res) {
    const sql = `SELECT * FROM products WHERE id = ?`;
    db.get(sql, [req.params.id], (err, row) => {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (!row) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ product: row });
    });
  }

  // UPDATE product
  static updateProduct(req, res) {
    const { id } = req.params;
    const { name, description, price, stock } = req.body;
    
    const sql = `
      UPDATE products 
      SET name = ?, description = ?, price = ?, stock = ?
      WHERE id = ?
    `;
    
    db.run(sql, [name, description, price, stock, id], function(err) {
      if (err) {
        return res.status(400).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ message: 'Product updated', changes: this.changes });
    });
  }

  // DELETE product
  static deleteProduct(req, res) {
    const sql = `DELETE FROM products WHERE id = ?`;
    db.run(sql, [req.params.id], function(err) {
      if (err) {
        return res.status(500).json({ error: err.message });
      }
      if (this.changes === 0) {
        return res.status(404).json({ error: 'Product not found' });
      }
      res.json({ message: 'Product deleted', changes: this.changes });
    });
  }
}

module.exports = ProductController;