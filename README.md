# MeatSys - Meat Ordering System with MongoDB

A full-stack meat ordering system with role-based access (Customer & Admin), built with Node.js/Express backend and MongoDB database.

## Prerequisites

- Node.js (v14 or higher)
- MongoDB (local or cloud instance)
- npm or yarn

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
npm install
```

### 2. Configure Environment Variables

Edit `backend/.env`:
```
MONGODB_URI=mongodb://localhost:27017/meatsys
PORT=5000
JWT_SECRET=your-secret-key
```

### 3. MongoDB Setup

**Option A: Local MongoDB**
```bash
# Windows
mongod

# macOS
brew services start mongodb-community

# Linux
sudo systemctl start mongod
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to https://www.mongodb.com/cloud/atlas
2. Create a free account
3. Create a cluster
4. Get connection string
5. Replace MONGODB_URI in .env with your connection string

### 4. Start Backend Server

```bash
npm start
# or for development with auto-reload:
npm run dev
```

Server will run on `http://localhost:5000`

## Frontend Setup

### 1. Open Frontend

The frontend files are in the root directory:
- `index.html` - Main HTML file
- `style.css` - Styling
- `script.js` - Frontend logic
- `api.js` - API client

### 2. Start a Local Server

You need to run a local server to serve the frontend (CORS requirement).

**Using Python:**
```bash
# Python 3
python -m http.server 8000

# Python 2
python -m SimpleHTTPServer 8000
```

**Using Node.js:**
```bash
npx http-server
```

**Using Live Server (VS Code):**
- Install "Live Server" extension
- Right-click `index.html` and select "Open with Live Server"

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/users` - Get all users (Admin)
- `GET /api/auth/:id` - Get user by ID
- `PUT /api/auth/:id` - Update user
- `DELETE /api/auth/:id` - Delete user

### Products
- `GET /api/products` - Get all products
- `GET /api/products/:id` - Get product by ID
- `POST /api/products` - Create product (Admin)
- `PUT /api/products/:id` - Update product (Admin)
- `DELETE /api/products/:id` - Delete product (Admin)

### Orders
- `GET /api/orders/admin/all` - Get all orders (Admin)
- `GET /api/orders/user/:userId` - Get user orders
- `POST /api/orders` - Create order (Checkout)
- `PUT /api/orders/:id` - Update order status (Admin)
- `DELETE /api/orders/:id` - Delete order (Admin)

### Cart
- `GET /api/cart/:userId` - Get user cart
- `POST /api/cart/add/:userId` - Add to cart
- `POST /api/cart/remove/:userId/:productId` - Remove from cart
- `POST /api/cart/clear/:userId` - Clear cart

## Demo Accounts

**Customer Account:**
- Email: demo@meatsys.com
- Password: demo123

**Admin Account:**
- Email: admin@meatsys.com
- Password: admin123

## Features

### Customer Features
- ✅ User Registration & Login
- ✅ Browse Products
- ✅ Add/Remove from Cart
- ✅ Checkout & Place Orders
- ✅ View Order History
- ✅ Edit Profile

### Admin Features
- ✅ Manage Products (Add, Edit, Delete)
- ✅ View All Orders
- ✅ Update Order Status
- ✅ Manage Users
- ✅ View System Statistics

## Project Structure

```
MeatSys/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Product.js
│   │   ├── Order.js
│   │   └── Cart.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── products.js
│   │   ├── orders.js
│   │   └── cart.js
│   ├── server.js
│   ├── package.json
│   └── .env
├── index.html
├── style.css
├── script.js
├── api.js
└── README.md
```

## Database Schema

### Users Collection
```javascript
{
  name: String,
  email: String (unique),
  phone: String,
  password: String (hashed),
  role: String (customer|admin),
  createdAt: Date
}
```

### Products Collection
```javascript
{
  name: String,
  icon: String,
  description: String,
  price: Number,
  stock: Number,
  createdAt: Date
}
```

### Orders Collection
```javascript
{
  orderNumber: String (unique),
  userId: ObjectId (ref: User),
  items: [
    {
      productId: ObjectId,
      name: String,
      icon: String,
      price: Number,
      quantity: Number
    }
  ],
  subtotal: Number,
  tax: Number,
  total: Number,
  status: String (pending|completed|cancelled),
  createdAt: Date
}
```

### Cart Collection
```javascript
{
  userId: ObjectId (ref: User, unique),
  items: [
    {
      productId: ObjectId,
      name: String,
      icon: String,
      price: Number,
      quantity: Number
    }
  ],
  updatedAt: Date
}
```

## Troubleshooting

### MongoDB Connection Error
- Ensure MongoDB is running
- Check MONGODB_URI in .env
- For MongoDB Atlas, ensure IP whitelist includes your machine

### CORS Error
- Ensure frontend is running on different port than backend
- Check CORS is enabled in server.js

### API Endpoints Return 404
- Verify backend server is running on port 5000
- Check API_BASE_URL in api.js matches backend URL

## License

ISC

## Support

For issues or questions, please contact: support@meatsys.com
