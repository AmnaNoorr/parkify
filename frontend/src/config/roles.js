/**
 * Role labels and permissions. Backend enforces same rules.
 * Actors: Admin (city_planner), Operator (facility_manager), Officer (enforcement_officer),
 * Supervisor (enforcement_supervisor), Attendant, Driver, System Admin.
 */
export const ROLE_LABELS = {
  city_planner: 'Admin',
  facility_manager: 'Operator',
  enforcement_officer: 'Officer',
  enforcement_supervisor: 'Supervisor',
  attendant: 'Attendant',
  driver: 'Driver',
  system_admin: 'System Admin',
};

export const ROLES = {
  ADMIN: 'city_planner',
  OPERATOR: 'facility_manager',
  OFFICER: 'enforcement_officer',
  SUPERVISOR: 'enforcement_supervisor',
  ATTENDANT: 'attendant',
  DRIVER: 'driver',
  SYSTEM_ADMIN: 'system_admin',
};

export function canAccessFacilities(role) {
  return [ROLES.ADMIN, ROLES.OPERATOR, ROLES.ATTENDANT].includes(role);
}

export function canCreateOrEditFacility(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

export function canDeleteFacility(role) {
  return role === ROLES.ADMIN;
}

export function canAccessSpaces(role) {
  return [ROLES.ADMIN, ROLES.OPERATOR, ROLES.ATTENDANT].includes(role);
}

export function canCreateOrDeleteSpaces(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

export function canAccessAnalytics(role) {
  return role === ROLES.ADMIN || role === ROLES.OPERATOR;
}

export function canReportViolation(role) {
  return role === ROLES.OFFICER;
}

export function canUpdateViolationStatus(role) {
  return role === ROLES.OFFICER || role === ROLES.SUPERVISOR;
}

export function canCreateReservation(role) {
  return role === ROLES.DRIVER;
}

export function canStartSession(role) {
  return role === ROLES.DRIVER || role === ROLES.ATTENDANT;
}

export function canAccessMap(role) {
  return !!role;
}

export function canAccessViolations(role) {
  return !!role;
}

export function canAccessReservations(role) {
  return !!role;
}

export function canAccessSessions(role) {
  return !!role;
}

export function canAccessZones(role) {
  return role === ROLES.ADMIN || role === ROLES.SYSTEM_ADMIN;
}

export function canAccessTenants(role) {
  return role === ROLES.ADMIN || role === ROLES.SYSTEM_ADMIN;
}

export function canManageUsers(role) {
  return role === ROLES.SYSTEM_ADMIN || role === ROLES.ADMIN;
}

export function canAccessDemandPrediction(role) {
  return role === ROLES.ADMIN;
}

export function canAccessRecommendation(role) {
  return role === ROLES.DRIVER;
}

export function canAccessOCR(role) {
  return role === ROLES.OFFICER;
}

export function canAccessTraffic(role) {
  return !!role;
}

export function hasRole(user, ...roles) {
  return user && roles.includes(user.role);
}
