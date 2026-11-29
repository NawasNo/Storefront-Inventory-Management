const API_URL = '/api/products';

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
      data?.message || 'Product request failed.',
    );

    error.status = response.status;
    throw error;
  }

  if (!data) {
    throw new Error('Invalid response from the server.');
  }

  return data;
};

export const getProducts = () => (
  request('')
);

export const getAdminProducts = () => (
  request('/admin')
);

export const getProductById = (productId) => (
  request(`/${productId}`)
);

export const createProduct = (productData) => (
  request('', 'POST', productData)
);

export const updateProduct = (productId, productData) => (
  request(`/${productId}`, 'PATCH', productData)
);