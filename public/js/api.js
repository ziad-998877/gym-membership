// Calls our API with the login token attached.
// Example: const me = await api('/api/auth/me');
//          await api('/api/auth/me', { method: 'PUT', body: { name: 'Sara' } });
async function api(path, { method = 'GET', body } = {}) {
  const headers = { Authorization: 'Bearer ' + sessionStorage.getItem('token') };
  if (body) headers['Content-Type'] = 'application/json';

  const res = await fetch(path, { method, headers, body: body && JSON.stringify(body) });

  // Token missing or expired: the login page clears the old session
  if (res.status === 401) window.location.href = '/';

  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong');
  return data;
}
