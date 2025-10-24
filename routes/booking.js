const express = require('express');
const Booking = require('../models/Booking');
const Doctor = require('../models/Doctor');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// Simple in-memory queues per doctorId
// NOTE: in production this should be persisted or handled with a message queue
const queues = {}; // { doctorId: [ { patientId, slot } ] }

// patient creates booking (push to queue, then process)
router.post('/create', authenticate, async (req, res) => {
  try {
    const { doctorId, slot } = req.body;
    if (!doctorId || !slot) return res.status(400).json({ error: 'Missing fields' });

    // only patients can book
    if (req.user.role !== 'patient') return res.status(403).json({ error: 'Only patients can book' });

    // ensure slot available
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) return res.status(404).json({ error: 'Doctor not found' });
    if (!doctor.slots.includes(slot)) return res.status(400).json({ error: 'Slot not available' });

    // initialize queue
    if (!queues[doctorId]) queues[doctorId] = [];

    // push booking request to queue
    queues[doctorId].push({ patientId: req.user._id.toString(), slot });

    // process queue immediately (FIFO)
    const job = queues[doctorId].shift(); // pop first
    if (job) {
      // remove slot from doctor (so others can't book same slot)
      const idx = doctor.slots.indexOf(job.slot);
      if (idx > -1) {
        doctor.slots.splice(idx, 1);
        await doctor.save();
      }
      const newBooking = await Booking.create({
        patientId: job.patientId,
        doctorId,
        slot: job.slot
      });
      return res.json({ message: 'Booking successful', booking: newBooking });
    }

    res.status(500).json({ error: 'Queue processing error' });
  } catch(err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// get bookings for logged user (patient or doctor)
router.get('/my', authenticate, async (req, res) => {
  try {
    if (req.user.role === 'patient') {
      const bookings = await Booking.find({ patientId: req.user._id }).populate('doctorId');
      return res.json(bookings);
    } else {
      // doctor: find their doctor doc then bookings
      const doctor = await Doctor.findOne({ userId: req.user._id });
      if (!doctor) return res.json([]);
      const bookings = await Booking.find({ doctorId: doctor._id }).populate('patientId','name email');
      return res.json(bookings);
    }
  } catch(err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
