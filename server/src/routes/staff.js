const express = require('express');
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const { getLocationsByDepartment } = require('../realtime/staffLocations');
const router = express.Router();

// GET /api/staff?query=&department=&limit=20
router.get('/', auth, async (req, res) => {
  try {
    const { query = '', department, limit = 20 } = req.query;
    const q = query.trim();
    const filter = { role: 'staff', status: 'approved' };
    if (department) filter.department = department;
    const nameMatch = q ? { fullName: { $regex: q, $options: 'i' } } : {};
    const staff = await User.find({ ...filter, ...nameMatch }).limit(Number(limit));
    res.json(staff.map((s) => ({
      _id: s._id,
      name: s.fullName,
      department: s.department,
      staffCode: s.staffId,
      isClassTeacher: !!s.isClassTeacher,
      classYear: s.yearHandled || undefined,
      classSection: s.sectionHandled || undefined,
    })));
  } catch (e) {
    res.status(500).json({ message: 'Failed to search staff' });
  }
});

// GET /api/staff/locations?department=CSE
router.get('/locations', auth, async (req, res) => {
  try {
    const { department } = req.query;
    const staffList = await User.find({ role: 'staff', status: 'approved' });
    const merged = getLocationsByDepartment(department, staffList);
    res.json(merged);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch locations' });
  }
});

module.exports = router;