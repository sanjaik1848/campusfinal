const mongoose = require('mongoose');

const ClassSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    subject: { type: String, required: true },
    teacherId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    startTime: { type: String },
    endTime: { type: String },
    assignedIP: { type: String }, // e.g., prefix like 10.0.0.
    latitude: { type: Number },
    longitude: { type: Number },
    radius: { type: Number, default: 50 },
    requireFace: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Class', ClassSchema);