const express = require('express');
const { auth } = require('../middleware/auth');
const { me } = require('../controllers/usersController');
const router = express.Router();

router.get('/me', auth, me);

module.exports = router;