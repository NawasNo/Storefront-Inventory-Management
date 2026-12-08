# Backend Setup and Testing

## 1. Overview

This document explains how to configure, run, and test the backend for our Storefront & Inventory Management System. The backend provides RESTful APIs for authentication, product management, shopping carts, and order processing. SQLite stores application data, and purchases are simulated without real payment processing.

## 2. Technologies Used

| Technology | Purpose |
|---|---|
| Node.js and Express | Backend runtime and REST API routing |
| SQLite and better-sqlite3 | Database storage and transactions |
| bcryptjs | Password hashing |
| express-session and better-sqlite3-session-store | Persistent session management |
| cors | Cross-origin requests with credentials |
| dotenv | Environment configuration |
| nodemon | Development server restarts |
| Jest | Automated unit testing and coverage |
| cURL | Manual API testing |

## 3. Backend Structure

```text
backend/
├── config/
│   ├── database.js
│   ├── paths.js
│   └── session.js
├── controllers/
│   ├── authController.js
│   ├── cartController.js
│   ├── orderController.js
│   └── productController.js
├── database/
│   ├── init.js
│   ├── schema.sql
│   └── seed.js
├── middleware/
│   └── authMiddleware.js
├── routes/
│   ├── authRoutes.js
│   ├── cartRoutes.js
│   ├── orderRoutes.js
│   └── productRoutes.js
├── tests/
│   ├── authController.test.js
│   ├── cartController.test.js
│   └── orderController.test.js
├── app.js
├── package.json
└── package-lock.json
```

## 4. Backend Setup

### Requirements

- Node.js 24 (recommended)
- npm
- Git
- SQLite CLI
- cURL for manual API testing

Node.js 24 is recommended to maintain consistency with the
production backend environment.

### Install Dependencies

From the repository root:

```bash
cd backend
npm ci
```

### Environment Configuration

Create `backend/.env` with the following development settings:

