const mongoose = require('mongoose');

const AttendanceSchema = new mongoose.Schema(
  {
    studentId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    classId: { type: mongoose.Schema.Types.ObjectId, ref: 'Class', required: true },
    timestamp: { type: Date, default: Date.now },
    status: { type: String, enum: ['present', 'absent'], default: 'present' },
    deviceIP: { type: String },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    confidence: { type: Number },
  },
  { timestamps: true }
);

AttendanceSchema.index({ studentId: 1, classId: 1, timestamp: 1 });

module.exports = mongoose.model('Attendance', AttendanceSchema);