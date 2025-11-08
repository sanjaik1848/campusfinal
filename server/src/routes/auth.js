const express = require('express');
const router = express.Router();
const {
  registerStudent,
  registerStaff,
  registerAdmin,
  login,
} = require('../controllers/authController');

router.post('/register/student', registerStudent);
router.post('/register/staff', registerStaff);
router.post('/register/admin', registerAdmin);
router.post('/login', login);

module.exports = router;