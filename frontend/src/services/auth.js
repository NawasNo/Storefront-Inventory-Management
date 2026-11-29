const API_URL = '/api/auth';

const request = async (endpoint, method = 'GET', body) => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    ...(body && { body: JSON.stringify(body) }),
  });

  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || 'Authentication request failed.',
    );

    error.status = response.status;
    throw error;
  }

  if (!data) {
    throw new Error('Invalid response from the server.');
  }

  return data;
};

export const register = (userData) => (
  request('/register', 'POST', userData)
);

export const login = (credentials) => (
  request('/login', 'POST', credentials)
);

export const getCurrentUser = () => (
  request('/me')
);

export const logout = () => (
  request('/logout', 'POST')
);