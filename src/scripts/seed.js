/**
 * Seed script for Smart City Parking - populates test data.
 * Run: node src/scripts/seed.js
 * Ensure MONGO_URI is set (e.g. in .env).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/database');

// Load models in order (same as server)
require('../models');

const Tenant = mongoose.model('Tenant');
const Zone = mongoose.model('Zone');
const Facility = mongoose.model('Facility');
const Space = mongoose.model('Space');
const User = mongoose.model('User');
const Reservation = mongoose.model('Reservation');
const Session = mongoose.model('Session');
const Violation = mongoose.model('Violation');
const OccupancyLog = mongoose.model('OccupancyLog');

// Islamabad area coordinates [lng, lat]
const ISB_COORDS = [
  [73.0479, 33.6844],   // F-6
  [73.055, 33.69],     // F-7
  [73.06, 33.72],      // F-10
  [73.08, 33.71],      // I-8
  [73.04, 33.66],      // Blue Area
  [73.05, 33.68],      // F-8
  [73.07, 33.7],       // G-9
  [73.03, 33.67],      // F-5
  [73.09, 33.69],      // I-9
  [73.045, 33.695],    // F-6/1
];

const ZONE_TYPES = ['residential', 'commercial', 'hospital', 'event'];
const FACILITY_TYPES = ['street', 'multi_story', 'underground', 'surface_lot'];

async function clearCollections() {
  const collections = ['tenants', 'zones', 'facilities', 'spaces', 'users', 'reservations', 'sessions', 'violations', 'occupancylogs'];
  for (const name of collections) {
    try {
      await mongoose.connection.db.collection(name).deleteMany({});
    } catch (e) {
      // collection may not exist
    }
  }
}

async function seed() {
  await connectDB();
  await clearCollections();

  // 1. Tenants
  const cityAdmin = await Tenant.create({ name: 'City Admin', type: 'city_admin', settings: {} });
  const op1 = await Tenant.create({ name: 'Islamabad Parking Op 1', type: 'parking_operator', settings: {} });
  const op2 = await Tenant.create({ name: 'Islamabad Parking Op 2', type: 'parking_operator', settings: {} });
  const enforcement = await Tenant.create({ name: 'Enforcement Unit', type: 'enforcement', settings: {} });
  const tenants = [cityAdmin, op1, op2, enforcement];
  console.log('Created tenants');

  // 2. Zones (4 per tenant)
  const zones = [];
  for (const tenant of tenants) {
    for (const t of ZONE_TYPES) {
      const z = await Zone.create({
        tenant: tenant._id,
        name: `${tenant.name} ${t}`,
        type: t,
        boundaries: {},
      });
      zones.push({ zone: z, tenantId: tenant._id });
    }
  }
  console.log('Created zones');

  // 3. Facilities (10, spread across tenants/zones)
  const facilities = [];
  const addresses = [
    'F-6 Markaz', 'F-7 Markaz', 'Blue Area Block 1', 'I-8 Markaz', 'F-10 Commercial',
    'G-9 Parking Plaza', 'F-8 Sector', 'F-5 Near Mosque', 'I-9 Parking', 'F-6/1 Market',
  ];
  for (let i = 0; i < 10; i++) {
    const tenant = tenants[i % tenants.length];
    const tenantZones = zones.filter((z) => z.tenantId.toString() === tenant._id.toString());
    const zone = tenantZones[i % tenantZones.length].zone;
    const [lng, lat] = ISB_COORDS[i];
    const f = await Facility.create({
      tenant: tenant._id,
      zone: zone._id,
      name: addresses[i] + ' Parking',
      type: FACILITY_TYPES[i % FACILITY_TYPES.length],
      address: addresses[i] + ', Islamabad',
      location: { type: 'Point', coordinates: [lng, lat] },
      totalCapacity: 25 + (i % 20),
      basePricePerHour: 30 + (i % 40),
      amenities: i % 2 === 0 ? ['cctv', 'ev_charging'] : ['cctv'],
      paymentMethods: ['card', 'cash'],
    });
    facilities.push(f);
  }
  console.log('Created facilities');

  // 4. Spaces (20–50 per facility)
  const allSpaces = [];
  for (const fac of facilities) {
    const count = 20 + Math.floor(Math.random() * 31);
    for (let i = 0; i < count; i++) {
      const s = await Space.create({
        facility: fac._id,
        identifier: `P-${i + 1}`,
        type: i % 5 === 0 ? 'ev_charging' : 'standard',
        currentStatus: ['available', 'available', 'occupied', 'reserved'][i % 4],
        floorLevel: fac.type === 'multi_story' ? (i % 3) : 0,
      });
      allSpaces.push(s);
    }
  }
  console.log('Created spaces');

  // 5. Users
  const users = [];
  const cityPlanner = await User.create({
    email: 'planner@city.gov',
    password: 'password123',
    name: 'City Planner',
    role: 'city_planner',
  });
  users.push(cityPlanner);

  const facilityManager = await User.create({
    email: 'manager@parking.op',
    password: 'password123',
    name: 'Facility Manager',
    role: 'facility_manager',
    tenant: op1._id,
    facilityIds: [facilities[0]._id, facilities[1]._id],
  });
  users.push(facilityManager);

  const enforcementOfficer = await User.create({
    email: 'officer@enforcement.gov',
    password: 'password123',
    name: 'Enforcement Officer',
    role: 'enforcement_officer',
    tenant: enforcement._id,
  });
  users.push(enforcementOfficer);

  const driverPlates = ['ABC-1234', 'CDE-5678', 'FGH-9012', 'JKL-3456', 'MNO-7890'];
  for (let i = 0; i < 5; i++) {
    const d = await User.create({
      email: `driver${i + 1}@test.com`,
      password: 'password123',
      name: `Driver ${i + 1}`,
      role: 'driver',
      vehiclePlates: [driverPlates[i]],
    });
    users.push(d);
  }
  console.log('Created users');

  // 6. Reservations (10 upcoming)
  const now = new Date();
  for (let i = 0; i < 10; i++) {
    const space = allSpaces.filter((s) => s.currentStatus !== 'reserved')[i % 50];
    if (!space) continue;
    const start = new Date(now.getTime() + (i + 1) * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    await Reservation.create({
      facility: space.facility,
      space: space._id,
      vehiclePlate: driverPlates[i % driverPlates.length],
      startTime: start,
      endTime: end,
      status: 'confirmed',
      priceAtBooking: 60,
    });
  }
  console.log('Created reservations');

  // 7. Sessions (5 active, 20 completed)
  for (let i = 0; i < 5; i++) {
    const space = allSpaces[i * 10];
    await Session.create({
      space: space._id,
      vehiclePlate: driverPlates[i],
      checkInAt: new Date(now.getTime() - 60 * 60 * 1000),
      checkOutAt: null,
      paymentStatus: 'pending',
    });
  }
  for (let i = 0; i < 20; i++) {
    const space = allSpaces[(i + 5) * 2];
    const checkIn = new Date(now.getTime() - (i + 1) * 24 * 60 * 60 * 1000);
    const checkOut = new Date(checkIn.getTime() + 90 * 60 * 1000);
    await Session.create({
      space: space._id,
      vehiclePlate: driverPlates[i % driverPlates.length],
      checkInAt: checkIn,
      checkOutAt: checkOut,
      paymentStatus: 'paid',
      amountPaid: 50 + (i % 100),
    });
  }
  console.log('Created sessions');

  // 8. Violations (15)
  const violationTypes = ['overstay', 'no_permit', 'disabled_misuse', 'no_parking', 'payment_evasion'];
  for (let i = 0; i < 15; i++) {
    await Violation.create({
      type: violationTypes[i % violationTypes.length],
      vehiclePlate: driverPlates[i % driverPlates.length],
      facility: facilities[i % facilities.length]._id,
      space: allSpaces[i * 3]._id,
      reportedAt: new Date(now.getTime() - i * 24 * 60 * 60 * 1000),
      status: ['pending', 'verified', 'paid', 'appealed'][i % 4],
      fineAmount: 500 + (i % 5) * 200,
      reportedBy: 'officer@enforcement.gov',
    });
  }
  console.log('Created violations');

  // 9. OccupancyLog (sample last 7 days, 3 snapshots per day for 2 facilities)
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  for (const fac of facilities.slice(0, 2)) {
    const facSpaces = allSpaces.filter((s) => s.facility.toString() === fac._id.toString()).slice(0, 5);
    for (let d = 0; d < 7; d++) {
      const ts = new Date(sevenDaysAgo.getTime() + d * 24 * 60 * 60 * 1000);
      for (const hour of [9, 12, 18]) {
        const logTs = new Date(ts);
        logTs.setHours(hour, 0, 0, 0);
        const status = hour === 12 ? 'occupied' : 'available';
        for (const sp of facSpaces) {
          await OccupancyLog.create({
            space: sp._id,
            facility: fac._id,
            status,
            timestamp: logTs,
          });
        }
      }
    }
  }
  console.log('Created occupancy logs');

  console.log('\nSeed completed. You can login with:');
  console.log('  planner@city.gov / password123 (city_planner)');
  console.log('  manager@parking.op / password123 (facility_manager)');
  console.log('  officer@enforcement.gov / password123 (enforcement_officer)');
  console.log('  driver1@test.com / password123 (driver)');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
