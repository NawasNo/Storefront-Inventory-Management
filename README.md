# Storefront & Inventory Management

A full-stack e-commerce application that combines an online storefront with an inventory management system.

## Overview

We created this project to better understand how a full-stack web application is designed, developed, and integrated. Our goal was to build an application that combines the functionality of an online store with the administrative tools needed to manage products, inventory, and customer orders.

The application is designed for two types of users: customers and administrators. Customers can create accounts, browse products, manage their shopping carts, and complete simulated purchases. Administrators can manage products, update inventory, and control product availability.

Throughout this project, we applied concepts covered in CS465P, including frontend development, backend development, RESTful APIs, database management, authentication, and application integration.

## Application Architecture

The application was developed using a three-layer architecture that separates the frontend, backend, and database.

### Frontend

The frontend is built using React, JavaScript, JSX, and CSS. React components are used to create reusable interfaces, manage application state, and handle user interactions.

### Backend

The backend is built using Node.js and Express. It handles HTTP requests, application logic, authentication, authorization, and communication with the database through RESTful API endpoints.

### Database

SQLite is used to store and manage application data, including user accounts, products, shopping carts, orders, and inventory transactions.

## Technology Stack

| Category | Technologies |
|----------|-------------|
| Frontend | React, JavaScript, JSX, CSS |
| Backend | Node.js, Express.js |
| Database | SQLite, SQL |
| API | RESTful API, Fetch API |
| Authentication | Session-based authentication, bcryptjs |
| Development Tools | Vite, ESLint, npm |
| Version Control | Git, GitHub |
| Development Environment | VS Code |
| Testing | Jest, cURL, Manual Testing |
| Frontend Hosting | Vercel |
| Backend Hosting | Railway |

## Features

### User Authentication

- Customer account registration
- User login and logout
- Secure password hashing
- Session-based authentication
- Persistent user sessions
- Customer and administrator roles
- Role-based access control
- Form validation and error handling

### Customer Storefront

- Retrieve product information from the database
- View product images, descriptions, prices, and stock quantities
- View individual product details
- Display active products
- Responsive user interface

### Shopping Cart

- Add products to the shopping cart
- Increase and decrease product quantities
- Remove products from the shopping cart
- Calculate item subtotals and order totals
- Validate quantities against available inventory
- Save shopping cart information to the database
- Maintain shopping cart contents across user sessions

### Checkout

- Review products and quantities before checkout
- Display the final order total
- Validate product availability and inventory before placing an order
- Complete simulated purchases
- Generate order confirmation
- Clear the shopping cart after successful checkout

### Admin Product Management

- View active and inactive products
- Add new products
- Edit existing products
- Update product names, descriptions, prices, categories, and images
- Update product stock quantities
- Activate and deactivate products
- Validate product information
- Prevent duplicate product SKUs
- Store and retrieve product information from the database

Products are deactivated rather than permanently deleted to preserve product records associated with previous orders.

### Inventory Management

- Monitor available stock quantities
- Update inventory levels
- Prevent out-of-stock products from being added to the cart
- Prevent cart quantities from exceeding available inventory
- Display inventory warnings
- Prevent checkout when cart items are invalid
- Automatically deduct inventory after successful purchases
- Record inventory additions, sales, and stock adjustments
- Maintain consistent product and inventory records through database transactions

Inventory is deducted only after an order has been successfully processed, rather than when products are added to the shopping cart.

### Order Management

- Create and store customer orders
- Record purchased products, quantities, and prices
- Associate orders with customer accounts
- Maintain order records in the database
- Display order confirmations
- Allow customers to view their order history
- Allow customers to view individual order details and statuses
- Preserve historical purchase prices
- Restrict customers to viewing their own orders

The application is designed to simulate purchases and does not process real payments.

## Development Status

The application has been developed, integrated, and successfully
deployed to a production environment.

The frontend and backend communicate through RESTful API endpoints,
with SQLite providing persistent storage for application data and
user sessions.

Local database testing, manual REST API testing, automated backend
unit testing, frontend integration testing, and basic production
testing have been completed successfully.

The application supports simulated purchases and does not process
real payments.

## Deployment

The application is deployed using Vercel for the frontend and Railway for the backend.

