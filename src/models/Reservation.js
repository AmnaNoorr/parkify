const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    space: { type: mongoose.Schema.Types.ObjectId, ref: 'Space' },
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
    vehiclePlate: { type: String, required: true, uppercase: true, trim: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'no_show'],
      default: 'pending',
    },
    priceAtBooking: { type: Number, required: true, min: 0 },
    stripePaymentIntentId: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

reservationSchema.index({ facility: 1, startTime: 1, endTime: 1 });
reservationSchema.index({ vehiclePlate: 1, status: 1 });
reservationSchema.index({ status: 1, endTime: 1 });

reservationSchema.path('endTime').validate(function (value) {
  return !this.startTime || value > this.startTime;
}, 'endTime must be after startTime');

reservationSchema.methods.isExpired = function () {
  const graceEnd = new Date(this.endTime.getTime() + 15 * 60 * 1000);
  return Date.now() > graceEnd.getTime();
};

reservationSchema.statics.checkConflict = async function (spaceId, startTime, endTime, excludeReservationId = null) {
  const query = {
    space: spaceId,
    status: 'confirmed',
    $or: [{ startTime: { $lt: endTime }, endTime: { $gt: startTime } }],
  };
  if (excludeReservationId) query._id = { $ne: excludeReservationId };
  return this.findOne(query);
};

reservationSchema.statics.findUpcoming = function (vehiclePlate) {
  return this.find({
    vehiclePlate: vehiclePlate.toUpperCase().trim(),
    status: { $nin: ['cancelled', 'no_show'] },
    startTime: { $gt: new Date() },
  }).sort({ startTime: 1 });
};

module.exports = mongoose.model('Reservation', reservationSchema);
