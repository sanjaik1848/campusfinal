const Class = require('../models/Class');
const User = require('../models/User');

exports.getMyClasses = async (req, res) => {
  try {
    const classes = await Class.find({ students: req.user.id });
    res.json({ classes });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch classes' });
  }
};

// Admin: create a class
exports.createClass = async (req, res) => {
  try {
    const {
      name,
      subject,
      teacherId,
      students = [],
      startTime,
      endTime,
      ipAddress,
      latitude,
      longitude,
      radiusMeters,
      requireFace = false,
      autoAssign = false,
    } = req.body;

    if (!name || !subject || !teacherId) {
      return res.status(400).json({ message: 'name, subject, teacherId are required' });
    }

    const teacher = await User.findById(teacherId);
    if (!teacher || teacher.role !== 'staff' || teacher.status !== 'approved') {
      return res.status(400).json({ message: 'Invalid teacherId' });
    }

    let studentIds = Array.isArray(students) ? students : [];
    if (autoAssign && teacher.isClassTeacher && teacher.yearHandled && teacher.sectionHandled) {
      const auto = await User.find({
        role: 'student',
        status: 'approved',
        year: teacher.yearHandled,
        section: teacher.sectionHandled,
      }).select('_id');
      studentIds = auto.map((s) => s._id);
    }

    const cls = await Class.create({
      name,
      subject,
      teacherId,
      students: studentIds,
      startTime,
      endTime,
      assignedIP: ipAddress,
      latitude,
      longitude,
      radius: radiusMeters != null ? radiusMeters : undefined,
      requireFace: !!requireFace,
    });

    res.status(201).json({ message: 'Class created', class: cls });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create class' });
  }
};

// Admin: list all classes (basic)
exports.getAllClasses = async (req, res) => {
  try {
    const classes = await Class.find({}).populate('teacherId', 'fullName department');
    res.json({ classes });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch classes' });
  }
};