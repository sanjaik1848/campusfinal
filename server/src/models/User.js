const mongoose = require('mongoose');

const DEPARTMENTS = ['CSE', 'ECE', 'EEE', 'MECH', 'CIVIL', 'AI&DS', 'IT'];
const SECTIONS = ['A', 'B', 'C', 'D'];

const UserSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true, unique: true },
    passwordHash: { type: String, required: true },
    role: { type: String, required: true, enum: ['student', 'staff', 'admin'] },
    status: { type: String, required: true, enum: ['pending', 'approved'], default: 'pending' },

    // Student fields
    rollNumber: { type: String, index: { unique: true, sparse: true } },
    department: { type: String, enum: DEPARTMENTS },
    section: { type: String, enum: SECTIONS },
    year: { type: Number, min: 1, max: 4 },
    semester: { type: Number, min: 1, max: 8 },

    // Staff fields
    staffId: { type: String, index: { unique: true, sparse: true } },
    isClassTeacher: { type: Boolean, default: false },
    yearHandled: { type: Number, min: 1, max: 4 },
    sectionHandled: { type: String, enum: SECTIONS },
    classStudents: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // Admin
    adminId: { type: String },

    // Biometrics
    faceEmbedding: { type: [Number], default: undefined },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);