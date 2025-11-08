const express = require('express');
const { auth, requireRole } = require('../middleware/auth');
const { getMyClasses, createClass, getAllClasses } = require('../controllers/classesController');
const router = express.Router();

router.get('/my', auth, getMyClasses);
router.post('/', auth, requireRole('admin'), createClass);
router.get('/all', auth, requireRole('admin'), getAllClasses);

module.exports = router;