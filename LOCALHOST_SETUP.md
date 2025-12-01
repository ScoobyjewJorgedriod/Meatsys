# MeatSys - Local Setup Guide

## 🎉 Your Application is Now Running!

Your MeatSys Meat Ordering System is running on **localhost:8000**

### Access the Application

**Open your browser and go to:**
```
http://localhost:8000/index.html
```

Or simply:
```
http://localhost:8000
```

## Demo Credentials

Use these to test the application:

### 👤 Customer Demo Account
- **Email:** demo@meatsys.com
- **Password:** demo123
- **Role:** Customer

### 👨‍💼 Admin Demo Account
- **Email:** admin@meatsys.com
- **Password:** admin123
- **Role:** Admin

## Features Available

### For Customers:
✅ User Registration & Login
✅ Browse Meat Products
✅ Add Products to Cart
✅ View Shopping Cart
✅ Checkout & Place Orders
✅ View Order History
✅ Edit Profile

### For Admins:
✅ Manage Products (Add, Edit, Delete)
✅ View All Orders
✅ Update Order Status
✅ Manage Users
✅ View System Statistics

## Architecture

The application is now running with:
- **Frontend:** HTML5 + CSS3 + JavaScript (served on localhost:8000)
- **API Backend:** IndexedDB-based Local API (in-browser storage)
- **Database:** IndexedDB (browser local storage, persists between sessions)

## How It Works

1. **API Server** (`api-server.js`): Provides RESTful API endpoints using IndexedDB for storage
2. **API Client** (`api.js`): Handles all API communication
3. **Frontend** (`script.js`, `index.html`, `style.css`): User interface and logic

All data is stored in your browser's IndexedDB, so:
- ✓ Data persists between sessions
- ✓ No server setup required
- ✓ Works completely offline after initial load
- ✓ No database configuration needed

## Stopping the Server

To stop the server, press **Ctrl+C** in the PowerShell terminal.

## Troubleshooting

### Can't access localhost:8000?
- Make sure the PowerShell server is still running
- Try refreshing the browser
- Check if port 8000 is available

### Data not persisting?
- Check browser's IndexedDB support (modern browsers have this)
- Try clearing browser cache and restarting

### Getting API errors?
- Make sure `api-server.js` and `api.js` are loaded (check browser console)
- Try refreshing the page

## Next Steps

### To Upgrade to MongoDB:
1. Install Node.js
2. Update backend files in `./backend/` folder
3. Run `npm install` in backend folder
4. Start MongoDB server
5. Run `npm start` in backend folder
6. Update `API_BASE_URL` in `api.js` to point to backend server

## Support

For issues or questions, check:
- Browser Console (F12) for errors
- Application Files in `./backend/` for server setup

---

**Created:** November 27, 2025
**Version:** 1.0.0 (Local IndexedDB Edition)
