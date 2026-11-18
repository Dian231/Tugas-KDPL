// Semua request lewat sini. credentials: 'include' supaya cookie sesi PHP ikut terkirim.
async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan.')
  return data
}

export const api = {
  me: () => request('/auth/me.php'),
  login: (email, password, portal) =>
    request('/auth/login.php', { method: 'POST', body: JSON.stringify({ email, password, portal }) }),
  register: (name, email, password) =>
    request('/auth/register.php', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  logout: () => request('/auth/logout.php', { method: 'POST' }),
  articles: () => request('/articles.php'),
  adminArea: () => request('/admin_area.php'),
}
