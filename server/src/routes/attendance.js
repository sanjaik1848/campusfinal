const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { markAttendance, getHistory, markSelf } = require('../controllers/attendanceController');
const router = express.Router();

router.post('/mark', auth, requireRole('student'), markAttendance);
router.post('/mark-self', auth, requireRole('student'), markSelf);
router.get('/history', auth, requireRole('student'), getHistory);

module.exports = router;