const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    space: { type: mongoose.Schema.Types.ObjectId, ref: 'Space', required: true },
    vehiclePlate: { type: String, required: true, uppercase: true, trim: true },
    checkInAt: { type: Date, required: true, default: Date.now },
    checkOutAt: { type: Date, default: null },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed'],
      default: 'pending',
    },
    amountPaid: { type: Number, default: 0 },
    stripePaymentIntentId: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  {
    versionKey: false,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

sessionSchema.index({ space: 1, checkInAt: -1 });
sessionSchema.index({ checkOutAt: 1 });
sessionSchema.index({ vehiclePlate: 1, checkInAt: -1 });

sessionSchema.virtual('duration').get(function () {
  const end = this.checkOutAt || new Date();
  return Math.max(0, Math.floor((end - this.checkInAt) / (1000 * 60)));
});

sessionSchema.methods.calculateAmount = function (pricePerHour) {
  const minutes = this.duration;
  return Math.ceil(minutes / 60) * pricePerHour;
};

sessionSchema.statics.getActiveSession = function (spaceId) {
  return this.findOne({ space: spaceId, checkOutAt: null }).sort({ checkInAt: -1 });
};

sessionSchema.statics.checkOut = function (sessionId, amountPaid) {
  return this.findByIdAndUpdate(
    sessionId,
    { checkOutAt: new Date(), amountPaid, paymentStatus: 'paid' },
    { new: true }
  );
};

module.exports = mongoose.model('Session', sessionSchema);
