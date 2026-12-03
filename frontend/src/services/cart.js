const API_URL = '/api/cart';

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
      data?.message || 'Shopping cart request failed.',
    );

    error.status = response.status;
    throw error;
  }

  if (!data) {
    throw new Error('Invalid response from the server.');
  }

  return data;
};

export const getCart = () => (
  request('')
);

export const addCartItem = (productId, quantity = 1) => (
  request('/items', 'POST', {
    product_id: productId,
    quantity,
  })
);

export const updateCartItem = (cartItemId, quantity) => (
  request(`/items/${cartItemId}`, 'PUT', {
    quantity,
  })
);

export const removeCartItem = (cartItemId) => (
  request(`/items/${cartItemId}`, 'DELETE')
);

export const clearCart = () => (
  request('', 'DELETE')
);
