const User = require('../models/User');

exports.me = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-passwordHash');
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({
      id: user._id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      department: user.department,
      year: user.year,
      section: user.section,
      semester: user.semester,
      rollNumber: user.rollNumber,
      staffId: user.staffId,
      status: user.status,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch profile' });
  }
};