/** Public endpoints - no auth token */

export async function publicNearby(params) {
  const q = new URLSearchParams(params).toString();
  const res = await fetch(`/api/public/facilities/nearby${q ? `?${q}` : ''}`);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}
