const User = require('../models/User');
const Attendance = require('../models/Attendance');
const Class = require('../models/Class');

exports.getPendingStudents = async (req, res) => {
  const students = await User.find({ role: 'student', status: 'pending' }).select('-passwordHash');
  res.json({ students });
};

exports.approveStudent = async (req, res) => {
  const { id } = req.params;
  const student = await User.findByIdAndUpdate(id, { status: 'approved' }, { new: true });
  if (!student) return res.status(404).json({ message: 'Student not found' });

  // Auto-map to class teacher if exists
  try {
    const teacher = await User.findOne({
      role: 'staff',
      status: 'approved',
      isClassTeacher: true,
      yearHandled: student.year,
      sectionHandled: student.section,
    });
    if (teacher) {
      await User.findByIdAndUpdate(teacher._id, { $addToSet: { classStudents: student._id } });
    }
  } catch (e) {
    // silently ignore mapping failures
  }

  res.json({ message: 'Student approved', profile: { id: student._id, fullName: student.fullName } });
};

exports.getPendingStaff = async (req, res) => {
  const staff = await User.find({ role: 'staff', status: 'pending' }).select('-passwordHash');
  res.json({ staff });
};

exports.approveStaff = async (req, res) => {
  const { id } = req.params;
  const staff = await User.findByIdAndUpdate(id, { status: 'approved' }, { new: true });
  if (!staff) return res.status(404).json({ message: 'Staff not found' });

  // Auto-assign students to class teacher upon approval
  try {
    if (staff.isClassTeacher && staff.yearHandled && staff.sectionHandled) {
      const students = await User.find({
        role: 'student',
        status: 'approved',
        year: staff.yearHandled,
        section: staff.sectionHandled,
      }).select('_id');
      const ids = students.map((s) => s._id);
      await User.findByIdAndUpdate(staff._id, { $set: { classStudents: ids } });
    }
  } catch (e) {
    // silently ignore mapping failures
  }

  res.json({ message: 'Staff approved', profile: { id: staff._id, fullName: staff.fullName } });
};

// Admin overview stats
exports.getOverviewStats = async (req, res) => {
  try {
    const [studentCount, staffCount] = await Promise.all([
      User.countDocuments({ role: 'student', status: 'approved' }),
      User.countDocuments({ role: 'staff', status: 'approved' }),
    ]);

    const now = new Date();
    const startOfDay = new Date(now);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(now);
    endOfDay.setHours(23, 59, 59, 999);

    // Count classes whose startTime/endTime windows include the current time
    const allClasses = await Class.find({}).select('startTime endTime');
    const nowMinutes = now.getHours() * 60 + now.getMinutes();
    const activeClassesToday = allClasses.filter((c) => {
      try {
        const [sh, sm] = String(c.startTime || '00:00').split(':').map((x) => parseInt(x, 10));
        const [eh, em] = String(c.endTime || '23:59').split(':').map((x) => parseInt(x, 10));
        const startMin = (sh || 0) * 60 + (sm || 0);
        const endMin = (eh || 23) * 60 + (em || 59);
        return nowMinutes >= startMin && nowMinutes <= endMin;
      } catch (e) {
        return false;
      }
    }).length;
    const attendanceMarkedToday = await Attendance.countDocuments({ timestamp: { $gte: startOfDay, $lte: endOfDay } });

    // Build hourly buckets
    const pipeline = [
      { $match: { timestamp: { $gte: startOfDay, $lte: endOfDay }, status: 'present' } },
      { $group: { _id: { $hour: '$timestamp' }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ];
    const buckets = await Attendance.aggregate(pipeline);
    res.json({
      totals: {
        students: studentCount,
        staff: staffCount,
        activeClassesToday,
        attendanceMarkedToday,
      },
      hourly: buckets.map((b) => ({ hour: b._id, count: b.count })),
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch overview stats' });
  }
};

// Attendance analytics overview with filters
exports.getAttendanceOverview = async (req, res) => {
  try {
    const { department, year, section, subject, from, to } = req.query;

    // Find relevant classes by subject and optional filters via teacher department
    const classFilter = {};
    if (subject) classFilter.subject = subject;
    let teacherFilter = {};
    if (department) teacherFilter.department = department;

    // Resolve teacher filter to class IDs
    let classesForTeacher = [];
    if (department) {
      const teachers = await User.find({ role: 'staff', status: 'approved', ...teacherFilter }).select('_id');
      const teacherIds = teachers.map((t) => t._id);
      classesForTeacher = await Class.find({ ...classFilter, teacherId: { $in: teacherIds } }).select('_id');
    } else {
      classesForTeacher = await Class.find(classFilter).select('_id');
    }
    const classIds = classesForTeacher.map((c) => c._id);

    // Date range
    const toDate = to ? new Date(to) : new Date();
    const fromDate = from ? new Date(from) : new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 0, 0, 0, 0);

    // Optional student filters
    let studentFilter = { role: 'student', status: 'approved' };
    if (year) studentFilter.year = Number(year);
    if (section) studentFilter.section = section;
    if (department) studentFilter.department = department;

    const students = await User.find(studentFilter).select('_id fullName rollNumber');
    const studentIds = students.map((s) => s._id);

    // Attendance in range for filtered students and classes
    const match = {
      timestamp: { $gte: fromDate, $lte: toDate },
    };
    if (classIds.length) match.classId = { $in: classIds };
    if (studentIds.length) match.studentId = { $in: studentIds };

    const grouped = await Attendance.aggregate([
      { $match: match },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]);
    const presentCount = grouped.find((g) => g._id === 'present')?.count || 0;
    const absentCount = grouped.find((g) => g._id === 'absent')?.count || 0;

    // Trend over time (by date)
    const trend = await Attendance.aggregate([
      { $match: match },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } }, present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }, total: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]);

    // Rank list by attendance % (per student in range)
    const ranks = await Attendance.aggregate([
      { $match: match },
      { $group: { _id: '$studentId', present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } }, total: { $sum: 1 } } },
      { $project: { studentId: '$_id', _id: 0, attendancePct: { $cond: [{ $gt: ['$total', 0] }, { $multiply: [{ $divide: ['$present', '$total'] }, 100] }, 0] } } },
      { $sort: { attendancePct: -1 } },
      { $limit: 50 },
    ]);

    // Enrich ranks with name
    const idMap = new Map(students.map((s) => [String(s._id), { name: s.fullName, rollNumber: s.rollNumber }]));
    const rankList = ranks.map((r) => ({
      studentId: r.studentId,
      name: idMap.get(String(r.studentId))?.name || 'Unknown',
      rollNumber: idMap.get(String(r.studentId))?.rollNumber || '',
      attendancePct: Math.round(r.attendancePct * 10) / 10,
      status: r.attendancePct >= 90 ? 'Good' : r.attendancePct >= 75 ? 'Warning' : 'Poor',
    }));

    res.json({
      summary: { present: presentCount, absent: absentCount },
      trend: trend.map((t) => ({ date: t._id, attendancePct: t.total ? Math.round((t.present / t.total) * 1000) / 10 : 0 })),
      ranks: rankList,
    });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
};