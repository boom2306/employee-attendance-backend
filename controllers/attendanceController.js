const db = require('../utils/database');

const attendanceController = {
  // Employee check-in
  checkIn(req, res) {
    const { employee_id, notes } = req.body;
    const currentDate = new Date().toISOString().split('T')[0];
    const currentTime = new Date().toTimeString().split(' ')[0];

    // Check if already checked in
    const checkSql = `SELECT * FROM attendance WHERE employee_id = ? AND date = ?`;
    
    db.get(checkSql, [employee_id, currentDate], (err, existing) => {
      if (err) return res.status(500).json({ error: err.message });
      if (existing) return res.status(400).json({ error: 'Already checked in today' });

      // Standard office hours: 9 AM
      const standardStart = new Date(`2000-01-01T09:00:00`);
      const checkInTime = new Date(`2000-01-01T${currentTime}`);
      const lateDiff = (checkInTime - standardStart) / (1000 * 60);
      
      let status = 'present';
      let lateMinutes = 0;
      
      if (lateDiff > 15) {
        lateMinutes = Math.floor(lateDiff);
        status = 'late';
      }

      const insertSql = `
        INSERT INTO attendance (employee_id, date, check_in, status, late_minutes, notes)
        VALUES (?, ?, ?, ?, ?, ?)
      `;

      db.run(insertSql, [employee_id, currentDate, currentTime, status, lateMinutes, notes], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        res.status(201).json({
          message: 'Checked in successfully',
          attendanceId: this.lastID,
          checkInTime: currentTime,
          status: status,
          lateMinutes: lateMinutes
        });
      });
    });
  },

  // Employee check-out
  checkOut(req, res) {
    const { employee_id } = req.body;
    const currentDate = new Date().toISOString().split('T')[0];
    const currentTime = new Date().toTimeString().split(' ')[0];

    const findSql = `SELECT * FROM attendance WHERE employee_id = ? AND date = ?`;
    
    db.get(findSql, [employee_id, currentDate], (err, attendance) => {
      if (err) return res.status(500).json({ error: err.message });
      if (!attendance) return res.status(400).json({ error: 'No check-in found for today' });
      if (attendance.check_out) return res.status(400).json({ error: 'Already checked out today' });

      // Standard office hours: 5 PM
      const standardEnd = new Date(`2000-01-01T17:00:00`);
      const checkOutTime = new Date(`2000-01-01T${currentTime}`);
      const overtimeDiff = (checkOutTime - standardEnd) / (1000 * 60);
      
      let overtimeMinutes = 0;
      if (overtimeDiff > 0) {
        overtimeMinutes = Math.floor(overtimeDiff);
      }

      const updateSql = `UPDATE attendance SET check_out = ?, overtime_minutes = ? WHERE id = ?`;

      db.run(updateSql, [currentTime, overtimeMinutes, attendance.id], function(err) {
        if (err) return res.status(500).json({ error: err.message });
        
        // Calculate total hours worked
        const totalHours = calculateTotalHours(attendance.check_in, currentTime);
        
        res.json({
          message: 'Checked out successfully',
          checkOutTime: currentTime,
          overtimeMinutes: overtimeMinutes,
          totalHours: totalHours
        });
      });
    });
  },

  // Get employee attendance
  getEmployeeAttendance(req, res) {
    const { employee_id } = req.params;
    const { start_date, end_date, month, year } = req.query;

    let sql = `
      SELECT a.*, e.first_name, e.last_name, e.employee_code
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      WHERE a.employee_id = ?
    `;
    const params = [employee_id];

    if (start_date && end_date) {
      sql += ' AND a.date BETWEEN ? AND ?';
      params.push(start_date, end_date);
    } else if (month && year) {
      sql += ' AND strftime("%m", a.date) = ? AND strftime("%Y", a.date) = ?';
      params.push(month.toString().padStart(2, '0'), year);
    }

    sql += ' ORDER BY a.date DESC';

    db.all(sql, params, (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const summary = {
        totalDays: rows.length,
        presentDays: rows.filter(r => r.status === 'present' || r.status === 'late').length,
        lateDays: rows.filter(r => r.status === 'late').length,
        absentDays: rows.filter(r => r.status === 'absent').length,
        totalOvertimeHours: (rows.reduce((sum, r) => sum + (r.overtime_minutes || 0), 0) / 60).toFixed(2)
      };

      res.json({ attendance: rows, summary: summary });
    });
  },

  // Get daily attendance report
  getDailyAttendance(req, res) {
    const { date } = req.query;
    const targetDate = date || new Date().toISOString().split('T')[0];

    const sql = `
      SELECT a.*, e.first_name, e.last_name, e.employee_code, d.name as department
      FROM attendance a
      JOIN employees e ON a.employee_id = e.id
      LEFT JOIN departments d ON e.department_id = d.id
      WHERE a.date = ?
      ORDER BY e.department_id, e.first_name
    `;

    db.all(sql, [targetDate], (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      const summary = {
        date: targetDate,
        totalEmployees: rows.length,
        present: rows.filter(r => r.status === 'present').length,
        late: rows.filter(r => r.status === 'late').length,
        absent: rows.filter(r => r.status === 'absent').length,
        checkedOut: rows.filter(r => r.check_out !== null).length
      };

      res.json({ summary: summary, records: rows });
    });
  },

  // Generate monthly report
  generateMonthlyReport(req, res) {
    const { month, year } = req.query;
    if (!month || !year) return res.status(400).json({ error: 'Month and year required' });

    const sql = `
      SELECT 
        e.id,
        e.employee_code,
        e.first_name || ' ' || e.last_name as employee_name,
        d.name as department,
        COUNT(a.id) as total_days,
        SUM(CASE WHEN a.status IN ('present', 'late') THEN 1 ELSE 0 END) as present_days,
        SUM(CASE WHEN a.status = 'late' THEN 1 ELSE 0 END) as late_days,
        SUM(CASE WHEN a.status = 'absent' THEN 1 ELSE 0 END) as absent_days,
        SUM(a.overtime_minutes) as total_overtime_minutes
      FROM employees e
      LEFT JOIN departments d ON e.department_id = d.id
      LEFT JOIN attendance a ON e.id = a.employee_id 
        AND strftime('%m', a.date) = ? 
        AND strftime('%Y', a.date) = ?
      WHERE e.status = 'active'
      GROUP BY e.id
      ORDER BY d.name, e.first_name
    `;
    
    const params = [month.toString().padStart(2, '0'), year];

    db.all(sql, params, (err, rows) => {
      if (err) return res.status(500).json({ error: err.message });

      const report = {
        month: month,
        year: year,
        generatedAt: new Date().toISOString(),
        summary: {
          totalEmployees: rows.length,
          totalPresentDays: rows.reduce((sum, r) => sum + r.present_days, 0),
          totalAbsentDays: rows.reduce((sum, r) => sum + r.absent_days, 0),
          totalLateDays: rows.reduce((sum, r) => sum + r.late_days, 0),
          totalOvertimeHours: (rows.reduce((sum, r) => sum + (r.total_overtime_minutes || 0), 0) / 60).toFixed(2)
        },
        employees: rows
      };

      res.json(report);
    });
  },

  // Mark attendance manually (admin)
  markAttendance(req, res) {
    const { employee_id, date, status, check_in, check_out, notes } = req.body;

    if (!employee_id || !date || !status) {
      return res.status(400).json({ error: 'employee_id, date, and status are required' });
    }

    const sql = `
      INSERT OR REPLACE INTO attendance 
      (employee_id, date, check_in, check_out, status, notes)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    db.run(sql, [employee_id, date, check_in, check_out, status, notes], function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ message: 'Attendance marked successfully', attendanceId: this.lastID });
    });
  }
};

// Helper function
function calculateTotalHours(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  
  const start = new Date(`2000-01-01T${checkIn}`);
  const end = new Date(`2000-01-01T${checkOut}`);
  const diff = (end - start) / (1000 * 60 * 60);
  return diff.toFixed(2);
}

module.exports = attendanceController;