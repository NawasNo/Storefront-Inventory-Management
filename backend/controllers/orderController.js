const db = require('../config/database');

const checkout = (req, res) => {
  try {
    const { user_id: userId } = req.user;

    const checkoutTransaction = db.transaction(() => {
      // 1. Retrieve the authenticated user's cart
      const cart = db
        .prepare(
          `
        SELECT cart_id
        FROM carts
        WHERE user_id = ?
        `,
        )
        .get(userId);

      if (!cart) {
        return {
          status: 404,
          message: 'Shopping cart not found.',
        };
      }

      // 2. Retrieve cart items and current product details
      const cartItems = db
        .prepare(
          `
        SELECT
          ci.product_id,
          ci.quantity,
          p.name,
          p.price_cents,
          p.stock_quantity,
          p.is_active
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.product_id
        WHERE ci.cart_id = ?
        ORDER BY ci.cart_items_id
        `,
        )
        .all(cart.cart_id);

      if (cartItems.length === 0) {
        return {
          status: 400,
          message: 'Shopping cart is empty.',
        };
      }

      // Validate stored quantities, prices, and inventory values
      const hasInvalidCartData = cartItems.some(
        (item) =>
          !Number.isSafeInteger(item.quantity) ||
          item.quantity <= 0 ||
          !Number.isSafeInteger(item.price_cents) ||
          item.price_cents <= 0 ||
          !Number.isSafeInteger(item.stock_quantity) ||
          item.stock_quantity < 0,
      );

      if (hasInvalidCartData) {
        throw new Error('Invalid cart or product data.');
      }

      // 3. Validate product availability and stock
      const invalidItem = cartItems.find(
        (item) => item.is_active !== 1 || item.quantity > item.stock_quantity,
      );

      if (invalidItem) {
        if (invalidItem.is_active !== 1) {
          return {
            status: 409,
            message: 'Product is no longer available.',
            product_id: invalidItem.product_id,
            name: invalidItem.name,
          };
        }

        return {
          status: 409,
          message: 'Insufficient stock for checkout.',
          product_id: invalidItem.product_id,
          name: invalidItem.name,
          requested_quantity: invalidItem.quantity,
          available_quantity: invalidItem.stock_quantity,
        };
      }

      // 4. Calculate the order total using current prices
      const totalAmountCents = cartItems.reduce(
        (total, item) => total + item.quantity * item.price_cents,
        0,
      );

      if (!Number.isSafeInteger(totalAmountCents) || totalAmountCents <= 0) {
        return {
          status: 400,
          message: 'Invalid order total.',
        };
      }

      // 5. Create the order
      const orderResult = db
        .prepare(
          `
        INSERT INTO orders (user_id, total_amount_cents, status)
        VALUES (?, ?, 'confirmed')
        `,
        )
        .run(userId, totalAmountCents);

      const orderId = orderResult.lastInsertRowid;

      // 6. Prepare statements for order items and inventory
      const insertOrderItem = db.prepare(
        `
        INSERT INTO order_items (
          order_id,
          product_id,
          quantity,
          unit_price_cents
        )
        VALUES (?, ?, ?, ?)
        `,
      );

      const updateProductStock = db.prepare(
        `
        UPDATE products
        SET
          stock_quantity = stock_quantity - ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE product_id = ?
          AND stock_quantity >= ?
          AND is_active = 1
        `,
      );

      const insertInventoryTransaction = db.prepare(
        `
        INSERT INTO inventory_transactions (
          product_id,
          quantity_changed,
          transaction_type,
          reference_order_id,
          notes
        )
        VALUES (?, ?, 'sale', ?, ?)
        `,
      );

      // 7. Create order items and deduct inventory
      cartItems.forEach((item) => {
        insertOrderItem.run(orderId, item.product_id, item.quantity, item.price_cents);

        const stockResult = updateProductStock.run(item.quantity, item.product_id, item.quantity);

        if (stockResult.changes !== 1) {
          throw new Error('Unable to deduct product inventory.');
        }

        insertInventoryTransaction.run(item.product_id, -item.quantity, orderId, 'Order checkout');
      });

      // 8. Clear the shopping cart
      db.prepare(
        `
        DELETE FROM cart_items
        WHERE cart_id = ?
        `,
      ).run(cart.cart_id);

      // 9. Update the cart timestamp
      db.prepare(
        `
        UPDATE carts
        SET updated_at = CURRENT_TIMESTAMP
        WHERE cart_id = ?
        `,
      ).run(cart.cart_id);

      // 10. Prepare the order confirmation response
      const orderItems = cartItems.map((item) => ({
        product_id: item.product_id,
        name: item.name,
        quantity: item.quantity,
        unit_price_cents: item.price_cents,
        subtotal_cents: item.quantity * item.price_cents,
      }));

      return {
        status: 201,
        message: 'Order placed successfully.',
        order: {
          order_id: orderId,
          status: 'confirmed',
          total_amount_cents: totalAmountCents,
          items: orderItems,
        },
      };
    });

    const result = checkoutTransaction.immediate();

    const { status, ...responseBody } = result;

    return res.status(status).json(responseBody);
  } catch (error) {
    console.error('Checkout error:', error);

    return res.status(500).json({
      message: 'Unable to complete checkout.',
    });
  }
};

const getOrders = (req, res) => {
  try {
    const { user_id: userId } = req.user;

    const orders = db
      .prepare(
        `
      SELECT
        order_id,
        total_amount_cents,
        status,
        created_at,
        updated_at
      FROM orders
      WHERE user_id = ?
      ORDER BY created_at DESC, order_id DESC
      `,
      )
      .all(userId);

    return res.status(200).json({
      orders,
    });
  } catch (error) {
    console.error('Get orders error:', error);

    return res.status(500).json({
      message: 'Unable to retrieve orders.',
    });
  }
};

const getOrderById = (req, res) => {
  try {
    const { user_id: userId } = req.user;
    const { id } = req.params;
    const orderId = Number(id);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        message: 'Invalid order ID.',
      });
    }

    // Retrieve the order belonging to the authenticated user
    const order = db
      .prepare(
        `
      SELECT
        order_id,
        total_amount_cents,
        status,
        created_at,
        updated_at
      FROM orders
      WHERE order_id = ?
        AND user_id = ?
      `,
      )
      .get(orderId, userId);

    if (!order) {
      return res.status(404).json({
        message: 'Order not found.',
      });
    }

    // Retrieve purchased products and historical prices
    const items = db
      .prepare(
        `
      SELECT
        oi.order_items_id,
        oi.product_id,
        p.name,
        p.image_url,
        oi.quantity,
        oi.unit_price_cents,
        oi.quantity * oi.unit_price_cents AS subtotal_cents
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      WHERE oi.order_id = ?
      ORDER BY oi.order_items_id
      `,
      )
      .all(orderId);

    return res.status(200).json({
      order: {
        ...order,
        items,
      },
    });
  } catch (error) {
    console.error('Get order details error:', error);

    return res.status(500).json({
      message: 'Unable to retrieve order details.',
    });
  }
};

module.exports = {
  checkout,
  getOrders,
  getOrderById,
};
