const mongoose = require('mongoose');

const spaceSchema = new mongoose.Schema(
  {
    facility: { type: mongoose.Schema.Types.ObjectId, ref: 'Facility', required: true },
    identifier: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['standard', 'ev_charging', 'disabled', 'covered'],
      default: 'standard',
    },
    capabilities: { type: Object },
    floorLevel: { type: Number, default: 0 },
    currentStatus: {
      type: String,
      enum: ['available', 'occupied', 'reserved', 'out_of_service'],
      default: 'available',
    },
    statusUpdatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

spaceSchema.index({ facility: 1, identifier: 1 }, { unique: true });
spaceSchema.index({ facility: 1, currentStatus: 1 });

spaceSchema.methods.updateStatus = function (newStatus) {
  this.currentStatus = newStatus;
  this.statusUpdatedAt = new Date();
  return this.save();
};

spaceSchema.statics.getAvailableCount = function (facilityId) {
  return this.countDocuments({ facility: facilityId, currentStatus: 'available' });
};

spaceSchema.statics.findAvailable = function (facilityId, type = null) {
  const query = { facility: facilityId, currentStatus: 'available' };
  if (type) query.type = type;
  return this.find(query);
};

spaceSchema.pre('save', function (next) {
  if (this.isModified('currentStatus')) {
    this.statusUpdatedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Space', spaceSchema);
