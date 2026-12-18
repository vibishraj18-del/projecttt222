function resolveBaseUrl(rawUrl) {
  const trimmed = (rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  const protocol = trimmed.startsWith('localhost') || trimmed.startsWith('127.0.0.1') ? 'http' : 'https';
  return `${protocol}://${trimmed}`;
}

const BASE_URL = resolveBaseUrl(import.meta.env.VITE_API_URL);
const API_BASE = `${BASE_URL}/api/students`;

async function request(url, options = {}) {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchStudents({ search = '', course = 'all', status = 'all' } = {}) {
  const params = new URLSearchParams();
  if (search.trim()) params.set('search', search.trim());
  if (course && course !== 'all') params.set('course', course);
  if (status && status !== 'all') params.set('status', status);
  const query = params.toString();
  return request(`${API_BASE}${query ? `?${query}` : ''}`);
}

export function fetchStats() {
  return request(`${API_BASE}/stats`);
}

export function createStudent(payload) {
  return request(API_BASE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateStudent(id, payload) {
  return request(`${API_BASE}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteStudent(id) {
  return request(`${API_BASE}/${id}`, {
    method: 'DELETE',
  });
}
