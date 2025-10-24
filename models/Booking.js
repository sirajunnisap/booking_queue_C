const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  patientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor' },
  slot: String,
  createdAt: { type: Date, default: Date.now },
  status: { type: String, default: 'confirmed' }
});

module.exports = mongoose.model('Booking', bookingSchema);
