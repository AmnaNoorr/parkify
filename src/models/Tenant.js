const mongoose = require('mongoose');

const tenantSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['city_admin', 'parking_operator', 'enforcement'],
    },
    settings: { type: Object, default: {} },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

tenantSchema.index({ type: 1 });

module.exports = mongoose.model('Tenant', tenantSchema);
