const mongoose = require('mongoose');

const zoneSchema = new mongoose.Schema(
  {
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant', required: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['residential', 'commercial', 'hospital', 'event'],
    },
    boundaries: { type: Object },
    residentPermitRules: { type: Object },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

zoneSchema.index({ tenant: 1, type: 1 });

zoneSchema.methods.isResidentAllowed = function (vehiclePlate) {
  if (!this.residentPermitRules || typeof this.residentPermitRules !== 'object') {
    return false;
  }
  const { allowedPlates, prefix, suffix } = this.residentPermitRules;
  const plate = (vehiclePlate || '').toUpperCase().trim();
  if (Array.isArray(allowedPlates) && allowedPlates.includes(plate)) return true;
  if (prefix && plate.startsWith(prefix)) return true;
  if (suffix && plate.endsWith(suffix)) return true;
  return false;
};

module.exports = mongoose.model('Zone', zoneSchema);
