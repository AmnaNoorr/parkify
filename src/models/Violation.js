const mongoose = require('mongoose');

const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number] },
  },
  { _id: false }
);

const violationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: ['overstay', 'no_permit', 'disabled_misuse', 'no_parking', 'payment_evasion'],
    },
    vehiclePlate: { type: String, required: true, uppercase: true, trim: true },
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility' },
    space: { type: mongoose.Schema.Types.ObjectId, ref: 'Space' },
    location: pointSchema,
    photoUrl: { type: String },
    reportedAt: { type: Date, default: Date.now },
    reportedBy: { type: String },
    status: {
      type: String,
      enum: ['pending', 'verified', 'paid', 'appealed', 'rejected'],
      default: 'pending',
    },
    fineAmount: { type: Number, required: true, min: 0 },
    appealReason: { type: String },
    notes: { type: String },
  },
  { timestamps: true }
);

violationSchema.index({ vehiclePlate: 1, status: 1 });
violationSchema.index({ facility: 1, reportedAt: -1 });
violationSchema.index({ status: 1, reportedAt: -1 });

violationSchema.statics.getHotspots = function (startDate, endDate) {
  return this.aggregate([
    { $match: { reportedAt: { $gte: startDate, $lte: endDate } } },
    { $group: { _id: '$facility', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
    { $lookup: { from: 'facilities', localField: '_id', foreignField: '_id', as: 'facilityDoc' } },
    { $unwind: { path: '$facilityDoc', preserveNullAndEmptyArrays: true } },
    { $project: { facility: '$_id', count: 1, totalFines: 1, facilityName: '$facilityDoc.name' } },
  ]);
};

violationSchema.statics.getRepeatOffenders = function (minViolations = 2) {
  return this.aggregate([
    { $group: { _id: '$vehiclePlate', count: { $sum: 1 }, totalFines: { $sum: '$fineAmount' } } },
    { $match: { count: { $gte: minViolations } } },
    { $project: { vehiclePlate: '$_id', count: 1, totalFines: 1, _id: 0 } },
  ]);
};

violationSchema.statics.updateStatus = function (violationId, newStatus, notes = '') {
  return this.findByIdAndUpdate(
    violationId,
    { $set: { status: newStatus, ...(notes ? { notes: notes } : {}) } },
    { new: true }
  );
};

module.exports = mongoose.model('Violation', violationSchema);
