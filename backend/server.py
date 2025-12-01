#!/usr/bin/env python3
"""
MeatSys Backend Server - Lightweight Python Flask Server
Runs on localhost:5000 with in-memory storage (no MongoDB required)
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime
import json
from functools import wraps
import hashlib

app = Flask(__name__)
CORS(app)

# In-memory storage (will reset when server restarts)
users = []
products = [
    {'id': 1, 'name': 'Beef Steak', 'icon': '🥩', 'description': 'Premium beef steak cuts', 'price': 24.99, 'stock': 100},
    {'id': 2, 'name': 'Chicken Breast', 'icon': '🍗', 'description': 'Fresh chicken breast', 'price': 12.99, 'stock': 100},
    {'id': 3, 'name': 'Ground Beef', 'icon': '🍔', 'description': 'High-quality ground beef', 'price': 14.99, 'stock': 100},
    {'id': 4, 'name': 'Pork Chops', 'icon': '🍖', 'description': 'Tender pork chops', 'price': 16.99, 'stock': 100},
    {'id': 5, 'name': 'Lamb Ribs', 'icon': '🍖', 'description': 'Succulent lamb ribs', 'price': 28.99, 'stock': 100},
    {'id': 6, 'name': 'Turkey Breast', 'icon': '🍗', 'description': 'Lean turkey breast', 'price': 15.99, 'stock': 100},
]
orders = []
carts = {}

# Initialize demo users
demo_customer = {'id': '1', 'name': 'Demo User', 'email': 'demo@meatsys.com', 'phone': '555-1234', 'role': 'customer', 'password': hashlib.md5('demo123'.encode()).hexdigest()}
demo_admin = {'id': '2', 'name': 'Admin Demo', 'email': 'admin@meatsys.com', 'phone': '555-5678', 'role': 'admin', 'password': hashlib.md5('admin123'.encode()).hexdigest()}
users = [demo_customer, demo_admin]

# Health check
@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({'status': 'Server is running', 'timestamp': datetime.now().isoformat()})

# ========== AUTH ENDPOINTS ==========

@app.route('/api/auth/register', methods=['POST'])
def register():
    try:
        data = request.json
        email = data.get('email')
        
        # Check if user exists
        if any(u['email'] == email for u in users):
            return jsonify({'success': False, 'message': 'Email already registered'}), 400
        
        user = {
            'id': str(len(users) + 1),
            'name': data.get('name'),
            'email': email,
            'phone': data.get('phone'),
            'role': data.get('role', 'customer'),
            'password': hashlib.md5(data.get('password', '').encode()).hexdigest(),
            'createdAt': datetime.now().isoformat()
        }
        
        users.append(user)
        return jsonify({'success': True, 'token': 'token_' + user['id'], 'user': {k: v for k, v in user.items() if k != 'password'}}), 201
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/auth/login', methods=['POST'])
def login():
    try:
        data = request.json
        email = data.get('email')
        password = hashlib.md5(data.get('password', '').encode()).hexdigest()
        
        user = next((u for u in users if u['email'] == email and u['password'] == password), None)
        
        if not user:
            return jsonify({'success': False, 'message': 'Invalid credentials'}), 401
        
        return jsonify({'success': True, 'token': 'token_' + user['id'], 'user': {k: v for k, v in user.items() if k != 'password'}})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/auth/users', methods=['GET'])
def get_users():
    return jsonify({'success': True, 'users': [{k: v for k, v in u.items() if k != 'password'} for u in users]})

@app.route('/api/auth/<user_id>', methods=['GET'])
def get_user(user_id):
    user = next((u for u in users if u['id'] == user_id), None)
    if not user:
        return jsonify({'success': False, 'message': 'User not found'}), 404
    return jsonify({'success': True, 'user': {k: v for k, v in user.items() if k != 'password'}})

@app.route('/api/auth/<user_id>', methods=['PUT'])
def update_user(user_id):
    try:
        user = next((u for u in users if u['id'] == user_id), None)
        if not user:
            return jsonify({'success': False, 'message': 'User not found'}), 404
        
        data = request.json
        if 'name' in data:
            user['name'] = data['name']
        if 'phone' in data:
            user['phone'] = data['phone']
        
        return jsonify({'success': True, 'user': {k: v for k, v in user.items() if k != 'password'}})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/auth/<user_id>', methods=['DELETE'])
def delete_user(user_id):
    try:
        global users
        users = [u for u in users if u['id'] != user_id]
        return jsonify({'success': True, 'message': 'User deleted successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ========== PRODUCTS ENDPOINTS ==========

@app.route('/api/products', methods=['GET'])
def get_products():
    return jsonify({'success': True, 'products': products})

@app.route('/api/products/<product_id>', methods=['GET'])
def get_product(product_id):
    product = next((p for p in products if str(p['id']) == product_id), None)
    if not product:
        return jsonify({'success': False, 'message': 'Product not found'}), 404
    return jsonify({'success': True, 'product': product})

@app.route('/api/products', methods=['POST'])
def create_product():
    try:
        data = request.json
        product = {
            'id': max([p['id'] for p in products]) + 1 if products else 1,
            'name': data.get('name'),
            'icon': data.get('icon'),
            'description': data.get('description'),
            'price': data.get('price'),
            'stock': data.get('stock', 100),
            'createdAt': datetime.now().isoformat()
        }
        products.append(product)
        return jsonify({'success': True, 'product': product}), 201
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/products/<product_id>', methods=['PUT'])
def update_product(product_id):
    try:
        product = next((p for p in products if str(p['id']) == product_id), None)
        if not product:
            return jsonify({'success': False, 'message': 'Product not found'}), 404
        
        data = request.json
        if 'name' in data:
            product['name'] = data['name']
        if 'icon' in data:
            product['icon'] = data['icon']
        if 'description' in data:
            product['description'] = data['description']
        if 'price' in data:
            product['price'] = data['price']
        if 'stock' in data:
            product['stock'] = data['stock']
        
        return jsonify({'success': True, 'product': product})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/products/<product_id>', methods=['DELETE'])
def delete_product(product_id):
    try:
        global products
        products = [p for p in products if str(p['id']) != product_id]
        return jsonify({'success': True, 'message': 'Product deleted successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ========== ORDERS ENDPOINTS ==========

@app.route('/api/orders/admin/all', methods=['GET'])
def get_all_orders():
    return jsonify({'success': True, 'orders': orders})

@app.route('/api/orders/user/<user_id>', methods=['GET'])
def get_user_orders(user_id):
    user_orders = [o for o in orders if o['userId'] == user_id]
    return jsonify({'success': True, 'orders': user_orders})

@app.route('/api/orders', methods=['POST'])
def create_order():
    try:
        data = request.json
        order = {
            'id': 'ORD-' + str(int(datetime.now().timestamp() * 1000)),
            'orderNumber': 'ORD-' + str(int(datetime.now().timestamp() * 1000)),
            'userId': data.get('userId'),
            'items': data.get('items'),
            'subtotal': data.get('subtotal'),
            'tax': data.get('tax'),
            'total': data.get('total'),
            'status': 'pending',
            'createdAt': datetime.now().isoformat()
        }
        orders.append(order)
        
        # Clear cart
        if data.get('userId') in carts:
            carts[data.get('userId')] = {'items': []}
        
        return jsonify({'success': True, 'order': order}), 201
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/<order_id>', methods=['PUT'])
def update_order(order_id):
    try:
        order = next((o for o in orders if o['id'] == order_id or o['orderNumber'] == order_id), None)
        if not order:
            return jsonify({'success': False, 'message': 'Order not found'}), 404
        
        data = request.json
        if 'status' in data:
            order['status'] = data['status']
        
        return jsonify({'success': True, 'order': order})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/orders/<order_id>', methods=['DELETE'])
def delete_order(order_id):
    try:
        global orders
        orders = [o for o in orders if o['id'] != order_id]
        return jsonify({'success': True, 'message': 'Order deleted successfully'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

# ========== CART ENDPOINTS ==========

@app.route('/api/cart/<user_id>', methods=['GET'])
def get_cart(user_id):
    cart = carts.get(user_id, {'userId': user_id, 'items': []})
    return jsonify({'success': True, 'cart': cart})

@app.route('/api/cart/add/<user_id>', methods=['POST'])
def add_to_cart(user_id):
    try:
        data = request.json
        
        if user_id not in carts:
            carts[user_id] = {'userId': user_id, 'items': []}
        
        cart = carts[user_id]
        item_index = next((i for i, item in enumerate(cart['items']) if item['productId'] == data.get('productId')), None)
        
        if item_index is not None:
            cart['items'][item_index]['quantity'] += data.get('quantity', 1)
        else:
            cart['items'].append({
                'productId': data.get('productId'),
                'name': data.get('name'),
                'icon': data.get('icon'),
                'price': data.get('price'),
                'quantity': data.get('quantity', 1)
            })
        
        return jsonify({'success': True, 'cart': cart})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/cart/remove/<user_id>/<product_id>', methods=['POST'])
def remove_from_cart(user_id, product_id):
    try:
        if user_id in carts:
            carts[user_id]['items'] = [item for item in carts[user_id]['items'] if item['productId'] != product_id]
        
        return jsonify({'success': True, 'cart': carts.get(user_id, {'items': []})})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

@app.route('/api/cart/clear/<user_id>', methods=['POST'])
def clear_cart(user_id):
    try:
        if user_id in carts:
            carts[user_id] = {'items': []}
        return jsonify({'success': True, 'message': 'Cart cleared'})
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 500

if __name__ == '__main__':
    print('🥩 MeatSys Backend Server')
    print('=' * 50)
    print('✓ Server running on http://localhost:5000')
    print('✓ Products endpoint: http://localhost:5000/api/products')
    print('✓ Health check: http://localhost:5000/api/health')
    print('=' * 50)
    print('\nDemo Credentials:')
    print('  Customer: demo@meatsys.com / demo123')
    print('  Admin: admin@meatsys.com / admin123')
    print('=' * 50)
    app.run(debug=True, host='localhost', port=5000)
