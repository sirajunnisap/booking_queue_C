const mongoose = require('mongoose');

const doctorSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', unique: true },
  name: String,
  specialization: String,
  profilePic: String,
  // slots are strings "YYYY-MM-DD HH:MM"
  slots: [String]
});

module.exports = mongoose.model('Doctor', doctorSchema);
