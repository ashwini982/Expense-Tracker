// Pure JavaScript Fetch API Client (No Axios / No npm dependencies)
window.ApiClient = (function () {
  function getToken() {
    return localStorage.getItem('token');
  }

  function getUser() {
    try {
      const raw = localStorage.getItem('user');
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function setSession(data) {
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    const userObj = {
      id: data.id,
      username: data.username,
      email: data.email,
      avatar: data.avatar || 'default_avatar.png'
    };
    localStorage.setItem('user', JSON.stringify(userObj));
    return userObj;
  }

  function clearSession() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }

  function buildUrl(path, params) {
    if (!params) return path;
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.append(k, String(v));
      }
    });
    const str = qs.toString();
    return str ? `${path}?${str}` : path;
  }

  async function request(method, path, body, params) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(buildUrl(path, params), {
      method,
      headers,
      body: body !== undefined && body !== null ? JSON.stringify(body) : undefined
    });

    if (res.status === 401 && !path.startsWith('/api/auth/login') && !path.startsWith('/api/auth/register')) {
      clearSession();
      window.dispatchEvent(new CustomEvent('copperflow:unauthorized'));
    }

    const text = await res.text();
    let json = {};
    try {
      json = text ? JSON.parse(text) : {};
    } catch (_) {
      json = { message: text };
    }

    if (!res.ok) {
      const err = new Error(json.message || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return json;
  }

  async function downloadFile(path, params, filename) {
    const headers = {};
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    const res = await fetch(buildUrl(path, params), { method: 'GET', headers });
    if (!res.ok) {
      throw new Error('Failed to export report');
    }
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  }

  return {
    getToken,
    getUser,
    setSession,
    clearSession,
    get: (path, params) => request('GET', path, null, params),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    del: (path) => request('DELETE', path),
    downloadFile
  };
})();
