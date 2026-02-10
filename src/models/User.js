const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: {
      type: String,
      required: true,
      enum: ['city_planner', 'facility_manager', 'enforcement_officer', 'enforcement_supervisor', 'attendant', 'driver', 'system_admin'],
    },
    tenant: { type: mongoose.Schema.Types.ObjectId, ref: 'Tenant' },
    facilityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
    vehiclePlates: [String],
    favoriteFacilityIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Facility' }],
    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true, toJSON: { transform: (_, ret) => { delete ret.password; return ret; } } }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateToken = function () {
  return jwt.sign(
    {
      id: this._id,
      email: this.email,
      role: this.role,
      tenant: this.tenant ? this.tenant.toString() : null,
    },
    process.env.JWT_SECRET || 'default-secret-change-in-production',
    { expiresIn: '30d' }
  );
};

module.exports = mongoose.model('User', userSchema);
