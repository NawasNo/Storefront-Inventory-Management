const Orders = ({
  orders,
  selectedOrder,
  loading,
  error,
  onSelectOrder,
  onBackToOrders,
  onBack,
}) => {
  const formatPrice = (cents) => `$${(cents / 100).toFixed(2)}`;

  const renderOrders = () => {
    if (loading) {
      return <p>Loading orders...</p>;
    }

    if (error) {
      return (
        <p className="auth-error" role="alert">
          {error}
        </p>
      );
    }

    if (selectedOrder) {
      return (
        <div className="cart-summary">
          <h2>Order #{selectedOrder.order_id}</h2>

          <p>
            Status: <strong>{selectedOrder.status}</strong>
          </p>

          <p>Order Date: {selectedOrder.created_at}</p>

          <div className="cart-items">
            {selectedOrder.items.map((item) => (
              <div
                className="cart-item"
                key={item.order_items_id}
              >
                <div className="cart-item-info">
                  <h2>{item.name}</h2>
                  <p>Quantity: {item.quantity}</p>
                  <p>{formatPrice(item.unit_price_cents)} each</p>
                </div>

                <strong>
                  {formatPrice(item.subtotal_cents)}
                </strong>
              </div>
            ))}
          </div>

          <p>
            Total:{' '}
            <strong>
              {formatPrice(selectedOrder.total_amount_cents)}
            </strong>
          </p>
        </div>
      );
    }

    if (orders.length === 0) {
      return <p>You have not placed any orders yet.</p>;
    }

    return (
      <div className="cart-items">
        {orders.map((order) => (
          <div className="cart-item" key={order.order_id}>
            <div className="cart-item-info">
              <h2>Order #{order.order_id}</h2>
              <p>Order Date: {order.created_at}</p>
              <p>Status: {order.status}</p>
              <p>
                Total: {formatPrice(order.total_amount_cents)}
              </p>
            </div>

            <button
              type="button"
              className="cart-primary-button"
              onClick={() => onSelectOrder(order.order_id)}
            >
              View Details
            </button>
          </div>
        ))}
      </div>
    );
  };

  return (
    <section className="shopping-cart-page">
      <button
        type="button"
        className="back-button"
        disabled={loading}
        onClick={selectedOrder ? onBackToOrders : onBack}
      >
        {selectedOrder ? '← Back to Orders' : '← Continue Shopping'}
      </button>

      <h1>{selectedOrder ? 'Order Details' : 'Order History'}</h1>

      {renderOrders()}
    </section>
  );
};

export default Orders;