| Service | Platform | URL |
|---------|----------|-----|
| Frontend | Vercel | [TechStore](https://techstore-frontend-mu.vercel.app) |
| Frontend API Health Check | Vercel | [Health Check](https://techstore-frontend-mu.vercel.app/api/health) |
| Backend | Railway | [Backend Server](https://storefront-inventory-management-production.up.railway.app) |
| API Health Check | Railway | [Health Check](https://storefront-inventory-management-production.up.railway.app/api/health) |

### Frontend Deployment

- Hosted on Vercel
- Connected to the GitHub repository
- Uses Vite to build the production application
- Uses `vercel.json` to route API requests to the deployed backend
- Automatically deploys changes merged into the main branch

### Backend Deployment

- Hosted on Railway
- Connected to the GitHub repository
- Runs Node.js 24 and Express
- Uses SQLite for application data and persistent session storage
- Uses environment variables for production configuration
- Uses a persistent Railway volume mounted at `/data`
- Stores `store.db` and `sessions.db` on the persistent volume
- Automatically initializes the database schema during production startup
- Uses `npm run start:production` as the production start command
- Uses HTTPS and secure session cookies in production
- Automatically deploys changes merged into the main branch

Production environment variables and credentials are managed securely
through the hosting platform and are not included in the GitHub
repository.

### Production Architecture

```text
User Browser
     |
     v
React Frontend (Vercel)
     |
     | HTTPS /api/* requests
     v
Vercel API Rewrites
     |
     v
Node.js + Express Backend (Railway)
     |
     v
better-sqlite3
     |
     v
Persistent Railway Volume (/data)
     |
     +-- store.db
     +-- sessions.db
```

The frontend uses Vercel rewrites to forward API requests to the
Railway backend. This allows the frontend to communicate with the
backend through same-origin API requests and supports session-based
authentication.

Railway was selected for backend deployment because the application
requires persistent writable storage for its SQLite database and
session database.

For detailed deployment configuration, environment variables,
database initialization, and troubleshooting instructions, refer
to the [Production Deployment Guide](docs/DEPLOYMENT_SETUP.md).

## Project Structure

```
Storefront-Inventory-Management/
├── frontend/
│   ├── public/
│   │   ├── images/
│   │   │   ├── headphones.jpg
│   │   │   ├── keyboard.jpg
│   │   │   ├── laptop.jpg
│   │   │   ├── monitor.jpg
│   │   │   └── mouse.jpg
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   └── ProductCard.jsx
│   │   ├── pages/
│   │   │   ├── AdminProducts.jsx
│   │   │   ├── Login.jsx
│   │   │   ├── OrderConfirmation.jsx
│   │   │   ├── Orders.jsx
│   │   │   ├── ProductDetails.jsx
│   │   │   ├── Register.jsx
│   │   │   └── ShoppingCart.jsx
│   │   ├── services/
│   │   │   ├── auth.js
│   │   │   ├── cart.js
│   │   │   ├── orders.js
│   │   │   └── products.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .gitignore
│   ├── eslint.config.js
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
├── backend/
│   ├── config/
│   │   ├── database.js
│   │   ├── paths.js
│   │   └── session.js
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── cartController.js
│   │   ├── orderController.js
│   │   └── productController.js
│   ├── database/
│   │   ├── init.js
│   │   ├── schema.sql
│   │   └── seed.js
│   ├── middleware/
│   │   └── authMiddleware.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── cartRoutes.js
│   │   ├── orderRoutes.js
│   │   └── productRoutes.js
│   ├── tests/
│   │   ├── authController.test.js
│   │   ├── cartController.test.js
│   │   └── orderController.test.js
│   ├── app.js
│   ├── package-lock.json
│   └── package.json
├── docs/
│   ├── BACKEND_SETUP.md
│   ├── DATABASE_SETUP.md
│   ├── FRONTEND_SETUP.md
│   ├── DEPLOYMENT_SETUP.md
│   ├── ER-diagram.pdf
│   └── ER-diagram.png
├── .env.example
├── .gitignore
└── README.md
```

### Directory Overview

| Directory | Description |
|-----------|-------------|
| `frontend/` | React frontend application and deployment configuration |
| `frontend/public/` | Product images and static resources |
| `frontend/src/components/` | Reusable React components |
| `frontend/src/pages/` | Application pages and user interfaces |
| `frontend/src/services/` | Frontend communication with authentication, product, shopping cart, and order APIs |
| `backend/` | Node.js and Express backend application |
| `backend/config/` | Database paths, database connections, and session configuration |
| `backend/controllers/` | Request handling and application logic |
| `backend/database/` | Database initialization, schema, seed data, and local database storage |
| `backend/middleware/` | Authentication, authorization, and request processing |
| `backend/routes/` | RESTful API endpoint definitions |
| `backend/tests/` | Automated backend unit tests using Jest |
| `docs/` | Project documentation, setup guides, and database diagrams |


### Entity-Relationship Diagram

![Database ER Diagram](docs/ER-diagram.png)

## Prerequisites

Before setting up the application, make sure the following are installed:

- Node.js 24 (recommended)
- npm
- Git
- SQLite CLI

Node.js 24 is recommended to maintain consistency with the production
backend environment.

## Getting Started

### Clone the Repository

git clone https://github.com/NawasNo/Storefront-Inventory-Management.git
cd Storefront-Inventory-Management

### Backend Setup

Refer to the [Backend Setup and Testing Guide](docs/BACKEND_SETUP.md) for instructions on configuring environment variables, installing backend dependencies, running the backend, testing REST API endpoints, and executing automated unit tests.

For database initialization, schema design, and sample data, refer to the [Database Setup and Testing Guide](docs/DATABASE_SETUP.md).

### Frontend Setup

Refer to the [Frontend Setup and Testing Guide](docs/FRONTEND_SETUP.md) for instructions on installing frontend dependencies, configuring the frontend, and running the application.

Both the frontend and backend must be running for the application to function correctly.

## Unit Testing

The backend includes an automated unit testing suite implemented using Jest. The tests verify individual controller functions in isolation by mocking database operations, password hashing, and Express request and response objects.

### Tested Functions

| Controller | Function | Test Cases |
|------------|----------|------------|
| Authentication Controller | `register()` | 14 |
| Shopping Cart Controller | `addCartItem()` | 11 |
| Order Controller | `checkout()` | 12 |
| **Total** | **3 functions** | **37** |

The test suite covers:

- Successful user registration and password hashing
- Input validation and email normalization
- Duplicate email handling and role restrictions
- Shopping cart creation and quantity updates
- Product availability and inventory validation
- Order creation and total calculation
- Historical purchase prices
- Inventory deduction and transaction records
- Shopping cart clearance after successful checkout
- Database error handling

### Running Unit Tests

Navigate to the backend directory and install the required dependencies:

```bash
cd backend
npm install
```

Run all unit tests:

```bash
npm test
```

Run tests with detailed output:

```bash
npm test -- --verbose
```

Run tests in watch mode:

```bash
npm run test:watch
```

Generate a code coverage report:

```bash
npm run test:coverage
```

The unit tests do not require a running backend server or an active database connection. Database operations are mocked to prevent changes to existing application data.

### Test Results

All three test suites passed successfully.

| Metric | Result |
|--------|--------|
| Test Suites | 3 passed |
| Total Tests | 37 |
| Passed Tests | 37 |
| Failed Tests | 0 |
| Test Pass Rate | 100% |

### Code Coverage

| Controller | Statements | Branches | Functions | Lines |
|------------|-----------:|---------:|----------:|------:|
| Authentication Controller | 55.38% | 55.31% | 25% | 55.38% |
| Shopping Cart Controller | 34.65% | 46% | 27.27% | 35% |
| Order Controller | 72.05% | 80% | 77.77% | 71.64% |
| **Overall** | **51.28%** | **57.48%** | **42.85%** | **51.29%** |

The coverage report reflects the three controller files included in the unit testing suite. The tests focus on selected controller functions rather than every function in the application.

Unit testing is complemented by manual REST API and SQLite database testing to verify application behavior, database consistency, transaction rollback, and inventory management.

## Additional Libraries

The following libraries are used to support backend functionality:

| Library | Purpose |
|---------|---------|
| [better-sqlite3](https://github.com/WiseLibs/better-sqlite3) | SQLite database operations |
| [bcryptjs](https://github.com/dcodeIO/bcrypt.js) | Password hashing |
| [express-session](https://github.com/expressjs/session) | User session management |
| [better-sqlite3-session-store](https://www.npmjs.com/package/better-sqlite3-session-store) | Persistent session storage |
| [cors](https://github.com/expressjs/cors) | Cross-origin resource sharing |
| [dotenv](https://github.com/motdotla/dotenv) | Environment variable configuration |
| [nodemon](https://nodemon.io/) | Automatic backend server restarts |
| [Jest](https://jestjs.io/) | Automated unit testing, mocking, and code coverage reporting |

## Documentation

Detailed project documentation is available in the `docs/` directory.

| Document | Description |
|----------|-------------|
| [Frontend Setup and Testing](docs/FRONTEND_SETUP.md) | Frontend installation, configuration, and testing |
| [Database Setup and Testing](docs/DATABASE_SETUP.md) | Backend and database configuration, seed data, Product API, inventory management, and testing |
| [Entity-Relationship Diagram (PDF)](docs/ER-diagram.pdf) | Database design and table relationships |
| [Entity-Relationship Diagram (PNG)](docs/ER-diagram.png) | Visual representation of the database design |
| [Backend Setup and Testing](docs/BACKEND_SETUP.md) | Backend configuration, REST API documentation, manual API testing, automated unit testing, and code coverage |
| [Production Deployment Guide](docs/DEPLOYMENT_SETUP.md) | Railway and Vercel deployment, environment configuration, persistent storage, database initialization, production testing, and troubleshooting |

## References and Resources

The following technologies, libraries, tools, and documentation
supported the development of this project.

### Frontend Development

| Resource | Purpose |
|----------|---------|
| [React](https://react.dev/) | Component-based frontend development |
| [Vite](https://vite.dev/) | Frontend development server and production builds |
| [MDN Web Docs](https://developer.mozilla.org/) | JavaScript, HTML, CSS, and Fetch API |
| [ESLint](https://eslint.org/) | JavaScript code quality and linting |

### Backend Development and Database

| Resource | Purpose |
|----------|---------|
| [Node.js](https://nodejs.org/docs/latest/api/) | Backend runtime |
| [Express.js](https://expressjs.com/) | REST API development and middleware |
| [SQLite](https://www.sqlite.org/docs.html) | Relational database design, SQL, and transactions |
| [dbdiagram.io](https://dbdiagram.io/) | Entity-relationship diagram design |

Additional backend libraries and their documentation are listed
in the Additional Libraries section.

### Testing and Version Control

| Resource | Purpose |
|----------|---------|
| [Jest](https://jestjs.io/docs/getting-started) | Automated unit testing and code coverage |
| [cURL](https://curl.se/docs/) | Manual REST API testing |
| [Git](https://git-scm.com/doc) | Version control and branch management |
| [GitHub Docs](https://docs.github.com/) | Pull requests, collaboration, and code reviews |
| [npm Docs](https://docs.npmjs.com/) | Dependency management and security auditing |

### Deployment

| Resource | Purpose |
|----------|---------|
| [Railway Documentation](https://docs.railway.com/) | Backend deployment and configuration |
| [Railway Volumes](https://docs.railway.com/guides/volumes) | Persistent SQLite database storage |
| [Vercel Documentation](https://vercel.com/docs) | Frontend deployment and configuration |

## Team Members

### Nawas Noradeen

**Frontend Development and Product Management API**

- Frontend architecture and development
- Application layout and styling
- Product catalog and Product Details page
- Admin Product Management interface
- Shopping cart and checkout interface
- Order confirmation and order history interfaces
- Frontend login and registration
- Role based frontend navigation
- Product Management API
- Product inventory transaction management
- Frontend integration with authentication, product, shopping cart, and order APIs
- Frontend deployment and configuration using Vercel
- Frontend and production testing
- Frontend documentation

### Neha Marlady

**Backend Development and Database Management**

- Backend architecture and development
- SQLite database design and implementation
- Database schema, initialization, and seed data
- Entity-relationship diagram
- User registration and authentication API
- Password hashing and session management
- Authentication and authorization middleware
- Shopping Cart API
- Order processing API
- Automated backend unit testing using Jest
- Unit test coverage analysis and reporting
- Backend deployment and configuration using Railway
- Production database configuration
- Backend and database testing
- Backend and database documentation

Both team members contributed to project planning, code reviews, application integration, testing, and documentation.
