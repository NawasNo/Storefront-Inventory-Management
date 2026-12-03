const API_URL = '/api/orders';

const request = async (endpoint, method = 'GET') => {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const error = new Error(
      data?.message || 'Order request failed.',
    );

    error.status = response.status;
    throw error;
  }

  if (!data) {
    throw new Error('Invalid response from the server.');
  }

  return data;
};

export const checkout = () => (
  request('/checkout', 'POST')
);

export const getOrders = () => (
  request('')
);

export const getOrderById = (orderId) => (
  request(`/${orderId}`)
);
