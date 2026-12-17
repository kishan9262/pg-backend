# PG Management System - Backend

Production-ready Express.js backend API for PG Management System with MySQL database.

## Setup Instructions

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Database

Create a MySQL database and user:

```sql
-- Login to MySQL
mysql -u root -p

-- Create database
CREATE DATABASE pg_management CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Create user (recommended - DO NOT use root)
CREATE USER 'pgadmin'@'localhost' IDENTIFIED BY 'your_secure_password';

-- Grant privileges
GRANT ALL PRIVILEGES ON pg_management.* TO 'pgadmin'@'localhost';
FLUSH PRIVILEGES;

-- Exit MySQL
EXIT;
```

### 3. Configure Environment

Copy `.env.example` to `.env` and update values:

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
PORT=5000
NODE_ENV=development

DB_HOST=localhost
DB_PORT=3306
DB_USER=pgadmin
DB_PASSWORD=your_secure_password
DB_NAME=pg_management

JWT_SECRET=your_super_secret_jwt_key_minimum_32_characters_long
JWT_EXPIRE=7d
JWT_COOKIE_EXPIRE=7

FRONTEND_URL=http://localhost:3000
DB_SSL=false
```

`DB_SSL=false` is for local MySQL. Omit it, or set `DB_SSL=true`, when connecting to TiDB Cloud.

### 4. Run migrations

Migrations create every table from `schema.sql` and `schema_deposits.sql`:

```bash
npm run db:migrate
```

Check status or roll back the last migration:

```bash
npm run db:migrate:status
npm run db:migrate:undo
```

### 5. Create Admin User

Run Sequelize seeders to create the default admin user:

```bash
npm run seed
# or: npx sequelize-cli db:seed:all
```

Default credentials:

- Email: `admin@gmail.com`
- Password: `admin123`

Override with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in `.env` if needed. Change the password in production.

Undo seeds:

```bash
npm run db:seed:undo
```

### 6. Start Server

```bash
# Development mode (with nodemon)
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:5000`

## API Endpoints

### Authentication

-   `POST /api/auth/login` - Login with email/password
-   `POST /api/auth/logout` - Logout (clear JWT cookie)
-   `GET /api/auth/me` - Get current user
-   `POST /api/auth/forgot-password` - Request password reset
-   `POST /api/auth/reset-password` - Reset password with token

### PG Management

-   `GET /api/pg` - Get all PGs
-   `POST /api/pg` - Create new PG
-   `GET /api/pg/:id` - Get PG by ID
-   `PUT /api/pg/:id` - Update PG
-   `DELETE /api/pg/:id` - Delete PG
-   `GET /api/pg/:id/stats` - Get PG statistics
-   `GET /api/pg/dashboard/stats` - Get dashboard statistics

### Room & Bed Management

-   `GET /api/room` - Get all rooms
-   `POST /api/room` - Create new room
-   `GET /api/room/:id` - Get room by ID
-   `PUT /api/room/:id` - Update room
-   `DELETE /api/room/:id` - Delete room
-   `GET /api/bed` - Get all beds
-   `POST /api/bed` - Create new bed
-   `GET /api/bed/:id` - Get bed by ID
-   `PUT /api/bed/:id` - Update bed
-   `DELETE /api/bed/:id` - Delete bed

### Tenant Management

-   `GET /api/tenant` - Get all tenants
-   `POST /api/tenant` - Create new tenant
-   `GET /api/tenant/:id` - Get tenant by ID
-   `PUT /api/tenant/:id` - Update tenant
-   `DELETE /api/tenant/:id` - Delete tenant
-   `GET /api/tenant/stats` - Get tenant statistics

### Expense Management

-   `GET /api/expense` - Get all expenses
-   `POST /api/expense` - Create new expense
-   `GET /api/expense/:id` - Get expense by ID
-   `PUT /api/expense/:id` - Update expense
-   `DELETE /api/expense/:id` - Delete expense
-   `GET /api/expense/stats` - Get expense statistics
-   `GET /api/expense/monthly/:year` - Get monthly breakdown

## Features

-   ✅ JWT authentication with HTTP-only cookies
-   ✅ Password hashing with bcrypt
-   ✅ SQL injection protection
-   ✅ Centralized error handling
-   ✅ CORS configuration
-   ✅ Auto bed status management with triggers
-   ✅ Dynamic revenue calculations
-   ✅ Comprehensive filtering and statistics

## Project Structure

```
backend/
├── config/
│   ├── config.js             # Sequelize CLI config
│   └── db.js                 # Sequelize connection
├── migrations/               # Schema migrations
├── middleware/
│   ├── auth.js               # JWT authentication
│   └── errorHandler.js       # Error handling
├── controllers/
│   ├── authController.js     # Auth logic
│   ├── pgController.js       # PG management
│   ├── roomController.js     # Room & Bed
│   ├── tenantController.js   # Tenants
│   └── expenseController.js  # Expenses
├── models/
│   ├── index.js              # Associations and bed-status hooks
│   ├── User.js
│   ├── PG.js
│   ├── Room.js
│   ├── Bed.js
│   ├── Tenant.js
│   ├── Expense.js
│   ├── Deposit.js
│   ├── Payment.js
│   └── Complaint.js
├── routes/
│   ├── auth.js
│   ├── pg.js
│   ├── roomBed.js
│   ├── tenant.js
│   └── expense.js
├── utils/
│   ├── jwt.js                # JWT utilities
│   └── bcrypt.js             # Password hashing
├── seeders/
│   └── *-default-admin-user.js  # Default admin user seeder
├── .env.example
├── .gitignore
├── package.json
├── schema.sql
└── server.js                 # Entry point
```

## Security Best Practices

-   ✅ Never commit `.env` file
-   ✅ Use strong JWT secret (minimum 32 characters)
-   ✅ Don't use root MySQL user
-   ✅ Keep dependencies updated
-   ✅ Use HTTPS in production
-   ✅ Set `NODE_ENV=production` in production

## Testing

Test the API with curl or Postman:

```bash
# Health check
curl http://localhost:5000/api/health

# Login
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@gmail.com","password":"admin123"}' \
  -c cookies.txt

# Get current user
curl http://localhost:5000/api/auth/me -b cookies.txt
```
