const Attendance = require('../models/Attendance');
const Class = require('../models/Class');
const { getIO } = require('../realtime/io');

exports.markAttendance = async (req, res) => {
  const { classId, deviceIP, ipAddress, location, confidence, faceBase64 } = req.body;
  if (!classId) return res.status(400).json({ message: 'classId is required' });

  const studentId = req.user.id;

  // Prevent double marking in same day
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date();
  endOfDay.setHours(23, 59, 59, 999);

  const existing = await Attendance.findOne({
    studentId,
    classId,
    timestamp: { $gte: startOfDay, $lte: endOfDay },
  });
  if (existing) return res.status(409).json({ message: 'Already marked today' });

  // Determine status based on class time window
  let status = 'present';
  try {
    const cls = await Class.findById(classId);
    if (cls?.startTime && cls?.endTime) {
      const now = new Date();
      const [sh, sm] = String(cls.startTime).split(':').map((x) => parseInt(x, 10));
      const [eh, em] = String(cls.endTime).split(':').map((x) => parseInt(x, 10));
      const start = new Date(now);
      start.setHours(sh || 0, sm || 0, 0, 0);
      const end = new Date(now);
      end.setHours(eh || 23, em || 59, 59, 999);
      if (now < start || now > end) status = 'absent';
    }
  } catch (e) {
    // If class not found or time parse fails, default remains 'present'
  }

  const rec = await Attendance.create({ studentId, classId, status, deviceIP: deviceIP || ipAddress, location, confidence });
  try {
    const io = getIO();
    if (io) {
      io.emit('attendance:marked', {
        recordId: rec._id,
        studentId,
        classId,
        status,
        timestamp: rec.timestamp,
      });
    }
  } catch (e) {
    // ignore emit failures
  }
  res.status(201).json({ message: status === 'present' ? 'Attendance marked' : 'Marked absent (outside class time)', status, recordId: rec._id });
};

// Alias: mark-self accepts ipAddress field as per mobile prompt
exports.markSelf = async (req, res) => {
  return exports.markAttendance(req, res);
};

exports.getHistory = async (req, res) => {
  const studentId = req.user.id;
  const history = await Attendance.find({ studentId })
    .sort({ timestamp: -1 })
    .limit(100)
    .populate('classId', 'name subject startTime endTime');
  res.json({ history });
};