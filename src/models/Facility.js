const mongoose = require('mongoose');

// coordinates format: [longitude, latitude]
const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const facilitySchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    zone: { type: mongoose.Schema.Types.ObjectId, ref: 'Zone', required: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['street', 'multi_story', 'underground', 'surface_lot'],
    },
    address: { type: String, required: true, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
    },
    totalCapacity: { type: Number, required: true, min: 1 },
    operatingHours: { type: Object },
    paymentMethods: { type: [String], default: [] },
    amenities: { type: [String], default: [] },
    basePricePerHour: { type: Number, required: true, min: 0 },
    dynamicPricingRules: { type: Object, default: {} },
  },
  { timestamps: true }
);

facilitySchema.index({ location: '2dsphere' });

facilitySchema.methods.calculateCurrentPrice = async function (demandLevel = 1, currentHour = new Date().getHours()) {
  const rules = this.dynamicPricingRules || {};
  let demandMultiplier = rules.demandMultiplier != null ? rules.demandMultiplier : 1;
  if (rules.usePrediction) {
    try {
      const predictionService = require('../services/predictionService');
      demandMultiplier = await predictionService.getDemandMultiplier(this._id, new Date());
    } catch (_) {}
  }
  const timeOfDayFactors = rules.timeOfDayFactors || {};
  const hourKey = String(currentHour);
  const timeFactor = timeOfDayFactors[hourKey] != null ? timeOfDayFactors[hourKey] : 1;
  return Math.max(0, this.basePricePerHour * demandLevel * demandMultiplier * timeFactor);
};

facilitySchema.methods.isOperational = function (datetime = new Date()) {
  const d = new Date(datetime);
  const dayNames = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const day = dayNames[d.getDay()];
  const hours = this.operatingHours || {};
  const dayHours = hours[day];
  if (!dayHours || !dayHours.open || !dayHours.close) return true;
  const [openH, openM] = dayHours.open.split(':').map(Number);
  const [closeH, closeM] = dayHours.close.split(':').map(Number);
  const nowMins = d.getHours() * 60 + d.getMinutes();
  const openMins = openH * 60 + openM;
  let closeMins = closeH * 60 + closeM;
  if (closeMins < openMins) closeMins += 24 * 60;
  return nowMins >= openMins && nowMins <= closeMins;
};

facilitySchema.statics.findNearby = function (longitude, latitude, maxDistanceKm = 5) {
  const maxDistanceMeters = maxDistanceKm * 1000;
  return this.find({
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [longitude, latitude] },
        $maxDistance: maxDistanceMeters,
      },
    },
  });
};

module.exports = mongoose.model('Facility', facilitySchema);
