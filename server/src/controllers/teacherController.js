const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');

exports.getClassStudents = async (req, res) => {
  const teacher = await User.findById(req.user.id);
  if (!teacher || teacher.role !== 'staff') return res.status(403).json({ message: 'Only staff can view class students' });

  const students = await User.find({
    role: 'student',
    status: 'approved',
    year: teacher.yearHandled,
    section: teacher.sectionHandled,
  }).select('rollNumber fullName department year section');
  res.json({ students });
};

exports.getAttendanceSummary = async (req, res) => {
  const teacher = await User.findById(req.user.id);
  if (!teacher || teacher.role !== 'staff') return res.status(403).json({ message: 'Only staff can view summary' });

  const students = await User.find({
    role: 'student',
    status: 'approved',
    year: teacher.yearHandled,
    section: teacher.sectionHandled,
  }).select('_id fullName rollNumber');
  const studentIds = students.map((s) => s._id);

  const classes = await Class.find({ teacherId: teacher._id }).select('_id');
  const classIds = classes.map((c) => c._id);

  const records = await Attendance.aggregate([
    { $match: { studentId: { $in: studentIds }, classId: { $in: classIds } } },
    { $group: { _id: { studentId: '$studentId' }, 
                present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
              } },
  ]);

  const summary = students.map((s) => {
    const rec = records.find((r) => String(r._id.studentId) === String(s._id));
    const present = rec?.present || 0;
    const absent = rec?.absent || 0;
    const total = present + absent;
    const percentage = total ? Math.round((present / total) * 100) : 0;
    return { studentId: s._id, rollNumber: s.rollNumber, name: s.fullName, present, absent, percentage };
  });

  res.json({ summary });
};

exports.getTodayClasses = async (req, res) => {
  const teacher = await User.findById(req.user.id);
  if (!teacher || teacher.role !== 'staff') return res.status(403).json({ message: 'Only staff can view classes' });
  const classes = await Class.find({ teacherId: teacher._id });
  res.json({ classes });
};

exports.getStudentAttendance = async (req, res) => {
  const teacher = await User.findById(req.user.id);
  if (!teacher || teacher.role !== 'staff') return res.status(403).json({ message: 'Only staff can view student attendance' });
  const { studentId } = req.params;
  const classes = await Class.find({ teacherId: teacher._id }).select('_id');
  const classIds = classes.map((c) => c._id);
  const history = await Attendance.find({ studentId, classId: { $in: classIds } }).sort({ timestamp: -1 });
  res.json({ history });
};