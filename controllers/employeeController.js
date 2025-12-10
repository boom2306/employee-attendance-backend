const db = require('../utils/database');

const employeeController = {
  // Add new employee
  createEmployee(req, res) {
    const { employee_code, first_name, last_name, email, department_id, position, hire_date } = req.body;

    if (!employee_code || !first_name || !last_name || !email) {
      return res.status(400).json({ error: 'Required fields: employee_code, first_name, last_name, email' });
    }

    const sql = `
      INSERT INTO employees (employee_code, first_name, last_name, email, department_id, position, hire_date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `;

    db.run(sql, [employee_code, first_name, last_name, email, department_id, position, hire_date], function(err) {
      if (err) return res.status(400).json({ error: err.message });
      res.status(201).json({ message: 'Employee added successfully', employeeId: this.lastID });
    });
  },

  // Get all employees
  getAllEmployees(req, res) {
    const sql = `
      SELECT e.*, d.name as department_name 
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      ORDER BY e.first_name, e.last_name
    `;

    db.all(sql, [], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ employees: rows });
    });
  },

  // Get employee by ID
  getEmployeeById(req, res) {
    const sql = `
      SELECT e.*, d.name as department_name 
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE e.id = ?
    `;

    db.get(sql, [req.params.id], (err, row) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!row) return res.status(404).json({ error: 'Employee not found' });
      res.json({ employee: row });
    });
  },

  // Update employee
  updateEmployee(req, res) {
    const { id } = req.params;
    const updates = req.body;
    
    const fields = Object.keys(updates).map(key => `${key} = ?`).join(', ');
    const values = Object.values(updates);
    values.push(id);

    const sql = `UPDATE employees SET ${fields} WHERE id = ?`;

    db.run(sql, values, function(err) {
      if (err) return res.status(400).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Employee not found' });
      res.json({ message: 'Employee updated successfully' });
    });
  },

  // Delete employee
  deleteEmployee(req, res) {
    const sql = `DELETE FROM employees WHERE id = ?`;
    
    db.run(sql, [req.params.id], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      if (this.changes === 0) return res.status(404).json({ error: 'Employee not found' });
      res.json({ message: 'Employee deleted successfully' });
    });
  }
};

module.exports = employeeController;