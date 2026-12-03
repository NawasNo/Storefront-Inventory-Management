import { useState } from 'react';

const ShoppingCart = ({
  cart,
  loading,
  updating,
  error,
  retrievalFailed,
  checkoutLoading,
  checkoutError,
  onRetry,
  onCheckout,
  onUpdateQuantity,
  onRemove,
  onBack,
}) => {
  const [showCheckout, setShowCheckout] = useState(false);
  const [failedImages, setFailedImages] = useState({});

  const cartItems = cart;

  const canCheckout = !retrievalFailed && cartItems.length > 0 && cartItems.every(
    (item) => item.is_active === 1
      && item.quantity > 0
      && item.quantity <= item.stock_quantity,
  );

  const totalCents = cartItems.reduce(
    (total, item) => total + item.subtotal_cents,
    0,
  );

  const formatPrice = (cents) => `$${(cents / 100).toFixed(2)}`;

  const renderCart = () => {
    if (loading) {
      return <p>Loading shopping cart...</p>;
    }

    if (retrievalFailed) {
      return (
        <button
          type="button"
          className="cart-primary-button"
          disabled={updating}
          onClick={onRetry}
        >
          Retry
        </button>
      );
    }

    if (cartItems.length === 0) {
      return <p>Your shopping cart is empty.</p>;
    }

    return (
      <>
        <div className="cart-items">
          {cartItems.map((item) => (
            <div className="cart-item" key={item.cart_items_id}>
              {item.image_url && !failedImages[item.product_id] ? (
                <img
                  src={item.image_url}
                  alt={item.name}
                  className="cart-item-image"
                  onError={() => setFailedImages((previous) => ({
                    ...previous,
                    [item.product_id]: true,
                  }))}
                />
              ) : (
                <div className="cart-item-image cart-image-fallback">
                  <span>No Image Available</span>
                </div>
              )}

              <div className="cart-item-info">
                <h2>{item.name}</h2>
                <p>{formatPrice(item.price_cents)} each</p>

                <div className="cart-quantity-controls">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    disabled={
                      updating
                      || (item.is_active !== 1 && item.quantity > 1)
                    }
                    onClick={() => onUpdateQuantity(
                      item.cart_items_id,
                      Math.min(item.quantity - 1, item.stock_quantity),
                    )}
                  >
                    −
                  </button>

                  <span>{item.quantity}</span>

                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    disabled={
                      updating
                      || item.is_active !== 1
                      || item.quantity >= item.stock_quantity
                    }
                    onClick={() => onUpdateQuantity(
                      item.cart_items_id,
                      item.quantity + 1,
                    )}
                  >
                    +
                  </button>
                </div>

                <button
                  type="button"
                  className="cart-remove-button"
                  disabled={updating}
                  onClick={() => onRemove(item.cart_items_id)}
                >
                  Remove
                </button>

                {item.is_active !== 1 && (
                  <p>This product is no longer available.</p>
                )}

                {item.quantity > item.stock_quantity && (
                  <p>
                    Only {item.stock_quantity} available.
                  </p>
                )}
              </div>

              <strong>
                {formatPrice(item.subtotal_cents)}
              </strong>
            </div>
          ))}
        </div>

        <div className="cart-summary">
          <h2>Order Summary</h2>
          <p>
            Total: <strong>{formatPrice(totalCents)}</strong>
          </p>

          {showCheckout && canCheckout ? (
            <>
              <h3>Review Your Order</h3>
              <p>
                Please review your items and total before placing your order.
              </p>

              <button
                type="button"
                className="cart-primary-button"
                disabled={!canCheckout || updating}
                onClick={onCheckout}
              >
                {checkoutLoading ? 'Placing Order...' : 'Place Order'}
              </button>

              <button
                type="button"
                className="cart-secondary-button"
                disabled={updating}
                onClick={() => setShowCheckout(false)}
              >
                Back to Cart
              </button>
            </>
          ) : (
            <button
              type="button"
              className="cart-primary-button"
              disabled={!canCheckout || updating}
              onClick={() => setShowCheckout(true)}
            >
              Proceed to Checkout
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <section className="shopping-cart-page">
      <button
        type="button"
        className="back-button"
        disabled={checkoutLoading}
        onClick={onBack}
      >
        ← Continue Shopping
      </button>

      <h1>Shopping Cart</h1>

      {error && (
        <p className="auth-error" role="alert">{error}</p>
      )}

      {checkoutError && (
        <p className="auth-error" role="alert">{checkoutError}</p>
      )}

      {renderCart()}
    </section>
  );
};

export default ShoppingCart;
