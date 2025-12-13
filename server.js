require('dotenv').config();
const express = require('express');
const cookieParser = require('cookie-parser');
const path = require('path');

const app = express();
const PORT = 5050;

// Middleware - ORDER MATTERS!
app.use(express.json()); // MUST BE FIRST for JSON parsing
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Debug middleware
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString().split('T')[1].split('.')[0]}] ${req.method} ${req.originalUrl}`);
    next();
});

// Import database AFTER middleware
require('./utils/database');

// Import routes
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const attendanceRoutes = require('./routes/attendanceRoutes');
const departmentRoutes = require('./routes/departmentRoutes');

// API Routes - BEFORE static files!
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeeRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/departments', departmentRoutes);

// Simple test endpoints
app.get('/api/test', (req, res) => {
    res.json({ message: 'GET works!', method: 'GET' });
});

app.post('/api/test', (req, res) => {
    res.json({ message: 'POST works!', method: 'POST', body: req.body });
});

app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'OK', 
        timestamp: new Date().toISOString(),
        routes: ['/api/auth/*', '/api/employees/*', '/api/attendance/*', '/api/departments/*']
    });
});

// Serve static files from public folder (AFTER API routes!)
app.use(express.static('public'));

// Catch-all route for SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Error:', err.message);
    res.status(500).json({ error: err.message });
});

app.listen(PORT, () => {
    console.log(`\n🚀 Server running on http://localhost:${PORT}`);
    console.log(`✅ API Base: http://localhost:${PORT}/api`);
    console.log(`✅ Health Check: http://localhost:${PORT}/api/health`);
    console.log(`✅ Frontend: http://localhost:${PORT}`);
    console.log(`\n📋 Quick Test:`);
    console.log(`curl -X GET http://localhost:${PORT}/api/health`);
    console.log(`curl -X POST http://localhost:${PORT}/api/test -H "Content-Type: application/json" -d '{"test":"data"}'`);
});