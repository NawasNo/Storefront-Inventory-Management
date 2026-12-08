# Database Setup and Testing

## 1. Overview

This document describes the database setup and testing completed for the **Store Management and Inventory System**.

The database is implemented using **SQLite**, with **better-sqlite3** for integration with the Node.js and Express backend.

### Technologies Used

- **SQLite** – Relational database
- **Node.js** – Backend runtime
- **better-sqlite3** – SQLite database connection
- **bcryptjs** – Password hashing
- **dotenv** – Environment variable management
- **dbdiagram.io** – Database ER diagram design

---

## 2. Database Design

The database schema was designed using [dbdiagram.io](https://dbdiagram.io/) and implemented in `backend/database/schema.sql`.

The database consists of seven tables:

| Table | Description |
|-------|-------------|
| `users` | Stores customer and admin account information |
| `products` | Stores product details, pricing, and stock quantities |
| `carts` | Maintains one shopping cart per user |
| `cart_items` | Stores products and quantities added to carts |
| `orders` | Stores customer orders and their statuses |
| `order_items` | Stores individual products purchased in each order |
| `inventory_transactions` | Records stock additions, sales, adjustments, and returns |

### Database Relationships

- One user can have one shopping cart.
- One user can place multiple orders.
- One cart can contain multiple cart items.
- One product can appear in multiple cart items.
- One order can contain multiple order items.
- One product can appear in multiple order items.
- One product can have multiple inventory transactions.
- An inventory transaction can optionally reference an order.

### Constraints and Data Integrity

The schema includes:

- Primary keys and foreign keys
- `UNIQUE` constraints for user emails and product SKUs
- Role validation (`customer` or `admin`)
- Positive product prices and cart quantities
- Nonnegative stock quantities
- Unique product entries within each cart
- Foreign-key delete rules (`CASCADE`, `RESTRICT`, and `SET NULL`)
- Indexes to improve product, order, cart, and inventory queries

Product prices are stored in **integer cents** to avoid floating-point precision issues.

The schema also includes `created_at` and `updated_at` columns where applicable.

- `created_at` values are automatically generated using SQLite's `CURRENT_TIMESTAMP`.
- Updating `updated_at` requires application logic or database triggers.

---

## 3. Database Creation

The schema was saved in:

`backend/database/schema.sql`

From the `backend/` directory, the following command was used to create the database:

```bash
sqlite3 database/store.db < database/schema.sql
```

The database was opened using:

```bash
sqlite3 database/store.db
```

### Automatic Database Initialization

An automatic database initialization script was introduced during
production deployment preparation.

The initialization script is located at:

`backend/database/init.js`

From the `backend/` directory, run:

```bash
npm run db:init
```

The initialization script:

- Resolves the configured database directory.
- Creates the database directory if it does not exist.
- Creates the SQLite database if it does not exist.
- Reads the schema from `database/schema.sql`.
- Creates the required tables and indexes.
- Enables foreign-key enforcement.
- Configures Write-Ahead Logging (WAL).
- Configures a database busy timeout.
- Executes schema initialization within a transaction.

The initialization process can be executed multiple times without
resetting existing application data.

This command is used for both local development and production
deployment.

### Database Verification

The following SQLite commands were executed:

```sql
.tables
.indexes

PRAGMA foreign_key_list(cart_items);
PRAGMA foreign_key_list(order_items);
PRAGMA foreign_key_list(inventory_transactions);

PRAGMA foreign_key_check;
```

### Results

- All seven tables were successfully created.
- Expected indexes were created.
- Foreign-key relationships were correctly configured.
- `PRAGMA foreign_key_check` returned no violations.

**Status: Passed**

---

## 4. Sample Data Insertion

A `database/seed.js` script was created to populate the database with sample users, products, carts, and initial inventory transactions.

### Sample Users

| Name | Email | Role |
|------|-------|------|
| Neha Marlady | nmarlady@pdx.edu | Admin |
| Nawas Noradeen | nawas@pdx.edu | Admin |
| Neha Marlady | nehamarlady@gmail.com | Customer |

Passwords were hashed using `bcryptjs` before being stored in the database.

Development passwords were provided through environment variables rather than hardcoded in the seed script.

### Sample Products

| SKU | Product | Price | Initial Stock | Image URL |
|-----|---------|-------|---------------|-----------|
| ELEC001 | Laptop | $899.99 | 10 | /images/laptop.jpg |
| ELEC002 | Wireless Mouse | $25.99 | 50 | /images/mouse.jpg |
| ELEC003 | Keyboard | $45.00 | 20 | /images/keyboard.jpg |
| ELEC004 | Monitor | $199.99 | 15 | /images/monitor.jpg |
| ELEC005 | Headphones | $79.99 | 25 | /images/headphones.jpg |

Product image URLs are stored in the database and reference image files located in `frontend/public/images/`.

### Seed Script Execution

From the `backend/` directory:

```bash
node database/seed.js
```

The following records were successfully created:

| Table | Records |
|-------|---------|
| `users` | 3 |
| `products` | 5 |
| `carts` | 1 |
| `inventory_transactions` | 5 |

A cart was created for the customer account.

The inventory transactions recorded the initial stock quantities for all five products.

Existing product records are not overwritten when the seed script is executed again.

During Product API integration, the existing sample products were updated with their corresponding image URLs without resetting the database or modifying inventory quantities.

### Database Seeding in Production

The same seed script is used for both local development and
production environments.

The seed script resolves the database location using the
configured `DATABASE_DIR` environment variable.

Before running the seed script, configure the following
environment variables:

- `ADMIN_PASSWORD`
- `CUSTOMER_PASSWORD`

To populate the database, run:

```bash
npm run db:seed
```

The seed script:

- Hashes user passwords using bcryptjs.
- Inserts sample users and products.
- Creates shopping carts for customer accounts.
- Records initial inventory transactions for newly inserted products.
- Avoids overwriting existing users and products.
- Preserves existing inventory quantities.

Database seeding is performed separately from production startup
to avoid automatically inserting sample data during every deployment.

Production credentials are managed through Railway environment
variables and are not committed to the GitHub repository.

---

## 5. Database Testing

### Test 1: User and Cart Relationship

**Objective:** Verify that the customer account is associated with a shopping cart.

```sql
SELECT
    users.user_id,
    users.name,
    users.email,
    carts.cart_id
FROM users
JOIN carts
    ON users.user_id = carts.user_id;
```

**Result:**

Customer `user_id = 3` is associated with `cart_id = 1`.

**Status: Passed**

### Test 2: Add Products to Cart

**Objective:** Verify that products can be inserted into and retrieved from a customer's cart.

Inserted one laptop and two wireless mice into the customer's cart.

```sql
INSERT INTO cart_items (cart_id, product_id, quantity)
VALUES
    (1, 1, 1),
    (1, 2, 2);
```

Retrieved the cart contents using:

```sql
SELECT
    cart_items.cart_items_id,
    products.name,
    cart_items.quantity,
    products.price_cents,
    cart_items.quantity * products.price_cents AS subtotal_cents
FROM cart_items
JOIN products
    ON cart_items.product_id = products.product_id
WHERE cart_items.cart_id = 1;
```

**Results:**

| Product | Quantity | Subtotal |
|---------|----------|----------|
| Laptop | 1 | $899.99 |
| Wireless Mouse | 2 | $51.98 |
| **Total** | **3** | **$951.97** |

**Status: Passed**

### Test 3: Inventory Verification

**Objective:** Verify that initial inventory transactions match the stock quantities stored in the products table.

```sql
SELECT
    products.name,
    products.stock_quantity,
    inventory_transactions.quantity_changed,
    inventory_transactions.transaction_type
FROM inventory_transactions
JOIN products
    ON inventory_transactions.product_id = products.product_id;
```

**Results:**

- All five products had matching initial stock records.
- Adding items to the cart did not decrease inventory quantities.

**Status: Passed**

### Test 4: Foreign-Key Constraint

**Objective:** Verify that foreign-key constraints prevent references to nonexistent records.

Enabled and verified foreign-key enforcement:

```sql
PRAGMA foreign_keys = ON;
PRAGMA foreign_keys;
```

The result was `1`, confirming that foreign-key enforcement was enabled for the SQLite connection.

Attempted to insert a cart item referencing a nonexistent product:

```sql
INSERT INTO cart_items (cart_id, product_id, quantity)
VALUES (1, 9999, 1);
```

**Expected and Observed Result:**

```text
FOREIGN KEY constraint failed (19)
```

**Status: Passed**

### Test 5: Unique Constraint

**Objective:** Verify that the same product cannot be inserted multiple times as separate entries in the same cart.

Attempted to insert a duplicate product:

```sql
INSERT INTO cart_items (cart_id, product_id, quantity)
VALUES (1, 1, 1);
```

**Expected and Observed Result:**

```text
UNIQUE constraint failed: cart_items.cart_id, cart_items.product_id (19)
```

This confirmed that duplicate product entries in the same cart are prevented.

**Status: Passed**

### Test 6: Product Creation and Updates

**Objective:** Verify that product changes made through the Product API are saved in SQLite.

- Created a new product through the API.
- Updated product pricing and stock quantities.
- Created and edited products through the Admin Product Management page.
- Refreshed the frontend to verify database persistence.

**Status: Passed**

### Test 7: Inventory Transaction Recording

**Objective:** Verify that product creation and stock adjustments generate inventory transactions.

The following inventory changes were tested:

| Operation | Quantity Changed | Transaction Type |
|-----------|------------------|------------------|
| Initial stock | +5 | addition |
| Stock increase | +3 | adjustment |
| Stock decrease | -6 | adjustment |

Inventory records were verified using SQLite.

**Status: Passed**

### Test 8: Product Activation and Deactivation

**Objective:** Verify that products can be deactivated without permanently deleting database records.

- Deactivated an existing product.
- Verified that the product was excluded from the storefront.
- Verified that the product remained available in the administrator product listing.
- Reactivated the product and verified that it returned to the storefront.

**Status: Passed**

### Test 9: Product Image Storage

**Objective:** Verify that product image URLs are stored and retrieved correctly.

```sql
SELECT sku, name, image_url
FROM products;
```

All five original products were verified to have the correct image URLs and displayed their corresponding images in the frontend.

**Status: Passed**
---

## 6. Inventory Management Rules

The following business rules have been implemented in the backend:

1. Adding products to the cart does not reduce available inventory.
2. Stock availability is validated when products are added to or updated in the shopping cart.
3. Product availability and stock quantities are revalidated during checkout.
4. Product prices and order totals are calculated using database values.
5. Stock quantities are reduced only when checkout succeeds.
6. Inventory changes are recorded in `inventory_transactions`.
7. Order creation, stock deduction, inventory transaction insertion, and cart clearing occur within a single database transaction.
8. Historical purchase prices are stored in `order_items`.
9. Products are deactivated using `is_active` rather than permanently deleted to preserve historical records.

---

## 7. Security Considerations

- Passwords are stored as bcrypt hashes.
- Admin and customer roles are distinguished using the `role` column.
- Administrator and customer functionality is separated through role-based authorization and frontend access controls.Shopping carts are created for customer accounts, while administrator accounts are responsible for product and inventory management.
- Public registration does not allow users to assign themselves the admin role.
- Database files, environment variables, and dependencies should not be committed to Git.
- Production database files are stored on a persistent Railway volume.
- Database paths are configured through environment variables.
- Production passwords and session secrets are managed through Railway.
- Application and session database files are excluded from version control.
- Database initialization does not reset existing application data.
- Sample data insertion is not automatically executed during deployment.
- The unused `sqlite3` npm dependency was removed to resolve a
  production dependency security vulnerability.

### Recommended `.gitignore` Entries

```gitignore
node_modules/
.env
database/*.db
database/*.db-wal
database/*.db-shm
```

---

## Production Database Configuration

### Deployment Platform

Railway is used to host the Node.js and Express backend and
provide persistent storage for the SQLite databases.

SQLite was retained for production deployment because it
satisfies the project's database requirements without requiring
a separate database server.

### Database Path Configuration

A centralized database path configuration file was introduced:

`backend/config/paths.js`

This file resolves the storage locations for both the application
database and the session database.

| Environment | Application Database | Session Database |
|-------------|----------------------|------------------|
| Local Development | `backend/database/store.db` | `backend/database/sessions.db` |
| Production | `/data/store.db` | `/data/sessions.db` |

The database location is controlled through the `DATABASE_DIR`
environment variable.

For Railway production deployment:

```env
DATABASE_DIR=/data
```

### Persistent Storage

A persistent Railway volume is mounted at `/data`.

The volume stores:

- `store.db` – Application data, including users, products,
  carts, orders, and inventory transactions.
- `sessions.db` – Persistent user authentication sessions.

Using a persistent volume allows database files to be retained
independently of the application's deployment filesystem.

### Production Database Initialization

The production startup command is:

```bash
npm run start:production
```

This command executes database initialization before starting
the Express server.

The initialization script creates missing database tables and
indexes without deleting existing records.

Sample data insertion is performed separately using:

```bash
npm run db:seed
```

### Database Connection Configuration

The application uses `better-sqlite3` for database operations.

The following SQLite settings are configured:

| Setting | Value | Purpose |
|---------|-------|---------|
| Foreign Keys | `ON` | Enforces referential integrity |
| Journal Mode | `WAL` | Improves database read/write concurrency |
| Busy Timeout | `5000` ms | Allows waiting for temporary database locks |

The application uses a single backend service instance with
persistent SQLite storage.

### Production Database Architecture

```text
Node.js + Express Backend (Railway)
              |
              v
     Database Path Configuration
          (config/paths.js)
              |
              v
    Persistent Railway Volume
             /data
              |
              +-- store.db
              |
              +-- sessions.db
```

For additional deployment instructions, refer to the
[Production Deployment Guide](DEPLOYMENT_SETUP.md).

## Production Database Testing

### Local Production Configuration Testing

Before deploying the backend to Railway, the production database
configuration was tested locally using a temporary database
directory.

The following checks were performed:

| Test | Result |
|------|--------|
| Custom database directory creation | Passed |
| Automatic database initialization | Passed |
| Creation of all seven application tables | Passed |
| Repeated database initialization | Passed |
| Sample data insertion | Passed |
| Repeated database seeding without duplicate records | Passed |
| Foreign-key integrity verification | Passed |
| Database integrity verification | Passed |
| Backend startup using the production startup command | Passed |
| Backend health endpoint verification | Passed |
| Automated backend unit tests (37 tests) | Passed |

### Railway Database Verification

After deploying the backend, the production environment was
accessed using Railway SSH.

The following checks were performed:

- Verified that `DATABASE_DIR` was configured as `/data`.
- Verified that the application database existed on the
  persistent volume.
- Verified that the session database existed on the
  persistent volume.
- Verified database connectivity using `better-sqlite3`.
- Verified database integrity.
- Verified foreign-key integrity.
- Executed the database seed script in the production environment.
- Verified backend connectivity through the health endpoint.
- Performed basic functional testing using the deployed application.

### Database Integrity Checks

The following SQLite commands were used during database
verification:

```sql
PRAGMA integrity_check;
PRAGMA foreign_key_check;
```

The database integrity check returned `ok`, and the foreign-key
check returned no violations.

### Production Health Endpoints

- Railway Backend:
  https://storefront-inventory-management-production.up.railway.app/api/health

- Vercel Frontend API:
  https://techstore-frontend-mu.vercel.app/api/health

### Testing Scope

Persistent storage configuration and database accessibility
were verified in the production environment.

A separate controlled test of database and session persistence
across application redeployments was not performed.

## Current Progress

The database implementation, backend integration, and production
deployment have been completed.

The following database-related functionality has been implemented
and verified:

- Relational database design and ER diagram
- Database schema creation
- Primary-key and foreign-key relationships
- Database constraints and indexes
- Sample data insertion
- User registration and authentication
- Persistent session storage
- Product and inventory management
- Shopping cart persistence
- Transactional checkout and order processing
- Automatic inventory deduction
- Inventory transaction recording
- Historical order price preservation
- Transaction rollback testing
- Concurrent checkout testing
- Database integrity verification
- Environment-based database path configuration
- Automatic database initialization
- Production database deployment on Railway
- Persistent application and session database storage
- Basic production functional testing

The database supports the deployed storefront and inventory
management application.

For backend API documentation, refer to the
[Backend Setup Guide](BACKEND_SETUP.md).

For production deployment instructions, refer to the
[Production Deployment Guide](DEPLOYMENT_SETUP.md).

---

## 9. Conclusion

The SQLite database has been designed, implemented, populated with sample data, and successfully tested.

The database is integrated with the backend authentication, product management, shopping cart, and order processing APIs.

Database transactions are used to maintain consistency during account creation, cart updates, inventory management, and checkout.

Manual testing verified database relationships, constraints, inventory consistency, historical purchase prices, transaction rollback, and order ownership.

For backend configuration, REST API documentation, manual API testing, and automated unit testing, refer to the [Backend Setup and Testing Guide](BACKEND_SETUP.md).
