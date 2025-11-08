const express = require('express');
const { auth } = require('../middleware/auth');
const { enroll, verify } = require('../controllers/faceController');
const router = express.Router();

router.post('/enroll', auth, enroll);
router.post('/verify', auth, verify);

module.exports = router;