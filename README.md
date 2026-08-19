# E-Commerce REST API

Simple e-commerce backend built with NestJS and Prisma ORM on PostgreSQL. Covers users, products, carts, and orders, including checkout logic. No authentication.

## Stack

- NestJS 11
- Prisma ORM 7 (`@prisma/adapter-pg`)
- PostgreSQL
- class-validator / class-transformer for DTO validation

## Setup

1. Install dependencies
   ```
   npm install
   ```

2. Create a `.env` file in the project root:
   ```
   DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce?schema=public"
   PORT=3000
   ```

3. Generate the Prisma client and run the migration
   ```
   npx prisma generate
   npx prisma migrate dev --name init
   ```

4. Start the server
   ```
   npm run start:dev
   ```

API runs at `http://localhost:3000`.

## Data model

- `User` — has one `Cart`, many `Order`s
- `Cart` — belongs to one user, has many `CartItem`s
- `CartItem` — product + quantity, unique per cart/product pair
- `Product` — name, description, price, stock
- `Order` — belongs to one user, has many `OrderItem`s, total price, status
- `OrderItem` — product, quantity, and price at time of purchase

## Endpoints

### Users
| Method | Endpoint | Description |
|---|---|---|
| POST | /users | Create user |
| GET | /users | List users |
| GET | /users/:id | Get user |
| PATCH | /users/:id | Update user |
| DELETE | /users/:id | Delete user |

### Products
| Method | Endpoint | Description |
|---|---|---|
| POST | /products | Create product |
| GET | /products | List products |
| GET | /products/:id | Get product |
| PATCH | /products/:id | Update product |
| DELETE | /products/:id | Delete product |

### Carts
| Method | Endpoint | Description |
|---|---|---|
| GET | /carts | List carts |
| GET | /carts/:id | Get cart |
| DELETE | /carts/:id | Delete cart |
| POST | /carts/:userId/products | Add product to cart |
| PATCH | /carts/:userId/products/:productId | Update quantity |
| DELETE | /carts/:userId/products/:productId | Remove product from cart |

A cart is created automatically the first time a user adds a product — there's no standalone create endpoint. Adding a product already in the cart increases its quantity instead of duplicating the line.

### Orders
| Method | Endpoint | Description |
|---|---|---|
| GET | /orders | List orders |
| GET | /orders/:id | Get order |
| PATCH | /orders/:id | Update order status |
| DELETE | /orders/:id | Delete order |
| POST | /orders/checkout/:userId | Checkout |

Orders are only created through checkout. Checkout validates the cart isn't empty, checks stock for every item, calculates the total, creates the order with prices locked in at time of purchase, decreases product stock, and clears the cart. All of this runs in a single database transaction.

## Error handling

| Status | Meaning |
|---|---|
| 400 | Invalid input (fails DTO validation) |
| 404 | User, product, cart, or order not found |
| 422 | Empty cart at checkout, or insufficient stock |

## Trying it out

No test suite is included — verify the API manually with Postman, Insomnia, or curl. Suggested order:

1. Create a user
   ```
   POST /users
   {
     "name": "Ahmed Hassan",
     "email": "ahmed@example.com",
     "phone": "+201123456789"
   }
   ```

2. Create a product
   ```
   POST /products
   {
     "name": "Wireless Mouse",
     "description": "Ergonomic 6-button mouse",
     "price": 649.50,
     "stock": 40
   }
   ```

3. Add the product to the user's cart (creates the cart automatically)
   ```
   POST /carts/1/products
   {
     "productId": 1,
     "quantity": 2
   }
   ```

4. Check the cart
   ```
   GET /carts/1
   ```

5. Checkout
   ```
   POST /orders/checkout/1
   ```

6. Confirm stock decreased and the cart is now empty
   ```
   GET /products/1
   GET /carts/1
   ```

Edge cases worth testing:
- Checking out with an empty cart → 422
- Adding a quantity that exceeds available stock → 422
- Looking up a user/product/cart/order that doesn't exist → 404
- Creating a user with an email that's already taken → currently throws a raw Prisma error (500), not a clean 409 — see Limitations below

## Limitations

- No authentication or authorization — any client can act as any user.
- No pagination on list endpoints (`GET /users`, `GET /products`, etc.) — all rows are returned at once.
- Duplicate-email and other database constraint errors aren't caught and converted to clean HTTP responses — they currently surface as generic 500s.
- No automated tests.
- Deleting a user or product that's referenced by an existing order will fail at the database level rather than returning a friendly error message.

## Notes

- Prices are stored as `Decimal` to avoid floating-point rounding issues.
