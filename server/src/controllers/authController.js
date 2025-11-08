const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const ADMIN_SECRET_KEY = process.env.ADMIN_SECRET_KEY || 'CAMPUS-ADMIN-KEY';

function buildProfile(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    rollNumber: user.rollNumber || null,
    department: user.department || null,
    section: user.section || null,
    year: user.year || null,
    semester: user.semester || null,
    staffId: user.staffId || null,
    isClassTeacher: user.isClassTeacher || false,
    yearHandled: user.yearHandled || null,
    sectionHandled: user.sectionHandled || null,
    adminId: user.adminId || null,
  };
}

function signToken(user) {
  const payload = { id: user._id, role: user.role };
  const token = jwt.sign(payload, process.env.JWT_SECRET || 'supersecretjwtkeychange', {
    expiresIn: '7d',
  });
  return token;
}

exports.registerStudent = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      rollNumber,
      department,
      section,
      year,
      semester,
    } = req.body;

    if (!fullName || !email || !password || !rollNumber || !department || !section || !year || !semester) {
      return res.status(400).json({ message: 'Missing required student fields' });
    }

    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const existingRoll = await User.findOne({ rollNumber });
    if (existingRoll) {
      return res.status(400).json({ message: 'rollNumber must be unique' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: 'student',
      status: 'pending',
      rollNumber,
      department,
      section,
      year,
      semester,
    });

    return res.status(201).json({
      message: 'Student registered successfully',
      profile: buildProfile(user),
    });
  } catch (err) {
    console.error('registerStudent error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.registerStaff = async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      staffId,
      department,
      isClassTeacher = false,
      yearHandled,
      sectionHandled,
    } = req.body;

    if (!fullName || !email || !password || !staffId || !department) {
      return res.status(400).json({ message: 'Missing required staff fields' });
    }

    if (isClassTeacher) {
      if (!yearHandled || !sectionHandled) {
        return res.status(400).json({ message: 'Class teacher must include yearHandled and sectionHandled' });
      }
    }

    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const existingStaff = await User.findOne({ staffId });
    if (existingStaff) {
      return res.status(400).json({ message: 'staffId must be unique' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: 'staff',
      status: 'pending',
      staffId,
      department,
      isClassTeacher,
      yearHandled: isClassTeacher ? yearHandled : undefined,
      sectionHandled: isClassTeacher ? sectionHandled : undefined,
    });

    return res.status(201).json({
      message: 'Staff registered successfully',
      profile: buildProfile(user),
    });
  } catch (err) {
    console.error('registerStaff error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.registerAdmin = async (req, res) => {
  try {
    const { fullName, email, password, adminId, adminSecretKey } = req.body;

    if (!fullName || !email || !password || !adminId || !adminSecretKey) {
      return res.status(400).json({ message: 'Missing required admin fields' });
    }

    if (adminSecretKey !== ADMIN_SECRET_KEY) {
      return res.status(403).json({ message: 'Invalid admin secret key' });
    }

    const existingByEmail = await User.findOne({ email });
    if (existingByEmail) {
      return res.status(400).json({ message: 'Email already registered' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      fullName,
      email,
      passwordHash,
      role: 'admin',
      status: 'approved',
      adminId,
    });

    return res.status(201).json({
      message: 'Admin registered successfully',
      profile: buildProfile(user),
    });
  } catch (err) {
    console.error('registerAdmin error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Enforce approval for student/staff
    if (user.role !== 'admin' && user.status !== 'approved') {
      return res.status(403).json({ message: 'Your account is awaiting admin approval.', role: user.role, status: user.status });
    }

    const token = signToken(user);
    const role = user.role;
    const profile = buildProfile(user);
    return res.status(200).json({ token, role, profile });
  } catch (err) {
    console.error('login error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
};