| Variable | Description | Required |
|----------|-------------|----------|
| `PORT` | Backend server port (default: 5001) | No |
| `FRONTEND_URL` | Allowed frontend origin for CORS (default: http://localhost:5173) | No |
| `NODE_ENV` | Application environment | No |
| `SESSION_SECRET` | Secret used to sign session cookies | Yes |
| `ADMIN_PASSWORD` | Password used for seeded administrator accounts | Required for seeding |
| `CUSTOMER_PASSWORD` | Password used for the seeded customer account | Required for seeding |
| `DATABASE_DIR` | Directory used to store the application and session databases. Defaults to `backend/database/` when not specified | No for local development; configured for production |

The `DATABASE_DIR` environment variable allows the application
to use different database storage locations in development
and production.

- Local development: `backend/database/`
- Railway production: `/data`

The database directory is created automatically if it does not
already exist. Both `store.db` and `sessions.db` use the
configured database directory.

Generate a random session secret locally and use its output in place of the placeholder:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

The application loads environment variables through dotenv. The default backend port is 5001, and the default allowed frontend origin is `http://localhost:5173`. Do not commit the actual `.env` file or share session secrets.

### Database Initialization

From the `backend/` directory, initialize the SQLite database:

```bash
npm run db:init
```

This command executes `database/init.js`, which reads the
database schema from `database/schema.sql` and creates the
required tables and indexes.

Database initialization can be executed multiple times without
resetting existing application data.

Alternatively, the database can be initialized manually using
the SQLite CLI:

```bash
sqlite3 database/store.db < database/schema.sql
```

The manual command above assumes the default local database
directory is being used.

To populate the database with sample users, products, carts,
and initial inventory transactions, run:

```bash
npm run db:seed
```

Configure `ADMIN_PASSWORD` and `CUSTOMER_PASSWORD` in
`backend/.env` before executing the seed script.

The seed script does not overwrite existing users or products
and does not reset existing inventory quantities.

For additional information, refer to the
[Database Setup and Testing Guide](DATABASE_SETUP.md).

### Start the Backend

```bash
npm run dev
```

Alternatively, use `npm start` to run without nodemon. Verify the server and database:

```bash
curl -i http://localhost:5001/api/health
```

Expected HTTP 200 response (product count depends on database contents):

```json
{"message":"Server and database connected successfully","productCount":5}
```

### Production Startup

The backend includes a production startup command:

```bash
npm run start:production
```

This command initializes the database schema before starting
the Express server.

The production startup process:

1. Resolves the configured database directory.
2. Initializes the SQLite database schema.
3. Configures persistent session storage.
4. Starts the Express server on the configured port.

The server listens on `0.0.0.0` to support deployment in
container-based hosting environments.

In production, Express is configured to trust the reverse proxy,
and session cookies use the secure attribute.

For detailed production configuration, refer to the
[Production Deployment Guide](DEPLOYMENT_SETUP.md).

## 5. Authentication and Authorization

Public registration creates customer accounts, hashes passwords, and creates the associated cart. Login establishes a session. Protected routes require an authenticated user; administrator product operations additionally require the admin role. Cart and order queries are scoped to the authenticated user.

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a customer |
| POST | `/api/auth/login` | Public | Establish a session |
| GET | `/api/auth/me` | Authenticated | Retrieve current user |
| POST | `/api/auth/logout` | Session optional | End the session |

Registration accepts `name`, `email`, and `password`. Email addresses are normalized, duplicate accounts are rejected, and public requests cannot assign the admin role. Passwords must contain at least eight characters and no more than 72 UTF-8 bytes.

## 6. Product Management API

| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/products` | Authenticated | List active products |
| GET | `/api/products/admin` | Admin | List all products |
| GET | `/api/products/:id` | Authenticated | Retrieve product details |
| POST | `/api/products` | Admin | Create product |
| PATCH | `/api/products/:id` | Admin | Update product or activation status |

Product creation requires SKU, name, category and a positive integer price in cents. Stock must be a nonnegative safe integer. Description and image URL are strings; activation status is 0 or 1. Duplicate SKUs are checked case-insensitively. Initial nonzero stock generates an `addition` transaction; stock changes generate `adjustment` transactions. Products are deactivated through PATCH with `{"is_active":0}` rather than deleted. Inactive product details are accessible to administrators but not customers.

## 7. Shopping Cart API

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/cart` | Retrieve cart items and total |
| POST | `/api/cart/items` | Add product or increase quantity |
| PUT | `/api/cart/items/:id` | Replace cart item quantity |
| DELETE | `/api/cart/items/:id` | Remove cart item |
| DELETE | `/api/cart` | Clear items while retaining cart |

POST accepts `product_id` and `quantity`; PUT accepts `quantity`. For PUT and DELETE, `:id` is the `cart_items_id`, not the product ID. Adding a new item returns 201; increasing an existing item returns 200. Quantities must be positive safe integers and must not exceed available stock. Cart prices use current product prices. Adding items does not deduct inventory.

## 8. Order Processing API

All endpoints require authentication.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/orders/checkout` | Complete simulated purchase |
| GET | `/api/orders` | Retrieve current user's order history |
| GET | `/api/orders/:id` | Retrieve an order belonging to current user |

Checkout reads the user's cart, validates availability and stock, calculates the total from current prices, creates the order and order items, deducts stock, records sale transactions, clears the cart, and updates its timestamp. These operations run in one immediate SQLite transaction. Successful checkout returns HTTP 201. Order items retain the purchase price in `unit_price_cents`. Order history is sorted newest first. No administrator-wide order listing or order status update endpoint is defined in the supplied routes.

## 9. Manual API Testing

Use a disposable local development database and test accounts. The following commands are reproducible examples; product IDs, cart item IDs and order IDs must be taken from actual responses. Checkout and product writes change the database. Never use real account credentials in committed documentation.

### Authentication

Run in a separate terminal while the backend is running. Use a unique test email and a disposable password for this example.

```bash
BASE_URL=http://localhost:5001
curl -i -X POST "$BASE_URL/api/auth/register" \
  -H 'Content-Type: application/json' \
  -d '{"name":"API Test","email":"api-test@example.com","password":"ExampleOnly123!"}'

curl -sS -c customer-cookies.txt -X POST "$BASE_URL/api/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"api-test@example.com","password":"ExampleOnly123!"}'

curl -i -b customer-cookies.txt "$BASE_URL/api/auth/me"
```

Registration should return 201 for a new account; repeating the same registration should return 409. Login and current-user retrieval should return 200 for valid credentials and session. Use a new test email if the example account already exists.

### Product API

```bash
curl -i -b customer-cookies.txt "$BASE_URL/api/products"
curl -i -b customer-cookies.txt "$BASE_URL/api/products/1"
curl -i -b customer-cookies.txt "$BASE_URL/api/products/admin"
curl -i "$BASE_URL/api/products"
```

Expected results: 200 for available product reads, 403 for customer access to the admin listing, and 401 without authentication. Product ID 1 is an example; select an available product from the listing.

To test administrator operations, log in with a configured development admin account using a separate cookie file (`admin-cookies.txt`). The following examples require that session:

```bash
curl -i -b admin-cookies.txt "$BASE_URL/api/products/admin"
curl -i -b admin-cookies.txt -X POST "$BASE_URL/api/products" \
  -H 'Content-Type: application/json' \
  -d '{"sku":"API-TEST-001","name":"Test Product","category":"Testing","price_cents":1000,"stock_quantity":5}'
```

Use the returned product ID in the following commands (replace `PRODUCT_ID`):

```bash
curl -i -b admin-cookies.txt -X PATCH "$BASE_URL/api/products/PRODUCT_ID" \
  -H 'Content-Type: application/json' -d '{"stock_quantity":8}'
curl -i -b admin-cookies.txt -X PATCH "$BASE_URL/api/products/PRODUCT_ID" \
  -H 'Content-Type: application/json' -d '{"is_active":0}'
```

Expected: 201 for creation, 200 for valid updates, 409 for duplicate SKU, and 400 for invalid data. Customer requests to administrator-only product creation and
update endpoints should return HTTP 403. These restrictions can
be verified using an authenticated customer session.

### Shopping Cart API

Choose an active product with sufficient stock; the example assumes product 1 has at least three units available and the cart is empty.

```bash
curl -i -b customer-cookies.txt "$BASE_URL/api/cart"
curl -i -b customer-cookies.txt -X POST "$BASE_URL/api/cart/items" \
  -H 'Content-Type: application/json' -d '{"product_id":1,"quantity":2}'
curl -i -b customer-cookies.txt -X POST "$BASE_URL/api/cart/items" \
  -H 'Content-Type: application/json' -d '{"product_id":1,"quantity":1}'
```

Expected: 201 for the first add and 200 for the second, with quantity 3 and the same cart item ID. Replace `CART_ITEM_ID` with the returned ID:

```bash
curl -i -b customer-cookies.txt -X PUT "$BASE_URL/api/cart/items/CART_ITEM_ID" \
  -H 'Content-Type: application/json' -d '{"quantity":1}'
curl -i -b customer-cookies.txt -X DELETE "$BASE_URL/api/cart/items/CART_ITEM_ID"
curl -i -b customer-cookies.txt -X DELETE "$BASE_URL/api/cart"
```

Verify that invalid quantities return 400, unavailable products return 404 when added, excessive quantities return 409, and another customer's cart item cannot be modified or removed. Verify stock is unchanged by cart operations.

### Checkout and Order History

Add an available product to the empty cart before checkout:

```bash
curl -i -b customer-cookies.txt -X POST "$BASE_URL/api/cart/items" \
  -H 'Content-Type: application/json' -d '{"product_id":1,"quantity":1}'
curl -i -b customer-cookies.txt -X POST "$BASE_URL/api/orders/checkout"
curl -i -b customer-cookies.txt "$BASE_URL/api/cart"
curl -i -b customer-cookies.txt "$BASE_URL/api/orders"
curl -i -b customer-cookies.txt "$BASE_URL/api/orders/ORDER_ID"
```

Replace `ORDER_ID` with the ID returned by checkout. Verify HTTP 201 for successful checkout, empty cart afterward, correct order total and historical price, and reduced stock. Repeating checkout with an empty cart returns 400. Inactive products or insufficient stock return 409 and preserve the cart. Invalid order IDs return 400; nonexistent orders or orders belonging to another user return 404.

### Logout and Cleanup

```bash
curl -i -b customer-cookies.txt -X POST "$BASE_URL/api/auth/logout"
rm -f customer-cookies.txt
```

Log out administrator sessions as well if used and remove their cookie files. Keep cookie files out of version control.

## 10. Database Integration Testing

Manual development testing previously verified the following behaviors:

| Scenario | Observed result |
|---|---|
| Cart operations | Stock remained unchanged |
| Successful checkout | Orders, order items and sale records created; stock deducted; cart cleared |
| Inactive product or insufficient stock | Checkout rejected without partial writes |
| Historical price | Order item price remained unchanged after product price update |
| Exact available stock | Checkout succeeded and stock reached zero |
| Simulated database write failure | Transaction rolled back and cart was preserved |
| Competing checkout requests | One succeeded and the other was rejected when stock was insufficient |
| Order ownership | Other customers could not retrieve the order |
| Database integrity | Foreign-key check returned no violations and integrity check returned `ok` |

The competing-request test was performed against a single backend process; it does not establish multi-process concurrency behavior. These are historical manual results, not tests rerun as part of writing this guide.

Read-only verification queries (from `backend/`, open `sqlite3 database/store.db`):

```sql
PRAGMA foreign_key_check;
PRAGMA integrity_check;

SELECT p.product_id, p.name, p.stock_quantity,
       COALESCE(SUM(t.quantity_changed), 0) AS recorded_stock
FROM products p
LEFT JOIN inventory_transactions t ON p.product_id = t.product_id
GROUP BY p.product_id;

SELECT o.order_id, o.total_amount_cents,
       COALESCE(SUM(oi.quantity * oi.unit_price_cents), 0) AS item_total
FROM orders o
LEFT JOIN order_items oi ON o.order_id = oi.order_id
GROUP BY o.order_id;
```

For a database with complete inventory history, recorded stock should match product stock. Order totals should match the sum of their items. Refer to [Database Setup and Testing](DATABASE_SETUP.md) for schema and constraint testing.

## 11. Automated Unit Testing

Jest is installed as a development dependency. The unit tests isolate controller logic using mocked SQLite statements and transactions, Express request/response objects, and bcrypt hashing for registration. A running server, seeded database, or environment credentials are not required.

| Test file | Function | Test cases |
|---|---|---:|
| `tests/authController.test.js` | `register()` | 14 |
| `tests/cartController.test.js` | `addCartItem()` | 11 |
| `tests/orderController.test.js` | `checkout()` | 12 |
| **Total** | **3 functions** | **37** |

From `backend/`:

```bash
npm test
npm test -- --verbose
npm test -- --verbose tests/orderController.test.js
npm run test:watch
npm run test:coverage
```

Registration tests cover successful registration, required fields, invalid types, whitespace-only names, invalid email, name and email length limits, short and oversized passwords, duplicate email, normalization, admin role restriction, unique constraint errors and unexpected database errors.

Cart tests cover new items, cumulative quantities, invalid product IDs and quantities, missing carts and products, inactive products, insufficient stock, cumulative stock limits, safe integer overflow and unexpected database errors.

Checkout tests cover multiple products, missing and empty carts, inactive products, insufficient stock, invalid stored quantities/prices/stock, unsafe totals, inventory deduction failure, inventory transaction insertion failure and unexpected database errors.

### Test Results (December 2, 2026)

```text
Test Suites: 3 passed, 3 total
Tests:       37 passed, 37 total
Snapshots:   0 total
```

All 37 tests passed, satisfying the requirement to test at least three functions.

### Code Coverage

| Controller | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| Authentication | 55.38% | 55.31% | 25% | 55.38% |
| Shopping Cart | 34.65% | 46% | 27.27% | 35% |
| Order Processing | 72.05% | 80% | 77.77% | 71.64% |
| **Overall** | **51.28%** | **57.48%** | **42.85%** | **51.29%** |

The report covers the three controller files loaded by the tests, not the entire backend. The 100% test pass rate does not imply 100% code coverage. Other controller functions and the Product API are not directly covered by these unit tests. Mocked tests verify controller behavior and expected database interactions, not actual SQL execution, transaction rollback, or HTTP middleware integration. Generated coverage reports should be ignored by Git.

## 12. Troubleshooting and Security

| Issue | Suggested action |
|---|---|
| Port already in use | Stop the conflicting process or use another port, e.g. `PORT=5050 npm run dev`, and update the frontend proxy and test URL |
| Missing database tables | Initialize a fresh database using the schema; do not overwrite existing data |
| Session configuration error | Verify `SESSION_SECRET` in `backend/.env` |
| HTTP 401 | Log in and send the session cookie with requests |
| HTTP 403 | Use an authorized administrator account for admin endpoints |
| CORS error | Check `FRONTEND_URL`, frontend proxy settings and credential handling |
| Dependency error | Verify Node.js compatibility and run `npm ci` from `backend/` |

### Dependency Security

During production deployment preparation, the backend
dependencies were reviewed using npm security auditing tools.

The unused `sqlite3` npm package was identified as the source
of an indirect high-severity vulnerability involving the
`tar` package.

The application already uses `better-sqlite3` for database
operations, so the unused `sqlite3` dependency was removed.

The following commands were used during dependency
investigation and verification:

```bash
npm audit
npm audit --omit=dev
npm explain tar
npm ls sqlite3
npm ls better-sqlite3
```

#### Security Audit Results

| Severity | Before Cleanup | After Cleanup |
|----------|---------------:|--------------:|
| High | 1 | 0 |
| Moderate | 19 | 19 |
| Production vulnerabilities | 1 | 0 |

After removing the unused dependency, the production dependency
audit reported zero known vulnerabilities at the time of testing.

The remaining moderate vulnerabilities were associated with
development dependencies.

Forced dependency upgrades or downgrades were avoided to
prevent unnecessary compatibility issues.

Backend unit tests, database connectivity, database integrity,
and server startup were verified following the dependency
cleanup.

Do not commit environment secrets, local databases, session cookie files, `node_modules/` or generated `coverage/` reports.

## 13. Current Status

The backend has been implemented, integrated with the frontend,
tested, and deployed to Railway.

The following functionality has been completed:

- User registration and authentication
- Persistent session management
- Role-based authentication and authorization
- Product and inventory management
- Persistent shopping cart management
- Transactional checkout and order processing
- Automatic inventory deduction
- Inventory transaction recording
- Customer order history and order details
- Automated backend unit testing
- Manual REST API testing
- Database integration and integrity testing
- Production database initialization
- Persistent production database and session storage
- Production dependency security review
- Frontend and backend integration
- Basic production functional testing

All 37 automated backend unit tests passed successfully.

### Production URLs

- Frontend: https://techstore-frontend-mu.vercel.app/
- Backend: https://storefront-inventory-management-production.up.railway.app
- Backend Health Check: https://storefront-inventory-management-production.up.railway.app/api/health
- Frontend API Health Check: https://techstore-frontend-mu.vercel.app/api/health

### Current Limitations

- Purchases are simulated without real payment processing.
- Administrator-wide order management is not implemented.
- Automated unit testing focuses on three selected controller
  functions rather than the entire backend.
- Concurrent checkout testing was performed against a single
  backend process.

For production deployment instructions, refer to the
[Production Deployment Guide](DEPLOYMENT_SETUP.md).