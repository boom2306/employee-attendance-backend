const db = require('../utils/database');

const departmentController = {
  // Create department
  createDepartment(req, res) {
    const { name } = req.body;
    if (!name) return res.status(400).json({ error: 'Department name required' });

    const sql = `INSERT INTO departments (name) VALUES (?)`;
    db.run(sql, [name], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.status(201).json({ message: 'Department created', departmentId: this.lastID });
    });
  },

  // Get all departments
  getAllDepartments(req, res) {
    const sql = `
      SELECT d.*, COUNT(e.id) as employee_count
      FROM departments d
      LEFT JOIN employees e ON d.id = e.department_id
      GROUP BY d.id
      ORDER BY d.name
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ departments: rows });
    });
  }
};

module.exports = departmentController;