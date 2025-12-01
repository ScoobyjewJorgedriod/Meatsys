// API Configuration
const API_BASE_URL = 'http://localhost:8000'; // Change to localhost:5000 if using Node backend
const USE_LOCAL_API = true; // Use IndexedDB-based API

class MeatSysAPI {
    constructor() {
        this.token = localStorage.getItem('token') || null;
        this.baseUrl = API_BASE_URL;
    }

    // Set auth token
    setToken(token) {
        this.token = token;
        localStorage.setItem('token', token);
    }

    // Clear auth token
    clearToken() {
        this.token = null;
        localStorage.removeItem('token');
    }

    // Generic fetch method - uses local API if available
    async request(endpoint, method = 'GET', data = null) {
        // If using local IndexedDB-based API
        if (typeof apiServer !== 'undefined' && USE_LOCAL_API) {
            try {
                const result = await apiServer.handleRequest(method, endpoint, data);
                if (!result.success && result.message) {
                    throw new Error(result.message);
                }
                return result;
            } catch (error) {
                console.error('Local API Error:', error);
                throw error;
            }
        }

        // Fallback to HTTP API
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        if (this.token) {
            options.headers['Authorization'] = `Bearer ${this.token}`;
        }

        if (data) {
            options.body = JSON.stringify(data);
        }

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, options);
            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || 'API Error');
            }

            return result;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    }

    // ========== AUTH ENDPOINTS ==========
    async register(name, email, phone, password, role = 'customer') {
        return this.request('/api/auth/register', 'POST', {
            name, email, phone, password, role
        });
    }

    async login(email, password) {
        return this.request('/api/auth/login', 'POST', {
            email, password
        });
    }

    async getUsers() {
        return this.request('/api/auth/users');
    }

    async getUser(id) {
        return this.request(`/api/auth/${id}`);
    }

    async updateUser(id, data) {
        return this.request(`/api/auth/${id}`, 'PUT', data);
    }

    async deleteUser(id) {
        return this.request(`/api/auth/${id}`, 'DELETE');
    }

    // ========== PRODUCT ENDPOINTS ==========
    async getProducts() {
        return this.request('/api/products');
    }

    async getProduct(id) {
        return this.request(`/api/products/${id}`);
    }

    async createProduct(name, image, description, price, stock = 100) {
        return this.request('/api/products', 'POST', {
            name, image, description, price, stock
        });
    }

    async updateProduct(id, data) {
        return this.request(`/api/products/${id}`, 'PUT', data);
    }

    // ========== NOTIFICATIONS / NOTIFY REQUESTS ==========
    async createNotifyRequest(productId, productName, name, email, phone, verified = false) {
        return this.request('/api/notifications/requests', 'POST', { productId, productName, name, email, phone, verified });
    }

    async getNotifyRequests() {
        return this.request('/api/notifications/requests', 'GET');
    }

    async getNotifications(query = {}) {
        const params = new URLSearchParams(query).toString();
        const endpoint = params ? `/api/notifications?${params}` : '/api/notifications';
        return this.request(endpoint, 'GET');
    }

    async markNotificationRead(id) {
        return this.request(`/api/notifications/${id}/read`, 'POST');
    }

    async deleteProduct(id) {
        return this.request(`/api/products/${id}`, 'DELETE');
    }

    // ========== ORDER ENDPOINTS ==========
    async getAllOrders() {
        return this.request('/api/orders/admin/all');
    }

    async getUserOrders(userId) {
        return this.request(`/api/orders/user/${userId}`);
    }

    async createOrder(userId, items, subtotal, tax, total, discount = 0, promoCode = null, shippingAddress = null, paymentMethod = null) {
        return this.request('/api/orders', 'POST', {
            userId,
            items,
            subtotal,
            tax,
            total,
            discount,
            promoCode,
            shippingAddress,
            paymentMethod
        });
    }

    async updateOrder(id, status) {
        return this.request(`/api/orders/${id}`, 'PUT', { status });
    }

    async deleteOrder(id) {
        return this.request(`/api/orders/${id}`, 'DELETE');
    }

    // ========== CART ENDPOINTS ==========
    async getCart(userId) {
        return this.request(`/api/cart/${userId}`);
    }

    async addToCart(userId, productId, name, icon, price, quantity) {
        return this.request(`/api/cart/add/${userId}`, 'POST', {
            productId, name, icon, price, quantity
        });
    }

    async removeFromCart(userId, productId) {
        return this.request(`/api/cart/remove/${userId}/${productId}`, 'POST');
    }

    async clearCart(userId) {
        return this.request(`/api/cart/clear/${userId}`, 'POST');
    }
}

// Create global API instance
const api = new MeatSysAPI();
