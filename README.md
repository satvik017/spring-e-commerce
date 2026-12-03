# ShopEase — Angular + Spring Boot + MySQL E-Commerce Application

A full-stack E-Commerce platform with an **Admin Panel** (Dashboard, Products, Categories, Orders, and Users management) and a **Customer Storefront**, built with:
- **Backend**: Spring Boot 3 (Java 17+), Spring Data JPA, Jakarta Validation, OpenAPI/Swagger, **3-Layered Architecture** (Controller → Service → Repository)
- **Database**: MySQL (`localhost:3306`, database `ecommerce_db`)
- **Frontend**: Angular 19 Standalone Components, Reactive Forms, Signals, and HttpClient

---

## Project Folder Structure

```text
spring-e-commerce/
├── database/
│   └── init.sql                        # Optional standalone MySQL schema script
├── backend/                            # Spring Boot REST API (3-Layered Design)
│   ├── pom.xml
│   └── src/main/
│       ├── java/com/ecommerce/app/
│       │   ├── EcommerceApplication.java
│       │   ├── config/                 # CorsConfig, DataSeeder
│       │   ├── controller/             # Layer 1: Presentation / REST API Layer
│       │   ├── service/                # Layer 2: Business Logic Layer (+ impl/)
│       │   ├── repository/             # Layer 3: Data Access / Persistence Layer
│       │   ├── entity/                 # JPA Entities (Category, Product, User, Order, OrderItem)
│       │   ├── enums/                  # OrderStatus, UserRole, UserStatus
│       │   ├── dto/                    # Request & Response DTOs + ApiResponse
│       │   └── exception/              # Custom exceptions & GlobalExceptionHandler
│       └── resources/
│           └── application.properties  # MySQL localhost connection & JPA config
└── frontend/                           # Angular 19 Application
    ├── package.json
    ├── angular.json
    ├── proxy.conf.json
    └── src/app/
        ├── core/
        │   ├── models/                 # TypeScript interfaces matching backend DTOs
        │   ├── services/               # Category, Product, Order, User, Dashboard, Cart, Toast
        │   └── interceptors/           # Centralized API error toast interceptor
        ├── shared/components/          # ToastContainer, ConfirmDialog
        └── features/
            ├── storefront/             # Customer catalog, search, cart & checkout
            └── admin/                  # Admin layout, Dashboard, Products, Categories, Orders, Users
```

---

## Prerequisites

- **Java 17+** & **Maven 3.9+**
- **MySQL Server** running on `localhost:3306`
- **Node.js 20+** & **npm**

---

## 1. MySQL Setup

Start your local MySQL server on port `3306`.
- `backend/src/main/resources/application.properties` uses `createDatabaseIfNotExist=true`, so Hibernate will create `ecommerce_db` and its tables automatically on first boot.
- Optionally, you can run `database/init.sql` manually in MySQL Workbench or the MySQL CLI.
- Default credentials in `application.properties` are username `root` with an empty password (matching local WAMP/XAMPP MySQL defaults). Override them with environment variables if needed:
  ```powershell
  $env:DB_USERNAME="root"
  $env:DB_PASSWORD="your_mysql_password"
  ```

---

## 2. Run the Spring Boot Backend

```powershell
cd backend
mvn spring-boot:run
```

- Backend API runs at: `http://localhost:8080`
- Swagger UI docs: `http://localhost:8080/swagger-ui.html`
- On first startup with an empty database, `DataSeeder` automatically populates sample categories, products, users, and orders.

### REST API Endpoints
- **Auth (JWT)**: `POST /api/auth/login`, `POST /api/auth/signup` (Customer mobile-number-only signup), `POST /api/auth/refresh`, `GET /api/auth/me`
- **Dashboard (Admin/Manager)**: `GET /api/dashboard/summary`
- **Categories**: `GET /api/categories`, `GET /api/categories/{id}`, `POST /api/categories`, `PUT /api/categories/{id}`, `PATCH /api/categories/{id}/toggle-status`, `DELETE /api/categories/{id}`
- **Products**: `GET /api/products`, `GET /api/products/{id}`, `POST /api/products`, `PUT /api/products/{id}`, `PATCH /api/products/{id}/toggle-status`, `DELETE /api/products/{id}`
- **Orders**: `GET /api/orders`, `GET /api/orders/my-orders`, `GET /api/orders/{id}`, `POST /api/orders`, `PATCH /api/orders/{id}/status`, `DELETE /api/orders/{id}`
- **Users (Admin/Manager)**: `GET /api/users`, `GET /api/users/{id}`, `POST /api/users`, `PUT /api/users/{id}`, `PATCH /api/users/{id}/status`, `DELETE /api/users/{id}`

---

## 3. Run the Angular Frontend

```powershell
cd frontend
npm.cmd install
npm.cmd start
```

- Login / Customer Mobile Sign Up: `http://localhost:4200/login`
- Storefront: `http://localhost:4200/shop`
- Admin Panel: `http://localhost:4200/admin/dashboard`

### Demo Accounts (Seeded on Empty DB)
- **Admin**: `admin@shopease.com` / `Password@123`
- **Customer**: `+15550142` / `Password@123` (or register any new customer with mobile number only)
