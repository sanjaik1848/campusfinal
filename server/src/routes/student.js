const express = require('express');
const { auth } = require('../middleware/auth');
const { findMyStaff } = require('../controllers/studentController');
const router = express.Router();

router.get('/staff-info', auth, findMyStaff);
// Alias route requested by mobile prompt
router.get('/class-teacher', auth, findMyStaff);

module.exports = router;