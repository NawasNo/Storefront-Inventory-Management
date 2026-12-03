const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { register } = require('../controllers/authController');

// Mock external dependencies
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
}));

jest.mock('../config/database', () => ({
  prepare: jest.fn(),
  transaction: jest.fn(),
}));

describe('Authentication Controller - register()', () => {
  let req;
  let res;
  let getMock;
  let runMock;
  let consoleErrorMock;

  beforeEach(() => {
    jest.resetAllMocks();

    req = {
      body: {
        name: 'Test Customer',
        email: 'customer@example.com',
        password: 'TestPassword123!',
      },
    };

    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };

    getMock = jest.fn().mockReturnValue(undefined);

    runMock = jest.fn().mockReturnValue({
      lastInsertRowid: 1,
      changes: 1,
    });

    db.prepare.mockReturnValue({
      get: getMock,
      run: runMock,
    });

    db.transaction.mockImplementation((callback) => () => callback());

    bcrypt.hash.mockResolvedValue('mocked-password-hash');

    consoleErrorMock = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorMock.mockRestore();
  });

  // Test 1: Successful registration
  test('should register a new customer successfully', async () => {
    await register(req, res);

    expect(bcrypt.hash).toHaveBeenCalledWith('TestPassword123!', 10);

    expect(db.transaction).toHaveBeenCalledTimes(1);

    expect(runMock).toHaveBeenNthCalledWith(
      1,
      'Test Customer',
      'customer@example.com',
      'mocked-password-hash',
    );

    expect(runMock).toHaveBeenNthCalledWith(2, 1);

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: 'User registered successfully.',
      user: {
        user_id: 1,
        name: 'Test Customer',
        email: 'customer@example.com',
        role: 'customer',
      },
    });
  });

  // Test 2: Missing required fields
  test('should reject missing required fields', async () => {
    req.body = {};

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Name, email, and password are required.',
    });

    expect(db.prepare).not.toHaveBeenCalled();
  });

  // Test 3: Invalid input types
  test('should reject invalid input data types', async () => {
    req.body.name = 123;

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Name, email, and password are required.',
    });
  });

  // Test 4: Whitespace-only name
  test('should reject a whitespace-only name', async () => {
    req.body.name = '   ';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Name, email, and password are required.',
    });
  });

  // Test 5: Invalid email
  test('should reject an invalid email address', async () => {
    req.body.email = 'invalid-email';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Please provide a valid name and email address.',
    });
  });

  // Test 6: Name length validation
  test('should reject a name exceeding 100 characters', async () => {
    req.body.name = 'a'.repeat(101);

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Please provide a valid name and email address.',
    });
  });

  // Test 7: Email length validation
  test('should reject an email exceeding 254 characters', async () => {
    req.body.email = `${'a'.repeat(255)}@example.com`;

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Please provide a valid name and email address.',
    });
  });

  // Test 8: Minimum password length
  test('should reject a password shorter than 8 characters', async () => {
    req.body.password = 'abc123';

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Password must contain at least 8 characters.',
    });

    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  // Test 9: Maximum password byte length
  test('should reject a password exceeding 72 bytes', async () => {
    req.body.password = 'é'.repeat(37);

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Password is too long. Please choose a shorter password.',
    });

    expect(bcrypt.hash).not.toHaveBeenCalled();
  });

  // Test 10: Duplicate email
  test('should reject an already registered email', async () => {
    getMock.mockReturnValue({
      user_id: 1,
    });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      message: 'An account with this email already exists.',
    });

    expect(bcrypt.hash).not.toHaveBeenCalled();
    expect(runMock).not.toHaveBeenCalled();
  });

  // Test 11: Input normalization
  test('should normalize the email and trim the name', async () => {
    req.body.name = '  Test Customer  ';
    req.body.email = '  CUSTOMER@EXAMPLE.COM  ';

    await register(req, res);

    expect(getMock).toHaveBeenCalledWith('customer@example.com');

    expect(runMock).toHaveBeenNthCalledWith(
      1,
      'Test Customer',
      'customer@example.com',
      'mocked-password-hash',
    );

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: 'User registered successfully.',
      user: {
        user_id: 1,
        name: 'Test Customer',
        email: 'customer@example.com',
        role: 'customer',
      },
    });
  });

  // Test 12: Role restriction
  test('should prevent public registration as an admin', async () => {
    req.body.role = 'admin';

    await register(req, res);

    expect(db.prepare).toHaveBeenCalledWith(
      expect.stringMatching(/VALUES\s*\(\?,\s*\?,\s*\?,\s*'customer'\)/),
    );

    expect(res.status).toHaveBeenCalledWith(201);

    expect(res.json).toHaveBeenCalledWith({
      message: 'User registered successfully.',
      user: {
        user_id: 1,
        name: 'Test Customer',
        email: 'customer@example.com',
        role: 'customer',
      },
    });
  });

  // Test 13: Database unique constraint violation
  test('should handle a database unique constraint violation', async () => {
    const error = new Error('Duplicate email');
    error.code = 'SQLITE_CONSTRAINT_UNIQUE';

    runMock.mockImplementationOnce(() => {
      throw error;
    });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({
      message: 'An account with this email already exists.',
    });
  });

  // Test 14: Unexpected database error
  test('should handle unexpected database errors', async () => {
    db.prepare.mockImplementationOnce(() => {
      throw new Error('Database unavailable');
    });

    await register(req, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      message: 'Unable to register user. Please try again later.',
    });

    expect(consoleErrorMock).toHaveBeenCalled();
  });
});
