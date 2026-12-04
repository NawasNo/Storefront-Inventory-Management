const db = require('../config/database');
const { checkout } = require('../controllers/orderController');

// Mock database dependency
jest.mock('../config/database', () => ({
  prepare: jest.fn(),
  transaction: jest.fn(),
}));

describe('Order Controller - checkout()', () => {
  let req;
  let res;
  let getMock;
  let allMock;
  let runMock;
  let immediateMock;
  let consoleErrorMock;
  let cartItems;

  beforeEach(() => {
    jest.resetAllMocks();

    req = {
      user: {
        user_id: 3,
      },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    cartItems = [
      {
        product_id: 1,
        name: 'Laptop',
        quantity: 2,
        price_cents: 89999,
        stock_quantity: 10,
        is_active: 1,
      },
      {
        product_id: 2,
        name: 'Wireless Mouse',
        quantity: 3,
        price_cents: 2599,
        stock_quantity: 50,
        is_active: 1,
      },
    ];

    getMock = jest.fn().mockReturnValue({
      cart_id: 1,
    });

    allMock = jest.fn().mockReturnValue(cartItems);

    runMock = jest.fn().mockReturnValue({
      changes: 1,
      lastInsertRowid: 10,
    });

    immediateMock = jest.fn();

    db.prepare.mockReturnValue({
      get: getMock,
      all: allMock,
      run: runMock,
    });

    db.transaction.mockImplementation((callback) => {
      immediateMock.mockImplementation(callback);

      return {
        immediate: immediateMock,
      };
    });

    consoleErrorMock = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorMock.mockRestore();
  });

  // Test 1: Successful checkout
  test('should complete checkout successfully with multiple products', () => {
    checkout(req, res);

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(immediateMock).toHaveBeenCalledTimes(1);

    expect(getMock).toHaveBeenCalledWith(3);
    expect(allMock).toHaveBeenCalledWith(1);

    // Verify order creation
    expect(db.prepare).toHaveBeenCalledWith(expect.stringMatching(/INSERT INTO orders/i));

    expect(runMock).toHaveBeenNthCalledWith(1, 3, 187795);

    // Verify first order item and historical price
    expect(runMock).toHaveBeenNthCalledWith(2, 10, 1, 2, 89999);

    // Verify first product inventory deduction
    expect(runMock).toHaveBeenNthCalledWith(3, 2, 1, 2);

    // Verify first inventory sale transaction
    expect(runMock).toHaveBeenNthCalledWith(4, 1, -2, 10, 'Order checkout');

    // Verify second order item and historical price
    expect(runMock).toHaveBeenNthCalledWith(5, 10, 2, 3, 2599);

    // Verify second product inventory deduction
    expect(runMock).toHaveBeenNthCalledWith(6, 3, 2, 3);

    // Verify second inventory sale transaction
    expect(runMock).toHaveBeenNthCalledWith(7, 2, -3, 10, 'Order checkout');

    // Verify cart clearance
    expect(db.prepare).toHaveBeenCalledWith(expect.stringMatching(/DELETE FROM cart_items/i));

    expect(runMock).toHaveBeenNthCalledWith(8, 1);

    // Verify cart timestamp update
    expect(db.prepare).toHaveBeenCalledWith(expect.stringMatching(/UPDATE carts/i));

    expect(runMock).toHaveBeenNthCalledWith(9, 1);

    expect(runMock).toHaveBeenCalledTimes(9);

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Order placed successfully.',
      order: {
        order_id: 10,
        status: 'confirmed',
        total_amount_cents: 187795,
        items: [
          {
            product_id: 1,
            name: 'Laptop',
            quantity: 2,
            unit_price_cents: 89999,
            subtotal_cents: 179998,
          },
          {
            product_id: 2,
            name: 'Wireless Mouse',
            quantity: 3,
            unit_price_cents: 2599,
            subtotal_cents: 7797,
          },
        ],
      },
    });
  });

  // Test 2: Shopping cart not found
  test('should return an error when the shopping cart does not exist', () => {
    getMock.mockReturnValue(undefined);

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(404);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Shopping cart not found.',
    });

    expect(allMock).not.toHaveBeenCalled();
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 3: Empty shopping cart
  test('should reject checkout when the shopping cart is empty', () => {
    allMock.mockReturnValue([]);

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Shopping cart is empty.',
    });

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 4: Inactive product
  test('should reject checkout when a product is inactive', () => {
    cartItems[0].is_active = 0;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product is no longer available.',
      product_id: 1,
      name: 'Laptop',
    });

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 5: Insufficient stock
  test('should reject checkout when inventory is insufficient', () => {
    cartItems[0].stock_quantity = 1;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Insufficient stock for checkout.',
      product_id: 1,
      name: 'Laptop',
      requested_quantity: 2,
      available_quantity: 1,
    });

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 6: Invalid stored product quantity
  test('should reject an invalid stored product quantity', () => {
    cartItems[0].quantity = 2.5;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Invalid cart or product data.',
      }),
    );

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 7: Invalid stored product price
  test('should reject an invalid stored product price', () => {
    cartItems[0].price_cents = 89999.5;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Invalid cart or product data.',
      }),
    );

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 8: Invalid stored inventory quantity
  test('should reject an invalid stored inventory quantity', () => {
    cartItems[0].stock_quantity = 10.5;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Invalid cart or product data.',
      }),
    );

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 9: Order total exceeds safe integer limit
  test('should reject an order total exceeding the safe integer limit', () => {
    cartItems[0].price_cents = Number.MAX_SAFE_INTEGER;

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Invalid order total.',
    });

    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 10: Inventory deduction failure
  test('should handle an inventory deduction failure', () => {
    runMock
      .mockReturnValueOnce({
        lastInsertRowid: 10,
        changes: 1,
      })
      .mockReturnValueOnce({
        changes: 1,
      })
      .mockReturnValueOnce({
        changes: 0,
      });

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Unable to deduct product inventory.',
      }),
    );

    expect(runMock).toHaveBeenCalledTimes(3);

    expect(db.prepare).not.toHaveBeenCalledWith(expect.stringMatching(/DELETE FROM cart_items/i));
  });

  // Test 11: Inventory transaction insertion failure
  test('should handle an inventory transaction insertion failure', () => {
    runMock
      .mockReturnValueOnce({
        lastInsertRowid: 10,
        changes: 1,
      })
      .mockReturnValueOnce({
        changes: 1,
      })
      .mockReturnValueOnce({
        changes: 1,
      })
      .mockImplementationOnce(() => {
        throw new Error('Inventory transaction failed');
      });

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Inventory transaction failed',
      }),
    );

    expect(runMock).toHaveBeenCalledTimes(4);

    expect(db.prepare).not.toHaveBeenCalledWith(expect.stringMatching(/DELETE FROM cart_items/i));
  });

  // Test 12: Unexpected database error
  test('should handle unexpected database errors', () => {
    db.prepare.mockImplementationOnce(() => {
      throw new Error('Database unavailable');
    });

    checkout(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to complete checkout.',
    });

    expect(consoleErrorMock).toHaveBeenCalledWith(
      'Checkout error:',
      expect.objectContaining({
        message: 'Database unavailable',
      }),
    );

    expect(runMock).not.toHaveBeenCalled();
  });
});
