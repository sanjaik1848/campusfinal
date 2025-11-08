const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart-campus-ap';

// DB Connection
mongoose
  .connect(MONGODB_URI, {
    autoIndex: true,
  })
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((err) => {
    console.error('MongoDB connection error:', err.message);
  });

// Routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const studentRoutes = require('./routes/student');
const attendanceRoutes = require('./routes/attendance');
const faceRoutes = require('./routes/face');
const usersRoutes = require('./routes/users');
const classesRoutes = require('./routes/classes');
const teacherRoutes = require('./routes/teacher');
const staffRoutes = require('./routes/staff');
const appointmentsRoutes = require('./routes/appointments');
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/student', studentRoutes);
app.use('/api/attendance', attendanceRoutes);
app.use('/api/face', faceRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/classes', classesRoutes);
app.use('/api/teacher', teacherRoutes);
app.use('/api/staff', staffRoutes);
app.use('/api/appointments', appointmentsRoutes);

app.get('/', (req, res) => {
  res.json({ status: 'OK', service: 'Smart Campus Auth API' });
});

// Socket.IO setup
const http = require('http');
const server = http.createServer(app);
const { Server } = require('socket.io');
const { setIO } = require('./realtime/io');
const io = new Server(server, {
  cors: {
    origin: '*',
  },
  path: '/realtime',
});
setIO(io);

io.on('connection', (socket) => {
  console.log('Socket connected', socket.id);
  const { upsertLocation } = require('./realtime/staffLocations');
  socket.on('staff-location:push', (payload) => {
    try {
      const saved = upsertLocation(payload);
      io.emit('staff-location', saved);
    } catch (e) {
      // ignore invalid payloads
    }
  });
  socket.on('disconnect', () => {
    // no-op
  });
});

server.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});