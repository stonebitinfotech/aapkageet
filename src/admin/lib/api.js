/* Calls to the admin API (/api/admin/*). The login cookie is sent automatically. */

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details || {};
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const res = await fetch(`/api/admin${path}`, {
    method,
    credentials: 'include',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: form || (body ? JSON.stringify(body) : undefined),
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !path.startsWith('/auth/')) window.dispatchEvent(new Event('admin:logged-out'));
  if (!res.ok) throw new ApiError(data.message || `Request failed (${res.status})`, res.status, data.details);
  return data;
}

export const query = (params) => {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null && v !== undefined));
  return q.toString() ? `?${q}` : '';
};

export const upload = (files) => {
  const form = new FormData();
  [...files].forEach((f) => form.append('files', f));
  return api('/media', { method: 'POST', form });
};
