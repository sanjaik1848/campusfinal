const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { getPendingStudents, approveStudent, getPendingStaff, approveStaff, getOverviewStats, getAttendanceOverview } = require('../controllers/adminController');
const router = express.Router();

router.get('/pending/students', auth, requireRole('admin'), getPendingStudents);
router.post('/approve/student/:id', auth, requireRole('admin'), approveStudent);
router.get('/pending/staff', auth, requireRole('admin'), getPendingStaff);
router.post('/approve/staff/:id', auth, requireRole('admin'), approveStaff);

router.get('/overview', auth, requireRole('admin'), getOverviewStats);
router.get('/attendance/overview', auth, requireRole('admin'), getAttendanceOverview);

module.exports = router;