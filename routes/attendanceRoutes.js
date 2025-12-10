const express = require('express');
const router = express.Router();
const attendanceController = require('../controllers/attendanceController');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/checkin', authMiddleware, attendanceController.checkIn);
router.post('/checkout', authMiddleware, attendanceController.checkOut);
router.get('/employee/:employee_id', authMiddleware, attendanceController.getEmployeeAttendance);
router.get('/daily', authMiddleware, attendanceController.getDailyAttendance);
router.post('/mark', authMiddleware, attendanceController.markAttendance);
router.get('/report/monthly', authMiddleware, attendanceController.generateMonthlyReport);

module.exports = router;