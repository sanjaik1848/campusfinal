const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Class = require('../models/Class');

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-campus-ap';

async function ensureUser({ role, email, fullName, password, extra, status }) {
  let user = await User.findOne({ email });
  if (!user) {
    const passwordHash = await bcrypt.hash(password, 10);
    user = await User.create({
      fullName,
      email,
      passwordHash,
      role,
      status: status || (role === 'admin' ? 'approved' : 'pending'),
      ...extra,
    });
    console.log(`Created ${role}: ${email}`);
  } else {
    console.log(`Exists ${role}: ${email}`);
  }
  return user;
}

async function run() {
  await mongoose.connect(MONGODB_URI, { autoIndex: true });
  console.log('Connected to MongoDB for seeding');

  const admin = await ensureUser({
    role: 'admin',
    email: 'admin1@example.com',
    fullName: 'Admin One',
    password: 'pass1234',
    status: 'approved',
    extra: { adminId: 'ADMSEED001' },
  });

  const staff = await ensureUser({
    role: 'staff',
    email: 'staff1@example.com',
    fullName: 'Staff One',
    password: 'pass1234',
    status: 'pending',
    extra: {
      staffId: 'STFSEED001',
      department: 'CSE',
      isClassTeacher: true,
      yearHandled: 1,
      sectionHandled: 'A',
    },
  });

  const student1 = await ensureUser({
    role: 'student',
    email: 'student1@example.com',
    fullName: 'Student One',
    password: 'pass1234',
    status: 'pending',
    extra: {
      rollNumber: 'CSE001-SEED',
      department: 'CSE',
      section: 'A',
      year: 1,
      semester: 1,
    },
  });

  const student2 = await ensureUser({
    role: 'student',
    email: 'student2@example.com',
    fullName: 'Student Two',
    password: 'pass1234',
    status: 'pending',
    extra: {
      rollNumber: 'CSE002-SEED',
      department: 'CSE',
      section: 'A',
      year: 1,
      semester: 1,
    },
  });

  const os = require('os');
  const nets = os.networkInterfaces();
  let localIp = '192.168.1.100';
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        localIp = net.address;
        break;
      }
    }
  }
  const subnetPrefix = localIp.split('.').slice(0, 3).join('.');

  let klass = await Class.findOne({ name: 'CSE-101', subject: 'Programming', teacherId: staff._id });
  if (!klass) {
    klass = await Class.create({
      name: 'CSE-101',
      subject: 'Programming',
      teacherId: staff._id,
      students: [student1._id, student2._id],
      startTime: '09:00',
      endTime: '10:00',
      assignedIP: subnetPrefix,
      latitude: 12.9716,
      longitude: 77.5946,
      radius: 100,
    });
    console.log('Created class CSE-101');
  } else {
    const studentIds = new Set(klass.students.map((s) => String(s)));
    const updates = {};
    if (!studentIds.has(String(student1._id)) || !studentIds.has(String(student2._id))) {
      updates.students = Array.from(new Set([...klass.students, student1._id, student2._id]));
    }
    updates.assignedIP = subnetPrefix;
    klass = await Class.findByIdAndUpdate(klass._id, updates, { new: true });
    console.log('Updated class CSE-101 with subnet and students');
  }

  console.log('\nSeed complete. Credentials:');
  console.log('Admin: email=admin1@example.com password=pass1234');
  console.log('Staff (pending): email=staff1@example.com password=pass1234');
  console.log('Student1 (pending): email=student1@example.com password=pass1234');
  console.log('Student2 (pending): email=student2@example.com password=pass1234');
  console.log(`Class CSE-101 subnet prefix: ${subnetPrefix}`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});