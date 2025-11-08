const locations = new Map(); // key: staffId, value: { staffId, lat, lng, accuracy, updatedAt, online }

function upsertLocation(payload) {
  const { staffId, lat, lng, accuracy, updatedAt, online } = payload;
  const now = updatedAt ? new Date(updatedAt).toISOString() : new Date().toISOString();
  const prev = locations.get(staffId) || {};
  const merged = { staffId, lat, lng, accuracy, updatedAt: now, online: online ?? true, ...prev };
  locations.set(staffId, merged);
  return merged;
}

function getAllLocations() {
  return Array.from(locations.values());
}

function getLocationsByDepartment(department, staffList) {
  const dict = new Map(staffList.map((s) => [String(s._id), s]));
  const results = [];
  for (const loc of locations.values()) {
    const staff = dict.get(String(loc.staffId));
    if (!staff) continue;
    if (!department || staff.department === department) {
      results.push({
        staffId: String(loc.staffId),
        name: staff.fullName,
        department: staff.department,
        lat: loc.lat,
        lng: loc.lng,
        accuracy: loc.accuracy,
        updatedAt: loc.updatedAt,
        online: loc.online,
      });
    }
  }
  return results;
}

module.exports = { upsertLocation, getAllLocations, getLocationsByDepartment };