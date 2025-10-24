const express = require('express');
const multer = require('multer');
const path = require('path');

const Doctor = require('../models/Doctor');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// file upload config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// list all doctors (for patients)
router.get('/list', async (req, res) => {
  try {
    const doctors = await Doctor.find().populate('userId', 'email');
    res.json(doctors);
  } catch(err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// get doctor details
router.get('/:id', async (req, res) => {
  try {
    const doc = await Doctor.findById(req.params.id);
    if (!doc) return res.status(404).json({ error: 'Doctor not found' });
    res.json(doc);
  } catch(err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// doctor updates profile and specialization and optionally upload pic
router.post('/update', authenticate, upload.single('profilePic'), async (req, res) => {
  try {
    if (req.user.role !== 'doctor') return res.status(403).json({ error: 'Not a doctor' });
    const { specialization, name } = req.body;
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ error: 'Doctor doc not found' });
    if (name) doctor.name = name;
    if (specialization) doctor.specialization = specialization;
    if (req.file) doctor.profilePic = `/uploads/${req.file.filename}`;
    await doctor.save();
    res.json(doctor);
  } catch(err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// add slots (doctor)
router.post('/add-slot', authenticate, async (req, res) => {
  try {
    if (req.user.role !== 'doctor') return res.status(403).json({ error: 'Not a doctor' });
    const { slot } = req.body; // slot string like "2025-10-20 10:00"
    if (!slot) return res.status(400).json({ error: 'Missing slot' });
    const doctor = await Doctor.findOne({ userId: req.user._id });
    if (!doctor) return res.status(404).json({ error: 'Doctor doc not found' });
    if (!doctor.slots.includes(slot)) doctor.slots.push(slot);
    await doctor.save();
    res.json({ message: 'Slot added', slots: doctor.slots });
  } catch(err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
