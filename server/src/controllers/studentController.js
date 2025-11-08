const User = require('../models/User');

exports.findMyStaff = async (req, res) => {
  const me = await User.findById(req.user.id);
  if (!me || me.role !== 'student') return res.status(403).json({ message: 'Only students can query staff info' });

  const teacher = await User.findOne({
    role: 'staff',
    isClassTeacher: true,
    yearHandled: me.year,
    sectionHandled: me.section,
    status: 'approved',
  }).select('-passwordHash');

  if (!teacher) return res.status(404).json({ message: 'No class teacher found' });
  res.json({ teacher });
};