const db = require('../config/database');
const { addCartItem } = require('../controllers/cartController');

// Mock database dependency
jest.mock('../config/database', () => ({
  prepare: jest.fn(),
  transaction: jest.fn(),
}));

describe('Shopping Cart Controller - addCartItem()', () => {
  let req;
  let res;
  let getMock;
  let runMock;
  let immediateMock;
  let consoleErrorMock;

  beforeEach(() => {
    jest.resetAllMocks();

    req = {
      user: {
        user_id: 3,
      },
      body: {
        product_id: 1,
        quantity: 2,
      },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    getMock = jest.fn();

    runMock = jest.fn().mockReturnValue({
      changes: 1,
    });

    immediateMock = jest.fn();

    db.prepare.mockReturnValue({
      get: getMock,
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

  // Helper to configure database responses
  const mockCartData = ({ stock = 10, isActive = 1, existingItem } = {}) => {
    getMock
      .mockReturnValueOnce({
        cart_id: 1,
      })
      .mockReturnValueOnce({
        product_id: 1,
        stock_quantity: stock,
        is_active: isActive,
      })
      .mockReturnValueOnce(existingItem)
      .mockReturnValueOnce({
        cart_items_id: 5,
      });
  };

  // Test 1: Successfully add a new product
  test('should add a new product to the cart successfully', () => {
    mockCartData();

    addCartItem(req, res);

    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(immediateMock).toHaveBeenCalledTimes(1);

    expect(getMock).toHaveBeenNthCalledWith(1, 3);
    expect(getMock).toHaveBeenNthCalledWith(2, 1);
    expect(getMock).toHaveBeenNthCalledWith(3, 1, 1);
    expect(getMock).toHaveBeenNthCalledWith(4, 1, 1, 2);

    expect(db.prepare).toHaveBeenCalledWith(expect.stringMatching(/INSERT INTO cart_items/i));

    expect(db.prepare).toHaveBeenCalledWith(expect.stringMatching(/UPDATE carts/i));

    expect(runMock).toHaveBeenCalledTimes(1);
    expect(runMock).toHaveBeenCalledWith(1);

    // Inventory should not be deducted
    expect(db.prepare).not.toHaveBeenCalledWith(expect.stringMatching(/UPDATE\s+products/i));

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product added to cart successfully.',
      cart_items_id: 5,
      product_id: 1,
      quantity: 2,
    });
  });

  // Test 2: Increase an existing cart item's quantity
  test('should increase the quantity of an existing cart item', () => {
    mockCartData({
      existingItem: {
        quantity: 3,
      },
    });

    addCartItem(req, res);

    expect(getMock).toHaveBeenNthCalledWith(4, 1, 1, 5);

    expect(runMock).toHaveBeenCalledWith(1);

    expect(db.prepare).not.toHaveBeenCalledWith(expect.stringMatching(/UPDATE\s+products/i));

    expect(res.status).toHaveBeenCalledWith(200);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Cart item quantity updated successfully.',
      cart_items_id: 5,
      product_id: 1,
      quantity: 5,
    });
  });

  // Test 3: Invalid product ID
  test('should reject an invalid product ID', () => {
    req.body.product_id = -1;

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product ID and quantity must be positive integers.',
    });

    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.prepare).not.toHaveBeenCalled();
  });

  // Test 4: Invalid quantity
  test('should reject an invalid quantity', () => {
    req.body.quantity = 0;

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product ID and quantity must be positive integers.',
    });

    expect(db.transaction).not.toHaveBeenCalled();
    expect(db.prepare).not.toHaveBeenCalled();
  });

  // Test 5: Shopping cart not found
  test('should return an error when the cart does not exist', () => {
    getMock.mockReturnValueOnce(undefined);

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(404);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Cart not found.',
    });

    expect(getMock).toHaveBeenCalledTimes(1);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 6: Product not found
  test('should reject a nonexistent product', () => {
    getMock
      .mockReturnValueOnce({
        cart_id: 1,
      })
      .mockReturnValueOnce(undefined);

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(404);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product not available.',
    });

    expect(getMock).toHaveBeenCalledTimes(2);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 7: Inactive product
  test('should reject an inactive product', () => {
    mockCartData({
      isActive: 0,
    });

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(404);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Product not available.',
    });

    expect(getMock).toHaveBeenCalledTimes(2);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 8: Insufficient stock
  test('should reject a quantity exceeding available stock', () => {
    req.body.quantity = 11;

    mockCartData({
      stock: 10,
    });

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Insufficient stock for the requested quantity.',
    });

    expect(getMock).toHaveBeenCalledTimes(3);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 9: Cumulative quantity exceeds available stock
  test('should reject a cumulative quantity exceeding available stock', () => {
    req.body.quantity = 4;

    mockCartData({
      stock: 10,
      existingItem: {
        quantity: 8,
      },
    });

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(409);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Insufficient stock for the requested quantity.',
    });

    expect(getMock).toHaveBeenCalledTimes(3);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 10: Quantity exceeds safe integer limit
  test('should reject a cumulative quantity exceeding the safe integer limit', () => {
    req.body.quantity = 1;

    mockCartData({
      stock: Number.MAX_SAFE_INTEGER,
      existingItem: {
        quantity: Number.MAX_SAFE_INTEGER,
      },
    });

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(400);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Quantity is too large.',
    });

    expect(getMock).toHaveBeenCalledTimes(3);
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 11: Unexpected database error
  test('should handle unexpected database errors', () => {
    db.prepare.mockImplementationOnce(() => {
      throw new Error('Database unavailable');
    });

    addCartItem(req, res);

    expect(res.status).toHaveBeenCalledWith(500);

    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to add product to cart.',
    });

    expect(consoleErrorMock).toHaveBeenCalled();
    expect(runMock).not.toHaveBeenCalled();
  });
});
