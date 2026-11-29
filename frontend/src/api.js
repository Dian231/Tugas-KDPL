// Semua request lewat sini. credentials: 'include' supaya cookie sesi PHP ikut terkirim.
let csrfToken = '';

export function setCsrfToken(token) {
  csrfToken = token || '';
}

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData ? {} : { 'Content-Type': 'application/json' };
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }

  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    ...options,
    headers: {
      ...headers,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (data && data.csrf_token) {
    csrfToken = data.csrf_token;
  }
  if (!res.ok) throw new Error(data.error || 'Terjadi kesalahan.');
  return data;
}

export const api = {
  myArticles: () => request('/my_articles.php'),
  me: () => request('/auth/me.php'),
  login: (email, password, portal) =>
    request('/auth/login.php', { method: 'POST', body: JSON.stringify({ email, password, portal }) }),
  register: (name, email, password) =>
    request('/auth/register.php', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  logout: () => request('/auth/logout.php', { method: 'POST' }),

  // Publik
  articles: (category = '') =>
    request(`/articles.php${category ? `?category=${encodeURIComponent(category)}` : ''}`),
  articleDetail: (slug) => request(`/article_detail.php?slug=${encodeURIComponent(slug)}`),
  categories: () => request('/categories.php'),
  adminArea: () => request('/admin_area.php'),

  // Admin CMS Artikel
  adminArticles: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/admin_articles.php${qs ? `?${qs}` : ''}`);
  },
  adminArticleDetail: (id) => request(`/admin_articles.php?id=${encodeURIComponent(id)}`),
  createArticle: (data) => request('/create_article.php', { method: 'POST', body: JSON.stringify(data) }),
  updateArticle: (data) => request('/update_article.php', { method: 'POST', body: JSON.stringify(data) }),
  publishArticle: (id) => request('/publish_article.php', { method: 'POST', body: JSON.stringify({ id }) }),
  deleteArticle: (data) => request('/delete_article.php', { method: 'POST', body: JSON.stringify(data) }),
  uploadThumbnail: (file) => {
    const fd = new FormData();
    fd.append('thumbnail', file);
    return request('/upload_thumbnail.php', { method: 'POST', body: fd });
  },

  // User Contributor Workflow (wajib login)
  userArticles: () => request('/user_articles.php'),
  userSubmitArticle: (data) => request('/user_submit_article.php', { method: 'POST', body: JSON.stringify(data) }),

  // Approval & Audit Trail workflow
  pendingArticles: () => request('/pending_articles.php'),
  approvedArticles: () => request('/approved_articles.php'),
  activityLog: () => request('/activity_log.php'),
  recordActivity: (data) => request('/record_log.php', { method: 'POST', body: JSON.stringify(data) }),
  pendingUpdates: () => request('/pending_updates.php'),
  approveUpdate: (data) => request('/approve_update.php', { method: 'POST', body: JSON.stringify(data) }),
  rejectUpdate: (data) => request('/reject_update.php', { method: 'POST', body: JSON.stringify(data) }),
  requestRevision: (data) => request('/request_revision.php', { method: 'POST', body: JSON.stringify(data) }),
  submitUpdate: (data) => request('/submit_update.php', { method: 'POST', body: JSON.stringify(data) }),

  // Website Analytics & Page View Tracking
  recordVisit: (data) => request('/record_visit.php', { method: 'POST', body: JSON.stringify(data) }),
  analytics: (params = {}) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/analytics.php${qs ? '?' + qs : ''}`);
  },

  // Analytics Dashboard – site-wide stats, top articles, users
  analyticsSite: () => request('/analytics_site.php'),

  // Security Audit – events, login history, checklist
  securityAudit: (qs = '') => request(`/security_audit.php${qs}`),
  securityAuditPost: (data) => request('/security_audit.php', { method: 'POST', body: JSON.stringify(data) }),
};
