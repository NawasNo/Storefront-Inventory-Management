
import { useCallback, useEffect, useState } from 'react';
import ProductCard from './components/ProductCard';
import ProductDetails from './pages/ProductDetails';
import AdminProducts from './pages/AdminProducts';
import ShoppingCart from './pages/ShoppingCart';
import OrderConfirmation from './pages/OrderConfirmation';
import Orders from './pages/Orders';
import Login from './pages/Login';
import Register from './pages/Register';
import {
  login, register, getCurrentUser, logout,
} from './services/auth';
import {
  getProducts,
  getAdminProducts,
  createProduct,
  updateProduct,
} from './services/products';
import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
} from './services/cart';
import {
  checkout,
  getOrders,
  getOrderById,
} from './services/orders';
import './App.css';

const App = () => {
  const [products, setProducts] = useState([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState('');
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [currentPage, setCurrentPage] = useState('login');
  const [cart, setCart] = useState([]);
  const [cartLoading, setCartLoading] = useState(true);
  const [cartError, setCartError] = useState('');
  const [cartRetrievalFailed, setCartRetrievalFailed] = useState(false);
  const [cartUpdating, setCartUpdating] = useState(false);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [completedOrder, setCompletedOrder] = useState(null);
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState('');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [user, setUser] = useState(null);
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [sessionLoading, setSessionLoading] = useState(true);

  const resetApplicationState = useCallback(() => {
    setProducts([]);
    setProductsLoading(true);
    setProductsError('');
    setCart([]);
    setCartLoading(true);
    setCartError('');
    setCartRetrievalFailed(false);
    setCartUpdating(false);
    setCheckoutLoading(false);
    setCheckoutError('');
    setCompletedOrder(null);
    setOrders([]);
    setOrdersLoading(false);
    setOrdersError('');
    setSelectedOrder(null);
  }, []);

  const handleSessionExpired = useCallback(() => {
    setUser(null);
    resetApplicationState();
    setSelectedProductId(null);
    setCurrentPage('login');
    setAuthError('Your session has expired. Please sign in again.');
    window.scrollTo(0, 0);
  }, [resetApplicationState]);

  useEffect(() => {
    const checkSession = async () => {
      try {
        const data = await getCurrentUser();

        setUser(data.user);
        setCurrentPage('storefront');
      } catch {
        setUser(null);
        setCurrentPage('login');
      } finally {
        setSessionLoading(false);
      }
    };

    checkSession();
  }, []);

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let cancelled = false;

    const loadProducts = async () => {
      try {
        const data = user.role === 'admin'
          ? await getAdminProducts()
          : await getProducts();

        if (!cancelled) {
          setProducts(data.products);
          setProductsError('');
        }
      } catch (error) {
        if (!cancelled) {
          if (error.status === 401) {
            handleSessionExpired();
            return;
          }

          setProductsError(error.message);
        }
      } finally {
        if (!cancelled) {
          setProductsLoading(false);
        }
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, [user, handleSessionExpired]);

  useEffect(() => {
    if (!user || user.role !== 'customer') {
      return undefined;
    }

    let cancelled = false;

    const loadCart = async () => {
      try {
        const data = await getCart();

        if (!cancelled) {
          setCart(data.items);
          setCartError('');
          setCartRetrievalFailed(false);
        }
      } catch (error) {
        if (!cancelled) {
          if (error.status === 401) {
            handleSessionExpired();
            return;
          }

          setCartError(error.message);
          setCartRetrievalFailed(true);
        }
      } finally {
        if (!cancelled) {
          setCartLoading(false);
        }
      }
    };

    loadCart();

    return () => {
      cancelled = true;
    };
  }, [user, handleSessionExpired]);

  const cartCount = cart.reduce(
    (total, item) => total + item.quantity,
    0,
  );

  const activeProducts = products.filter(
    (product) => product.is_active === 1,
  );

  const selectedProduct = activeProducts.find(
    (product) => product.product_id === selectedProductId,
  );

  const handleSelectProduct = (product) => {
    if (!user || product.is_active !== 1) {
      return;
    }

    setSelectedProductId(product.product_id);
    setCurrentPage('details');
    window.scrollTo(0, 0);
  };

  const handleStorefront = () => {
    if (!user) {
      return;
    }

    setSelectedProductId(null);
    setCurrentPage('storefront');
    window.scrollTo(0, 0);
  };

  const handleAdmin = () => {
    if (!user || user.role !== 'admin') {
      return;
    }

    setSelectedProductId(null);
    setCurrentPage('admin');
    window.scrollTo(0, 0);
  };

  const handleCart = () => {
    if (!user || user.role !== 'customer') {
      return;
    }

    setSelectedProductId(null);
    setCurrentPage('cart');
    window.scrollTo(0, 0);
  };

  const handleLoginPage = () => {
    setAuthError('');
    setSelectedProductId(null);
    setCurrentPage('login');
    window.scrollTo(0, 0);
  };

  const handleRegisterPage = () => {
    setAuthError('');
    setSelectedProductId(null);
    setCurrentPage('register');
    window.scrollTo(0, 0);
  };

  const handleLogin = async (credentials) => {
    setAuthError('');
    setAuthLoading(true);

    try {
      const data = await login(credentials);

      resetApplicationState();
      setUser(data.user);
      setSelectedProductId(null);
      setCurrentPage('storefront');
      window.scrollTo(0, 0);
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (userData) => {
    setAuthError('');
    setAuthLoading(true);

    try {
      await register(userData);
      handleLoginPage();
    } catch (error) {
      setAuthError(error.message);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    if (cartUpdating || checkoutLoading || ordersLoading) {
      return;
    }

    setAuthError('');

    try {
      await logout();

      setUser(null);
      resetApplicationState();
      handleLoginPage();
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setAuthError(error.message);
    }
  };

  const handleRetryCart = async () => {
    if (
      !user
      || user.role !== 'customer'
      || cartLoading
      || cartUpdating
      || checkoutLoading
    ) {
      return;
    }

    setCartLoading(true);
    setCartError('');

    try {
      const data = await getCart();

      setCart(data.items);
      setCartRetrievalFailed(false);
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setCartError(error.message);
      setCartRetrievalFailed(true);
    } finally {
      setCartLoading(false);
    }
  };

  const handleCartOperation = async (operation) => {
    if (
      !user
      || user.role !== 'customer'
      || cartLoading
      || cartRetrievalFailed
      || cartUpdating
      || checkoutLoading
    ) {
      return;
    }

    setCartUpdating(true);
    setCartError('');
    setCheckoutError('');

    try {
      await operation();

      try {
        const data = await getCart();

        setCart(data.items);
        setCartRetrievalFailed(false);
      } catch (error) {
        if (error.status === 401) {
          handleSessionExpired();
          return;
        }

        setCartRetrievalFailed(true);
        setCartError(
          'Your cart was updated, but could not be refreshed. Please retry loading your cart.',
        );
      }
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setCartError(error.message);
    } finally {
      setCartUpdating(false);
    }
  };

  const handleAddToCart = async (productId) => {
    await handleCartOperation(
      () => addCartItem(productId, 1),
    );
  };

  const handleUpdateCartQuantity = async (cartItemId, quantity) => {
    if (!Number.isSafeInteger(quantity)) {
      return;
    }

    await handleCartOperation(() => (
      quantity <= 0
        ? removeCartItem(cartItemId)
        : updateCartItem(cartItemId, quantity)
    ));
  };

  const handleRemoveFromCart = async (cartItemId) => {
    await handleCartOperation(
      () => removeCartItem(cartItemId),
    );
  };

  const handleCheckout = async () => {
    if (
      !user
      || user.role !== 'customer'
      || cartLoading
      || cartRetrievalFailed
      || cartUpdating
      || checkoutLoading
      || cart.length === 0
    ) {
      return;
    }

    setCheckoutLoading(true);
    setCheckoutError('');

    try {
      const data = await checkout();

      setCompletedOrder(data.order);
      setCart([]);
      setCartError('');
      setCurrentPage('confirmation');
      window.scrollTo(0, 0);

      try {
        const productData = await getProducts();
        setProducts(productData.products);
      } catch (error) {
        if (error.status === 401) {
          handleSessionExpired();
          return;
        }

        setProductsError(error.message);
      }
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setCheckoutError(error.message);

      if (error.status === 409) {
        try {
          const data = await getCart();

          setCart(data.items);
          setCartRetrievalFailed(false);
          setCartError('');
        } catch (cartRefreshError) {
          if (cartRefreshError.status === 401) {
            handleSessionExpired();
            return;
          }

          setCartRetrievalFailed(true);
          setCartError(cartRefreshError.message);
        }
      }
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleOrders = async () => {
    if (
      !user
      || user.role !== 'customer'
      || checkoutLoading
      || ordersLoading
    ) {
      return;
    }

    setOrdersLoading(true);
    setOrdersError('');
    setSelectedOrder(null);
    setSelectedProductId(null);
    setCurrentPage('orders');
    window.scrollTo(0, 0);

    try {
      const data = await getOrders();
      setOrders(data.orders);
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setOrdersError(error.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleOrderDetails = async (orderId) => {
    if (
      !user
      || user.role !== 'customer'
      || ordersLoading
      || checkoutLoading
    ) {
      return;
    }

    setOrdersLoading(true);
    setOrdersError('');
    setSelectedOrder(null);

    try {
      const data = await getOrderById(orderId);
      setSelectedOrder(data.order);
      window.scrollTo(0, 0);
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
        return;
      }

      setOrdersError(error.message);
    } finally {
      setOrdersLoading(false);
    }
  };

  const handleSaveProduct = async (productData, editingId) => {
    try {
      if (editingId !== null && editingId !== undefined) {
        const data = await updateProduct(editingId, productData);

        setProducts((previousProducts) => (
          previousProducts.map((product) => (
            product.product_id === editingId
              ? data.product
              : product
          ))
        ));
      } else {
        const data = await createProduct(productData);

        setProducts((previousProducts) => [
          ...previousProducts,
          data.product,
        ]);
      }
    } catch (error) {
      if (error.status === 401) {
        handleSessionExpired();
      }

      throw error;
    }
  };

  const handleDeactivateProduct = async (productId) => {
    await handleSaveProduct({ is_active: 0 }, productId);
  };

  const renderPage = () => {
    if (sessionLoading) {
      return (
        <section className="auth-page">
          <p>Loading...</p>
        </section>
      );
    }

    if (!user) {
      if (currentPage === 'register') {
        return (
          <Register
            onRegister={handleRegister}
            onLogin={handleLoginPage}
            error={authError}
            loading={authLoading}
          />
        );
      }

      return (
        <Login
          onLogin={handleLogin}
          onRegister={handleRegisterPage}
          error={authError}
          loading={authLoading}
        />
      );
    }

    if (currentPage === 'confirmation' && completedOrder) {
      return (
        <OrderConfirmation
          order={completedOrder}
          onBack={handleStorefront}
        />
      );
    }

    if (currentPage === 'orders' && user.role === 'customer') {
      return (
        <Orders
          orders={orders}
          selectedOrder={selectedOrder}
          loading={ordersLoading}
          error={ordersError}
          onSelectOrder={handleOrderDetails}
          onBackToOrders={handleOrders}
          onBack={handleStorefront}
        />
      );
    }

    if (productsLoading) {
      return <p>Loading products...</p>;
    }

    if (productsError) {
      return <p role="alert">{productsError}</p>;
    }

    if (currentPage === 'admin' && user.role === 'admin') {
      return (
        <AdminProducts
          products={products}
          onSave={handleSaveProduct}
          onDeactivate={handleDeactivateProduct}
          onBack={handleStorefront}
        />
      );
    }

    if (currentPage === 'cart') {
      return (
        <ShoppingCart
          cart={cart}
          loading={cartLoading}
          updating={cartUpdating || checkoutLoading}
          error={cartError}
          retrievalFailed={cartRetrievalFailed}
          checkoutLoading={checkoutLoading}
          checkoutError={checkoutError}
          onRetry={handleRetryCart}
          onCheckout={handleCheckout}
          onUpdateQuantity={handleUpdateCartQuantity}
          onRemove={handleRemoveFromCart}
          onBack={handleStorefront}
        />
      );
    }

    if (currentPage === 'details' && selectedProduct) {
      return (
        <ProductDetails
          product={selectedProduct}
          isCustomer={user.role === 'customer'}
          cartLoading={cartLoading}
          cartUpdating={cartUpdating || cartRetrievalFailed}
          cartError={cartError}
          onBack={handleStorefront}
          onAddToCart={handleAddToCart}
        />
      );
    }

    return (
      <>
        <section className="welcome-section" id="home">
          <p className="eyebrow">ELECTRONICS & ACCESSORIES</p>
          <h1>Welcome to TechStore</h1>
          <p>
            Explore our collection of electronics and accessories
            for your everyday needs.
          </p>
          <a className="shop-button" href="#products">
            Shop Products
          </a>
        </section>

        <section className="products-section" id="products">
          <div className="section-heading">
            <h2>Our Products</h2>
            <p>Browse our available electronics and accessories.</p>
          </div>

          <div className="product-grid">
            {activeProducts.map((product) => (
              <ProductCard
                key={product.product_id}
                product={product}
                onSelect={handleSelectProduct}
              />
            ))}
          </div>
        </section>
      </>
    );
  };

  return (
    <>
      <header className="site-header">
        <div className="header-content">
          <a
            className="store-logo"
            href="#home"
            onClick={handleStorefront}
          >
            TechStore
          </a>

          <nav className="store-nav">
            {!sessionLoading && (
              user ? (
                <>
                  <a
                    href="#products"
                    aria-disabled={checkoutLoading}
                    onClick={(event) => {
                      if (checkoutLoading) {
                        event.preventDefault();
                        return;
                      }

                      handleStorefront();
                    }}
                  >
                    Products
                  </a>

                  {user.role === 'customer' && (
                    <>
                      <button
                        type="button"
                        className="admin-nav-button"
                        onClick={handleCart}
                        disabled={checkoutLoading}
                      >
                        Cart ({cartCount})
                      </button>

                      <button
                        type="button"
                        className="admin-nav-button"
                        onClick={handleOrders}
                        disabled={checkoutLoading || ordersLoading}
                      >
                        Orders
                      </button>
                    </>
                  )}

                  {user.role === 'admin' && (
                    <button
                      type="button"
                      className="admin-nav-button"
                      onClick={handleAdmin}
                    >
                      Admin
                    </button>
                  )}

                  <button
                    type="button"
                    className="admin-nav-button"
                    onClick={handleLogout}
                    disabled={cartUpdating || checkoutLoading || ordersLoading}
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="admin-nav-button"
                    onClick={handleLoginPage}
                    disabled={authLoading}
                  >
                    Sign In
                  </button>

                  <button
                    type="button"
                    className="admin-nav-button"
                    onClick={handleRegisterPage}
                    disabled={authLoading}
                  >
                    Register
                  </button>
                </>
              )
            )}
          </nav>
        </div>
      </header>
      <main>
        {user && authError && (
          <p className="auth-error" role="alert">
            {authError}
          </p>
        )}

        {renderPage()}
      </main>

      <footer className="site-footer">
        <p>TechStore — Storefront & Inventory Management</p>
      </footer>
    </>
  );
};

export default App;
