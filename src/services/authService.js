const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function register(userData) {
  const { email, password, name, role, tenantId, facilityIds, vehiclePlates } = userData;
  if (!email || !password || !name || !role) {
    throw new Error('Email, password, name and role are required');
  }
  const existing = await User.findOne({ email: email.toLowerCase().trim() });
  if (existing) throw new Error('User already exists with this email');
  const payload = { email: email.toLowerCase().trim(), password, name, role };
  if (tenantId) payload.tenant = tenantId;
  if (Array.isArray(facilityIds)) payload.facilityIds = facilityIds;
  if (Array.isArray(vehiclePlates)) payload.vehiclePlates = vehiclePlates;
  const user = await User.create(payload);
  const token = user.generateToken();
  return { user: user.toJSON ? user.toJSON() : user, token };
}

async function login(email, password) {
  if (!email || !password) throw new Error('Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase().trim() });
  if (!user) throw new Error('Invalid credentials');
  const match = await user.matchPassword(password);
  if (!match) throw new Error('Invalid credentials');
  const token = user.generateToken();
  return { user: user.toJSON ? user.toJSON() : user, token };
}

function verifyToken(token) {
  const secret = process.env.JWT_SECRET || 'default-secret-change-in-production';
  return jwt.verify(token, secret);
}

module.exports = { register, login, verifyToken };
