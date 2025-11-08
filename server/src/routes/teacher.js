const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { getClassStudents, getAttendanceSummary, getTodayClasses, getStudentAttendance } = require('../controllers/teacherController');
const router = express.Router();

router.get('/class-students', auth, requireRole('staff'), getClassStudents);
router.get('/attendance/summary', auth, requireRole('staff'), getAttendanceSummary);
router.get('/classes/today', auth, requireRole('staff'), getTodayClasses);
router.get('/student-attendance/:studentId', auth, requireRole('staff'), getStudentAttendance);

module.exports = router;