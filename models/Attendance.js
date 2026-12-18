const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  checkIn: { type: Date, default: Date.now },
  checkOut: { type: Date, default: null } // null = still inside the gym
});

// The database itself allows only one open visit per user,
// so clicking "Check in" twice quickly cannot create two visits
attendanceSchema.index(
  { user: 1 },
  { unique: true, partialFilterExpression: { checkOut: null } }
);

module.exports = mongoose.model('Attendance', attendanceSchema);
