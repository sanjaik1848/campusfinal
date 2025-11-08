const express = require('express');
const { auth } = require('../middleware/auth');
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const router = express.Router();

// POST /api/appointments
// Body: { staffId, scheduledAt, note }
router.post('/', auth, async (req, res) => {
  try {
    const { staffId, scheduledAt, note } = req.body;
    if (!staffId || !scheduledAt) return res.status(400).json({ message: 'staffId and scheduledAt are required' });
    // Ensure requester is student
    const me = await User.findById(req.user.id);
    if (!me || me.role !== 'student') return res.status(403).json({ message: 'Only students can book appointments' });
    const when = new Date(scheduledAt);
    if (isNaN(when.getTime())) return res.status(400).json({ message: 'Invalid scheduledAt date' });
    const created = await Appointment.create({ studentId: req.user.id, staffId, scheduledAt: when, note });
    res.status(201).json({ appointment: created });
  } catch (e) {
    res.status(500).json({ message: 'Failed to create appointment' });
  }
});

// GET /api/appointments/mine
// For staff: list pending appointments assigned to them
router.get('/mine', auth, async (req, res) => {
  try {
    const me = await User.findById(req.user.id);
    if (!me || me.role !== 'staff') return res.status(403).json({ message: 'Only staff can view appointments' });
    const items = await Appointment.find({ staffId: req.user.id, status: 'pending' })
      .sort({ scheduledAt: 1 })
      .populate('studentId', 'fullName email year section');
    res.json({ appointments: items });
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch appointments' });
  }
});

// PATCH /api/appointments/:id
// Body: { action: 'accept' | 'reject' | 'cancel' }
router.patch('/:id', auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { action } = req.body;
    const appt = await Appointment.findById(id);
    if (!appt) return res.status(404).json({ message: 'Appointment not found' });
    const me = await User.findById(req.user.id);
    if (!me) return res.status(403).json({ message: 'Unauthorized' });
    if (action === 'accept' || action === 'reject') {
      if (me.role !== 'staff' || String(appt.staffId) !== String(req.user.id)) {
        return res.status(403).json({ message: 'Only the assigned staff can accept/reject' });
      }
      appt.status = action === 'accept' ? 'accepted' : 'rejected';
    } else if (action === 'cancel') {
      if (me.role !== 'student' || String(appt.studentId) !== String(req.user.id)) {
        return res.status(403).json({ message: 'Only the booking student can cancel' });
      }
      appt.status = 'cancelled';
    } else {
      return res.status(400).json({ message: 'Invalid action' });
    }
    await appt.save();
    res.json({ appointment: appt });
  } catch (e) {
    res.status(500).json({ message: 'Failed to update appointment' });
  }
});

module.exports = router;