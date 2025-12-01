/**
 * MeatSys Backend Simulator - Browser-based Backend
 * Simulates API server using IndexedDB for persistence
 * Can be loaded from a simple HTTP server
 */

class MeatSysBackend {
    constructor() {
        this.dbName = 'MeatSysDB';
        this.stores = ['users', 'products', 'orders', 'carts'];
        this.db = null;
        this.initDB();
    }

    async initDB() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(this.dbName, 1);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                this.initializeData();
                resolve(this.db);
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;
                this.stores.forEach(store => {
                    if (!db.objectStoreNames.contains(store)) {
                        db.createObjectStore(store, { keyPath: 'id' });
                    }
                });
            };
        });
    }

    async initializeData() {
        const tx = this.db.transaction('users', 'readonly');
        const store = tx.objectStore('users');
        const request = store.getAll();

        request.onsuccess = () => {
            if (request.result.length === 0) {
                this.addDemoData();
            }
        };
    }

    async addDemoData() {
        // Add demo users
        const demoCustomer = {
            id: '1',
            name: 'Demo User',
            email: 'demo@meatsys.com',
            phone: '555-1234',
            role: 'customer',
            password: 'demo123',
            createdAt: new Date().toISOString()
        };

        const demoAdmin = {
            id: '2',
            name: 'Admin Demo',
            email: 'admin@meatsys.com',
            phone: '555-5678',
            role: 'admin',
            password: 'admin123',
            createdAt: new Date().toISOString()
        };

        const demoStaff = {
            id: '3',
            name: 'Staff Demo',
            email: 'staff@meatsys.com',
            phone: '555-9999',
            role: 'staff',
            password: 'staff123',
            createdAt: new Date().toISOString()
        };

        // Add demo products
        const demoProducts = [
            { id: 1, name: 'Beef Steak', image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=300&q=80', description: 'Premium beef steak cuts', price: 24.99, stock: 100, createdAt: new Date().toISOString() },
            { id: 2, name: 'Chicken Breast', image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=300&q=80', description: 'Fresh chicken breast', price: 12.99, stock: 100, createdAt: new Date().toISOString() },
            { id: 3, name: 'Ground Beef', image: 'https://images.unsplash.com/photo-1568103521757-37a4d6a8d2d0?w=300&q=80', description: 'High-quality ground beef', price: 14.99, stock: 100, createdAt: new Date().toISOString() },
            { id: 4, name: 'Pork Chops', image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=300&q=80', description: 'Tender pork chops', price: 16.99, stock: 100, createdAt: new Date().toISOString() },
            { id: 5, name: 'Lamb Ribs', image: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?w=300&q=80', description: 'Succulent lamb ribs', price: 28.99, stock: 100, createdAt: new Date().toISOString() },
            { id: 6, name: 'Turkey Breast', image: 'https://images.unsplash.com/photo-1598103442097-8b74394b95c6?w=300&q=80', description: 'Lean turkey breast', price: 15.99, stock: 100, createdAt: new Date().toISOString() },
        ];

        await this.addMultiple('users', [demoCustomer, demoAdmin, demoStaff]);
        await this.addMultiple('products', demoProducts);
    }

    async add(store, obj) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const s = tx.objectStore(store);
            const request = s.add(obj);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async addMultiple(store, objs) {
        return Promise.all(objs.map(obj => this.add(store, obj)));
    }

    async get(store, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readonly');
            const s = tx.objectStore(store);
            const request = s.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAll(store) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readonly');
            const s = tx.objectStore(store);
            const request = s.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async update(store, obj) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const s = tx.objectStore(store);
            const request = s.put(obj);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async delete(store, id) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const s = tx.objectStore(store);
            const request = s.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async clear(store) {
        return new Promise((resolve, reject) => {
            const tx = this.db.transaction(store, 'readwrite');
            const s = tx.objectStore(store);
            const request = s.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }
}

// Create global backend instance
const backend = new MeatSysBackend();

// Simple HTTP Server Mock - Implements API routes
class APIServer {
    constructor(backendDb) {
        this.backend = backendDb;
    }

    async handleRequest(method, endpoint, data = null) {
        try {
            // Auth endpoints
            if (endpoint === '/api/auth/register' && method === 'POST') return this.register(data);
            if (endpoint === '/api/auth/login' && method === 'POST') return this.login(data);
            if (endpoint === '/api/auth/users' && method === 'GET') return this.getUsers();
            if (endpoint.match(/^\/api\/auth\/(\d+)$/) && method === 'GET') return this.getUser(endpoint.split('/').pop());
            if (endpoint.match(/^\/api\/auth\/(\d+)$/) && method === 'PUT') return this.updateUser(endpoint.split('/').pop(), data);
            if (endpoint.match(/^\/api\/auth\/(\d+)$/) && method === 'DELETE') return this.deleteUser(endpoint.split('/').pop());

            // Product endpoints
            if (endpoint === '/api/products' && method === 'GET') return this.getProducts();
            if (endpoint.match(/^\/api\/products\/(\d+)$/) && method === 'GET') return this.getProduct(endpoint.split('/').pop());
            if (endpoint === '/api/products' && method === 'POST') return this.createProduct(data);
            if (endpoint.match(/^\/api\/products\/(\d+)$/) && method === 'PUT') return this.updateProduct(endpoint.split('/').pop(), data);
            if (endpoint.match(/^\/api\/products\/(\d+)$/) && method === 'DELETE') return this.deleteProduct(endpoint.split('/').pop());

            // Order endpoints
            if (endpoint === '/api/orders/admin/all' && method === 'GET') return this.getAllOrders();
            if (endpoint.match(/^\/api\/orders\/user\//) && method === 'GET') return this.getUserOrders(endpoint.split('/').pop());
            if (endpoint === '/api/orders' && method === 'POST') return this.createOrder(data);
            if (endpoint.match(/^\/api\/orders\//) && method === 'PUT') return this.updateOrder(endpoint.split('/').pop(), data);
            if (endpoint.match(/^\/api\/orders\//) && method === 'DELETE') return this.deleteOrder(endpoint.split('/').pop());

            // Cart endpoints
            if (endpoint.match(/^\/api\/cart\/[^/]+$/) && method === 'GET') return this.getCart(endpoint.split('/').pop());
            if (endpoint.match(/^\/api\/cart\/add\//) && method === 'POST') return this.addToCart(endpoint.split('/').pop(), data);
            if (endpoint.match(/^\/api\/cart\/remove\//) && method === 'POST') return this.removeFromCart(endpoint, data);
            if (endpoint.match(/^\/api\/cart\/clear\//) && method === 'POST') return this.clearCart(endpoint.split('/').pop());

            return { success: false, message: 'Endpoint not found' };
        } catch (error) {
            console.error('API Error:', error);
            return { success: false, message: error.message };
        }
    }

    async register(data) {
        const users = await this.backend.getAll('users');
        if (users.some(u => u.email === data.email)) {
            return { success: false, message: 'Email already registered' };
        }
        // Enforce maximum of 2 admin accounts
        if ((data.role || '').toLowerCase() === 'admin') {
            const adminCount = users.filter(u => String(u.role).toLowerCase() === 'admin').length;
            if (adminCount >= 2) {
                return { success: false, message: 'Maximum number of admin accounts reached (2)' };
            }
        }
        const user = {
            id: Date.now().toString(),
            name: data.name,
            email: data.email,
            phone: data.phone,
            role: data.role || 'customer',
            password: data.password,
            createdAt: new Date().toISOString()
        };
        await this.backend.add('users', user);
        return { success: true, token: 'token_' + user.id, user: { ...user, password: undefined } };
    }

    async login(data) {
        const users = await this.backend.getAll('users');
        const user = users.find(u => u.email === data.email && u.password === data.password);
        if (!user) return { success: false, message: 'Invalid credentials' };
        return { success: true, token: 'token_' + user.id, user: { ...user, password: undefined } };
    }

    async getUsers() {
        const users = await this.backend.getAll('users');
        return { success: true, users: users.map(u => ({ ...u, password: undefined })) };
    }

    async getUser(id) {
        const user = await this.backend.get('users', id);
        if (!user) return { success: false, message: 'User not found' };
        return { success: true, user: { ...user, password: undefined } };
    }

    async updateUser(id, data) {
        const user = await this.backend.get('users', id);
        if (!user) return { success: false, message: 'User not found' };
        Object.assign(user, data);
        await this.backend.update('users', user);
        return { success: true, user: { ...user, password: undefined } };
    }

    async deleteUser(id) {
        await this.backend.delete('users', id);
        return { success: true, message: 'User deleted' };
    }

    async getProducts() {
        const products = await this.backend.getAll('products');
        return { success: true, products };
    }

    async getProduct(id) {
        const product = await this.backend.get('products', parseInt(id));
        if (!product) return { success: false, message: 'Product not found' };
        return { success: true, product };
    }

    async createProduct(data) {
        const product = {
            id: Date.now(),
            ...data,
            createdAt: new Date().toISOString()
        };
        await this.backend.add('products', product);
        return { success: true, product };
    }

    async updateProduct(id, data) {
        const product = await this.backend.get('products', parseInt(id));
        if (!product) return { success: false, message: 'Product not found' };
        Object.assign(product, data);
        await this.backend.update('products', product);
        return { success: true, product };
    }

    async deleteProduct(id) {
        await this.backend.delete('products', parseInt(id));
        return { success: true, message: 'Product deleted' };
    }

    async getAllOrders() {
        const orders = await this.backend.getAll('orders');
        return { success: true, orders };
    }

    async getUserOrders(userId) {
        const orders = await this.backend.getAll('orders');
        return { success: true, orders: orders.filter(o => o.userId === userId) };
    }

    async createOrder(data) {
        const order = {
            id: 'ORD-' + Date.now(),
            orderNumber: 'ORD-' + Date.now(),
            ...data,
            createdAt: new Date().toISOString()
        };
        await this.backend.add('orders', order.id);
        await this.backend.update('orders', order);
        return { success: true, order };
    }

    async updateOrder(id, data) {
        const order = await this.backend.get('orders', id);
        if (!order) {
            const orders = await this.backend.getAll('orders');
            const foundOrder = orders.find(o => o.orderNumber === id);
            if (!foundOrder) return { success: false, message: 'Order not found' };
            Object.assign(foundOrder, data);
            await this.backend.update('orders', foundOrder);
            return { success: true, order: foundOrder };
        }
        Object.assign(order, data);
        await this.backend.update('orders', order);
        return { success: true, order };
    }

    async deleteOrder(id) {
        await this.backend.delete('orders', id);
        return { success: true, message: 'Order deleted' };
    }

    async getCart(userId) {
        let cart = await this.backend.get('carts', userId);
        if (!cart) {
            cart = { id: userId, userId, items: [] };
            await this.backend.add('carts', cart);
        }
        return { success: true, cart };
    }

    async addToCart(userId, data) {
        let cart = await this.backend.get('carts', userId) || { id: userId, userId, items: [] };
        const itemIndex = cart.items.findIndex(item => item.productId === data.productId);
        if (itemIndex > -1) {
            cart.items[itemIndex].quantity += data.quantity;
        } else {
            cart.items.push(data);
        }
        await this.backend.update('carts', cart);
        return { success: true, cart };
    }

    async removeFromCart(endpoint, data) {
        const parts = endpoint.split('/');
        const userId = parts[parts.length - 2];
        const productId = parts[parts.length - 1];
        let cart = await this.backend.get('carts', userId) || { items: [] };
        cart.items = cart.items.filter(item => item.productId !== productId);
        await this.backend.update('carts', cart);
        return { success: true, cart };
    }

    async clearCart(userId) {
        const cart = { id: userId, userId, items: [] };
        await this.backend.update('carts', cart);
        return { success: true, message: 'Cart cleared' };
    }
}

// Create global API server instance
const apiServer = new APIServer(backend);
