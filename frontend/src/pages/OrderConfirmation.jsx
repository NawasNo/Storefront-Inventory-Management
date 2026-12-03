const OrderConfirmation = ({ order, onBack }) => {
  const formatPrice = (cents) => `$${(cents / 100).toFixed(2)}`;

  return (
    <section className="shopping-cart-page">
      <h1>Order Confirmation</h1>

      <p>Your order has been placed successfully!</p>

      <div className="cart-summary">
        <h2>Order #{order.order_id}</h2>

        <p>
          Status: <strong>{order.status}</strong>
        </p>

        <h3>Order Details</h3>

        <div className="cart-items">
          {order.items.map((item) => (
            <div className="cart-item" key={item.product_id}>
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
          Total: <strong>{formatPrice(order.total_amount_cents)}</strong>
        </p>

        <button
          type="button"
          className="cart-primary-button"
          onClick={onBack}
        >
          Continue Shopping
        </button>
      </div>
    </section>
  );
};

export default OrderConfirmation;
