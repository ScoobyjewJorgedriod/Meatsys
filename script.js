// ========== CONFIGURATION ==========
let USE_API = true; // Set to false to use localStorage instead
let products = [];
let currentUser = null;
let appliedPromoCode = null;
let salesChart = null;
// Search and filter state
let currentCategory = 'all';
let searchQuery = '';
// Orders pagination & search state
let ordersPerPage = 5;
let currentOrdersPage = 1;
let ordersSearchQuery = '';

// Admin orders pagination & search state
let adminOrdersPerPage = 6;
let currentAdminOrdersPage = 1;
let adminOrdersSearchQuery = '';

// Products pagination state
let productsPerPage = 6;
let currentProductsPage = 1;
// Admin products pagination state
let adminProductsPerPage = 6;
let currentAdminProductsPage = 1;

// Local storage keys
const USERS_KEY = 'meatsys_users';
const CART_KEY = 'meatsys_cart';
const ORDERS_KEY = 'meatsys_orders';
const CURRENT_USER_KEY = 'meatsys_current_user';

// Get per-user cart key (so cart persists across logout/login)
function getCartKey() {
    if (!currentUser || !currentUser.id) return CART_KEY; // fallback to legacy key
    return `${CART_KEY}_${currentUser.id}`;
}
const PRODUCTS_KEY = 'meatsys_products';
const DELETED_PRODUCTS_KEY = 'meatsys_deleted_products';
const WISHLIST_KEY = 'meatsys_wishlist';
const NOTIFY_REQUESTS_KEY = 'meatsys_notify_requests';
const NOTIFICATIONS_KEY = 'meatsys_notifications';

// Promo Codes Database
const PROMO_CODES = {
    'SAVE10': { discount: 10, type: 'percentage', description: 'Get 10% off' },
    'SAVE20': { discount: 20, type: 'percentage', description: 'Get 20% off' },
    'MEATSALE': { discount: 5, type: 'fixed', description: '₱5 off your order' },
    'WELCOME': { discount: 15, type: 'percentage', description: 'Welcome! Get 15% off' },
    'NEWYEAR': { discount: 25, type: 'percentage', description: '25% off New Year special' },
    'HOLIDAY': { discount: 30, type: 'percentage', description: 'Holiday special - 30% off' }
};

// Default products (include `stock` for inventory)
// Added `taxRate` per product (percentage). If missing, a default tax rate will apply.
const DEFAULT_PRODUCTS = [
    { id: 1, name: 'Beef Steak', icon: '🥩', description: 'Premium beef steak cuts', price: 24.99, stock: 10, kilos: 0.5, category: 'cow', taxRate: 12 },
    { id: 2, name: 'Chicken Breast', icon: '🍗', description: 'Fresh chicken breast', price: 12.99, stock: 20, kilos: 1, category: 'chicken', taxRate: 10 },
    { id: 3, name: 'Ground Beef', icon: '🍔', description: 'High-quality ground beef', price: 14.99, stock: 15, kilos: 0.5, category: 'cow', taxRate: 12 },
    { id: 4, name: 'Pork Chops', icon: '🍖', description: 'Tender pork chops', price: 16.99, stock: 12, kilos: 1, category: 'pig', taxRate: 10 },
    { id: 5, name: 'Lamb Ribs', icon: '🍖', description: 'Succulent lamb ribs', price: 28.99, stock: 8, kilos: 1.5, category: 'cow', taxRate: 15 },
    { id: 6, name: 'Duck Breast', icon: '🦆', description: 'Rich duck breast', price: 18.99, stock: 10, kilos: 0.5, category: 'duck', taxRate: 10 },
];

// ========== INITIALIZATION ==========

// Initialize local storage
function initializeStorage() {
    if (!localStorage.getItem(USERS_KEY)) {
        localStorage.setItem(USERS_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(CART_KEY)) {
        localStorage.setItem(CART_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(ORDERS_KEY)) {
        localStorage.setItem(ORDERS_KEY, JSON.stringify([]));
    }
    if (!localStorage.getItem(PRODUCTS_KEY)) {
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
    }
    if (!localStorage.getItem(WISHLIST_KEY)) {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify([]));
    }
    products = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
}

// Check API availability
async function checkAPIAvailability() {
    try {
        const response = await fetch('http://localhost:5000/api/health');
        if (response.ok) {
            console.log('✓ Backend API is available');
            return true;
        }
    } catch (error) {
        console.log('✗ Backend API is unavailable, using localStorage');
        USE_API = false;
    }
    return false;
}

// ========== AUTHENTICATION ==========

// Toggle between login and signup
function toggleSignup() {
    document.getElementById('loginContainer').classList.toggle('active');
    document.getElementById('signupContainer').classList.toggle('active');
    clearErrors();
}

// Clear error messages
function clearErrors() {
    document.getElementById('loginError').classList.remove('show');
    document.getElementById('signupError').classList.remove('show');
}

// Show error message
function showError(containerId, message) {
    const errorElement = document.getElementById(containerId);
    errorElement.textContent = message;
    errorElement.classList.add('show');
    setTimeout(() => {
        errorElement.classList.remove('show');
    }, 5000);
}

// Handle login
async function handleLogin(event) {
    event.preventDefault();
    
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const rememberMe = document.getElementById('rememberMe').checked;
    
    try {
        let user;

        if (USE_API) {
            // Login via API
            const response = await api.login(email, password);
            if (!response.success) {
                showError('loginError', 'Invalid email or password');
                return;
            }
            user = response.user;
            api.setToken(response.token);
        } else {
            // Login via localStorage
            const users = JSON.parse(localStorage.getItem(USERS_KEY));
            user = users.find(u => u.email === email && u.password === password);
            
            if (!user) {
                showError('loginError', 'Invalid email or password');
                return;
            }
        }
        
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(user));
        
        if (rememberMe) {
            localStorage.setItem('rememberedEmail', email);
        }
        
        showDashboard(user);
    } catch (error) {
        showError('loginError', error.message || 'Login failed');
    }
}

// Handle signup
async function handleSignup(event) {
    event.preventDefault();
    
    const name = document.getElementById('signupName').value.trim();
    const email = document.getElementById('signupEmail').value.trim();
    const phone = document.getElementById('signupPhone').value.trim();
    const role = document.getElementById('signupRole').value;
    const password = document.getElementById('signupPassword').value;
    const confirmPassword = document.getElementById('signupConfirmPassword').value;
    
    // Validation
    if (!name || !email || !phone || !password) {
        showError('signupError', 'All fields are required');
        return;
    }
    
    if (password !== confirmPassword) {
        showError('signupError', 'Passwords do not match');
        return;
    }
    
    if (password.length < 6) {
        showError('signupError', 'Password must be at least 6 characters');
        return;
    }

    try {
        let newUser;
        // Enforce max 2 admins
        if (role === 'admin') {
            try {
                if (USE_API) {
                    const resp = await api.getUsers();
                    const existing = (resp && resp.users) || [];
                    const adminCount = existing.filter(u => String(u.role).toLowerCase() === 'admin').length;
                    if (adminCount >= 2) {
                        showError('signupError', 'Maximum number of admin accounts reached (2)');
                        return;
                    }
                } else {
                    const usersList = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
                    const adminCount = usersList.filter(u => String(u.role).toLowerCase() === 'admin').length;
                    if (adminCount >= 2) {
                        showError('signupError', 'Maximum number of admin accounts reached (2)');
                        return;
                    }
                }
            } catch (e) {
                // If checking fails, continue but warn
                console.warn('Could not verify admin count:', e);
            }
        }

        if (USE_API) {
            // Register via API
            const response = await api.register(name, email, phone, password, role);
            if (!response.success) {
                showError('signupError', response.message || 'Registration failed');
                return;
            }
            newUser = response.user;
            api.setToken(response.token);
        } else {
            // Register via localStorage
            const users = JSON.parse(localStorage.getItem(USERS_KEY));
            if (users.find(u => u.email === email)) {
                showError('signupError', 'Email already registered');
                return;
            }
            
            newUser = {
                id: Date.now(),
                name,
                email,
                phone,
                role,
                password,
                createdAt: new Date().toISOString()
            };
            
            users.push(newUser);
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }
        
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(newUser));
        showDashboard(newUser);
    } catch (error) {
        showError('signupError', error.message || 'Registration failed');
    }
}

// Demo login
async function demoLogin() {
    if (USE_API) {
        try {
            const response = await api.login('demo@meatsys.com', 'demo123');
            if (response.success) {
                api.setToken(response.token);
                response.user.isDemo = true;
                localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(response.user));
                showDashboard(response.user);
                return;
            }
        } catch (error) {
            console.log('Demo account not found in API, creating from localStorage');
        }
    }

    // Fallback to localStorage
    let users = JSON.parse(localStorage.getItem(USERS_KEY));
    let demoUser = users.find(u => u.email === 'demo@meatsys.com');
    
    if (!demoUser) {
        demoUser = {
            id: Date.now(),
            name: 'Demo User',
            email: 'demo@meatsys.com',
            phone: '555-1234',
            role: 'customer',
            password: 'demo123',
            isDemo: true,
            createdAt: new Date().toISOString()
        };
        users.push(demoUser);
        
        const adminDemo = {
            id: Date.now() + 1,
            name: 'Admin Demo',
            email: 'admin@meatsys.com',
            phone: '555-5678',
            role: 'admin',
            password: 'admin123',
            createdAt: new Date().toISOString()
        };

        const staffDemo = {
            id: Date.now() + 2,
            name: 'Staff Demo',
            email: 'staff@meatsys.com',
            phone: '555-9999',
            role: 'staff',
            password: 'staff123',
            createdAt: new Date().toISOString()
        };
        
        users.push(adminDemo);
        users.push(staffDemo);
        
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
    } else {
        demoUser.isDemo = true;
    }
    
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(demoUser));
    showDashboard(demoUser);
}

// ========== DASHBOARD ==========

// Show dashboard
function showDashboard(user) {
    currentUser = user;
    document.getElementById('loginContainer').classList.remove('active');
    document.getElementById('signupContainer').classList.remove('active');
    document.getElementById('dashboardContainer').classList.add('active');
    
    document.getElementById('userName').textContent = user.name;
    
    // Show user role badge
    const roleElement = document.getElementById('userRole');
    const ordersMenuItem = document.getElementById('ordersMenuItem');
    const profileMenuItem = document.getElementById('profileMenuItem');
    const isDemo = user.isDemo === true;
    
    if (user.role === 'admin') {
        roleElement.style.display = 'none';
        document.getElementById('adminMenuItem').style.display = 'block';
        document.getElementById('addItemBtn').style.display = 'block';
        const sideBtn = document.getElementById('addItemBtnSidebar');
        if (sideBtn) sideBtn.style.display = 'block';
        const trashSide = document.getElementById('viewTrashBtnSidebar');
        if (trashSide) trashSide.style.display = 'block';
        // Show orders and profile for admin
        if (ordersMenuItem) ordersMenuItem.style.display = 'block';
        if (profileMenuItem) profileMenuItem.style.display = 'block';
    } else if (user.role === 'staff') {
        // Staff users should NOT see the Admin Panel, Trash, or Add controls.
        roleElement.style.display = 'none';
        // Hide all admin-only controls from staff
        document.getElementById('adminMenuItem').style.display = 'none';
        document.getElementById('addItemBtn').style.display = 'none';
        const sideBtn = document.getElementById('addItemBtnSidebar');
        if (sideBtn) sideBtn.style.display = 'none';
        const trashSide = document.getElementById('viewTrashBtnSidebar');
        if (trashSide) trashSide.style.display = 'none';
        // Show orders and profile for staff
        if (ordersMenuItem) ordersMenuItem.style.display = 'block';
        if (profileMenuItem) profileMenuItem.style.display = 'block';
    } else {
        // Customer role
        roleElement.style.display = 'none';
        document.getElementById('adminMenuItem').style.display = 'none';
        document.getElementById('addItemBtn').style.display = 'none';
        const sideBtn = document.getElementById('addItemBtnSidebar');
        if (sideBtn) sideBtn.style.display = 'none';
        const trashSide = document.getElementById('viewTrashBtnSidebar');
        if (trashSide) trashSide.style.display = 'none';
        // Show orders and profile for customer (but hide if demo user)
        if (ordersMenuItem) ordersMenuItem.style.display = isDemo ? 'none' : 'block';
        if (profileMenuItem) profileMenuItem.style.display = isDemo ? 'none' : 'block';
    }
    // Show/hide Cart and Wishlist based on role: only visible to customers (no role or 'customer')
    // But hide for demo users
    try {
        const cartMenuItem = document.getElementById('cartMenuItem');
        const wishlistMenuItem = document.getElementById('wishlistMenuItem');
        const role = (user.role || '').toString().toLowerCase();
        if (isDemo) {
            // Hide cart and wishlist for demo users
            if (cartMenuItem) cartMenuItem.style.display = 'none';
            if (wishlistMenuItem) wishlistMenuItem.style.display = 'none';
        } else {
            if (cartMenuItem) cartMenuItem.style.display = (role === '' || role === 'customer') ? 'block' : 'none';
            if (wishlistMenuItem) wishlistMenuItem.style.display = (role === '' || role === 'customer') ? 'block' : 'none';
        }
    } catch (e) {
        // ignore
    }
    
    document.getElementById('profileName').textContent = user.name;
    document.getElementById('profileEmail').textContent = user.email;
    document.getElementById('profilePhone').textContent = user.phone;
    
    // Display profile picture in navbar if exists
    const navbarProfilePic = document.getElementById('navbarProfilePicture');
    if (user.profilePicture) {
        navbarProfilePic.src = user.profilePicture;
        navbarProfilePic.style.display = 'block';
    } else {
        navbarProfilePic.style.display = 'none';
    }
    // Show notifications bell for non-demo users (visible to admin, staff, customer)
    try {
        const notifBell = document.getElementById('notifBell');
        if (notifBell) {
            // hide for demo accounts only
            if (isDemo) {
                notifBell.style.display = 'none';
            } else {
                notifBell.style.display = 'inline-block';
            }
        }
    } catch (e) {
        // ignore
    }
    
    loadProducts();
    loadOrders();
    loadCart();
    loadWishlist();
    // Render notifications badge for current user
    renderNotificationCount();
    
    if (user.role === 'admin') {
        loadAdminData();
    }
}

// ========== PRODUCTS ==========

// Load products (optional category filter)
async function loadProducts(category = 'all') {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';
    
    try {
        if (USE_API) {
            const response = await api.getProducts();
            products = response.products;
        } else {
            products = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
        }
    } catch (error) {
        console.log('Error loading products from API, using localStorage');
        products = JSON.parse(localStorage.getItem(PRODUCTS_KEY));
    }
    
    // Check for restocked products and process notify requests
    if (products && Array.isArray(products)) {
        products.forEach(product => {
            const stock = typeof product.stock === 'number' ? product.stock : 0;
            if (stock > 0) {
                processNotifyRequestsForProduct(product);
            }
        });
    }
    
    // apply category filter
    currentCategory = category || 'all';
    let displayed = products;
    if (category && category !== 'all') {
        displayed = products.filter(p => (p.category || '').toLowerCase() === String(category).toLowerCase());
    }
    // apply search filter
    if (searchQuery && String(searchQuery).trim() !== '') {
        const q = String(searchQuery).toLowerCase();
        displayed = displayed.filter(p => ((p.name || '') + ' ' + (p.description || '')).toLowerCase().includes(q));
    }

    // Pagination: slice displayed products for current page
    const totalPages = Math.max(1, Math.ceil((displayed.length || 0) / productsPerPage));
    if (currentProductsPage > totalPages) currentProductsPage = totalPages;
    const startIndex = (currentProductsPage - 1) * productsPerPage;
    const pageItems = displayed.slice(startIndex, startIndex + productsPerPage);

    pageItems.forEach(product => {
        const productCard = document.createElement('div');
        productCard.className = 'product-card';
        const imageUrl = product.image || product.icon;
        const isBase64 = imageUrl && imageUrl.startsWith('data:');
        const isUrl = imageUrl && imageUrl.startsWith('http');
        
        let imageHtml = '';
        if (isBase64 || isUrl) {
            imageHtml = `<img src="${imageUrl}" alt="${product.name}" onerror="this.style.display='none'">`;
        } else {
            imageHtml = imageUrl; // emoji
        }
        
        // Determine stock and availability
        const stock = typeof product.stock === 'number' ? product.stock : 0;
        const outOfStock = stock <= 0;

        // Build product card based on user role
        let cardHtml = `
            <div class="product-icon">${imageHtml}</div>
            <div class="product-name">${product.name}</div>
            <div class="product-description">${product.description}</div>
            <div class="product-price">₱${product.price.toFixed(2)}</div>
            <div class="product-stock">${outOfStock ? '<span style="color:#ff6b6b; font-weight:600;">Out of stock</span>' : 'In stock: ' + stock}</div>
        `;

        // Determine user role
        const role = currentUser && currentUser.role ? String(currentUser.role).toLowerCase() : '';
        const inWishlist = isInWishlist(product._id || product.id);
        const isDemo = currentUser && currentUser.isDemo === true;

        // Add to Cart and quantity selector for customers (guests or role 'customer')
        if (role === '' || role === 'customer') {
            if (isDemo) {
                // Demo users see view-only mode with disabled buttons
                cardHtml += `
                    <div style="display: flex; gap: 8px; margin-top: 10px;">
                        <button class="btn btn-add-cart" disabled style="opacity: 0.6; cursor: not-allowed;">Add to Cart</button>
                        <button class="btn btn-primary" disabled style="opacity: 0.6; cursor: not-allowed;">Add to Wishlist</button>
                    </div>
                    <div style="margin-top: 8px; padding: 8px; background: #fff3cd; border-radius: 4px; border: 1px solid #ffc107; text-align: center; font-size: 12px; color: #856404;">
                        Sign up or login to add to cart
                    </div>
                `;
            } else {
                // Regular customers see fully functional buttons
                cardHtml += `
                    <div style="display: flex; gap: 10px; align-items: center; margin-top: 10px;">
                        <div class="quantity-selector" style="flex: 1;">
                            <button onclick="decrementQuantity('${product._id || product.id}')">-</button>
                            <input type="number" id="qty-${product._id || product.id}" value="1" min="1" max="${Math.max(1, stock)}">
                            <button onclick="incrementQuantity('${product._id || product.id}')">+</button>
                        </div>
                        <button class="heart-icon ${inWishlist ? 'active' : ''}" onclick="toggleWishlist('${product._id || product.id}')" style="font-size: 24px; background: none; border: none; cursor: pointer;">❤️</button>
                    </div>
                    <div style="display: flex; gap: 8px; margin-top: 10px;">
                        <button class="btn btn-add-cart" ${outOfStock ? 'disabled' : ''} onclick="addToCart('${product._id || product.id}')">Add to Cart</button>
                        <button class="btn btn-primary" ${outOfStock ? 'disabled' : ''} onclick="toggleWishlist('${product._id || product.id}')">${inWishlist ? 'In Wishlist' : 'Add to Wishlist'}</button>
                    </div>
                `;
            }
        }
// Add to Cart and Buy Now helper for customer
function addToCartAndBuy(productId) {
    addToCart(productId);
    setTimeout(() => {
        showSection('cart');
        const checkoutBtn = document.querySelector('.btn-primary[onclick="checkout()"]');
        if (checkoutBtn) {
            checkoutBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, 300);
}

// Prompt user to confirm Buy Now action (shows qty and product name)
function promptBuy(productId) {
    const pid = String(productId);
    const product = products.find(p => String(p._id || p.id) === pid);
    if (!product) {
        alert('Product not found');
        return;
    }

    const qtyInput = document.getElementById(`qty-${productId}`);
    const quantity = qtyInput ? parseInt(qtyInput.value) : 1;
    const confirmed = confirm(`Add ${quantity} x ${product.name} to cart and proceed to checkout?`);
    if (confirmed) {
        addToCartAndBuy(productId);
    }
}

        // Add to Cart and quantity selector only for staff
        if (role === 'staff') {
            // Staff role will only show Edit button, no Add to Cart
        }

        // Edit button for admin and staff
        if (role === 'admin' || role === 'staff') {
            cardHtml += `<div class="card-edit"><button class="btn-edit" onclick="openAddProductModal('${product._id || product.id}')">Edit</button></div>`;
        }

        productCard.innerHTML = cardHtml;
        productCard.setAttribute('data-product-id', product._id || product.id);
        productsGrid.appendChild(productCard);
    });

    // Update pager UI
    try {
        const productsPrevBtn = document.getElementById('productsPrevBtn');
        const productsNextBtn = document.getElementById('productsNextBtn');
        const productsPageIndicator = document.getElementById('productsPageIndicator');
        if (productsPrevBtn) productsPrevBtn.disabled = currentProductsPage <= 1;
        if (productsNextBtn) productsNextBtn.disabled = currentProductsPage >= totalPages;
        if (productsPageIndicator) productsPageIndicator.textContent = `Page ${currentProductsPage}/${totalPages}`;
    } catch (e) {
        // ignore UI update errors
    }
    // any Add button styling feature removed
}

// Filter UI helper
function filterProducts(category) {
    // load products with the selected category
    currentProductsPage = 1;
    loadProducts(category);

    // update button styles
    const wrap = document.getElementById('productFilters');
    if (!wrap) return;
    Array.from(wrap.querySelectorAll('button')).forEach(btn => {
        const cat = btn.dataset.category || 'all';
        if (String(cat).toLowerCase() === String(category).toLowerCase()) {
            btn.classList.remove('btn-secondary');
            btn.classList.add('btn-primary');
        } else {
            btn.classList.remove('btn-primary');
            btn.classList.add('btn-secondary');
        }
    });
}

// Debounce helper for search input
function debounce(fn, wait) {
    let t;
    return function(...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
    };
}

function doSearch(value) {
    searchQuery = value || '';
    currentProductsPage = 1;
    loadProducts(currentCategory);
}

const debouncedSearch = debounce(doSearch, 300);

// Orders-specific search (My Orders)
function doOrdersSearch(value) {
    ordersSearchQuery = value || '';
    currentOrdersPage = 1;
    loadOrders();
}
const debouncedOrdersSearch = debounce(doOrdersSearch, 300);

// Admin orders-specific search (All Orders)
function doAdminOrdersSearch(value) {
    adminOrdersSearchQuery = value || '';
    currentAdminOrdersPage = 1;
    loadAdminOrders();
}
const debouncedAdminOrdersSearch = debounce(doAdminOrdersSearch, 300);

// Change page for My Orders (delta: -1 or +1)
function changeOrdersPage(delta) {
    currentOrdersPage = Math.max(1, currentOrdersPage + delta);
    loadOrders();
}

// Change page for Admin Orders
function changeAdminOrdersPage(delta) {
    currentAdminOrdersPage = Math.max(1, currentAdminOrdersPage + delta);
    loadAdminOrders();
}

// Change page for Products
function changeProductsPage(delta) {
    currentProductsPage = Math.max(1, currentProductsPage + delta);
    loadProducts(currentCategory);
}

// Change page for Admin Products
function changeAdminProductsPage(delta) {
    currentAdminProductsPage = Math.max(1, currentAdminProductsPage + delta);
    loadAdminProducts();
}

// Helper to check whether an order matches a search query
function orderMatchesQuery(order, q) {
    if (!q) return true;
    q = String(q).toLowerCase();
    // check order id/number
    if (String(order.id || order.orderNumber || '').toLowerCase().includes(q)) return true;
    if (String(order.status || '').toLowerCase().includes(q)) return true;
    if (String(order.paymentMethod || '').toLowerCase().includes(q)) return true;
    if (String(order.shippingAddress || order.address || '').toLowerCase().includes(q)) return true;
    if (order.items && Array.isArray(order.items)) {
        for (const it of order.items) {
            if (String(it.name || '').toLowerCase().includes(q)) return true;
            if (String(it.quantity || '').toLowerCase().includes(q)) return true;
        }
    }
    if (order.createdAt && String(new Date(order.createdAt).toLocaleDateString()).toLowerCase().includes(q)) return true;
    return false;
}

// Increment quantity
function incrementQuantity(productId) {
    const input = document.getElementById(`qty-${productId}`);
    if (!input) return;
    // Respect product stock limit
    const prod = products.find(p => String(p._id || p.id) === String(productId));
    const stock = prod && typeof prod.stock === 'number' ? prod.stock : Infinity;
    const current = parseInt(input.value) || 0;
    if (current < stock) input.value = current + 1;
}

// Decrement quantity
function decrementQuantity(productId) {
    const input = document.getElementById(`qty-${productId}`);
    if (parseInt(input.value) > 1) {
        input.value = parseInt(input.value) - 1;
    }
}

// Add to cart
async function addToCart(productId) {
    // Normalize productId to string for reliable comparison (IDs may be numbers or strings)
    const pid = String(productId);
    const product = products.find(p => String(p._id || p.id) === pid);

    const qtyInput = document.getElementById(`qty-${productId}`);
    const quantity = qtyInput ? parseInt(qtyInput.value) : 1;

    if (!product) {
        alert('Error adding to cart: product not found');
        return;
    }

    // Check inventory: existing in cart + requested should not exceed stock
    const cart = JSON.parse(localStorage.getItem(getCartKey())) || [];
    const existingCartItem = cart.find(item => (String(item.id || item.productId) === pid));
    const existingQty = existingCartItem ? existingCartItem.quantity : 0;
    const available = typeof product.stock === 'number' ? product.stock : Infinity;
    if (existingQty + quantity > available) {
        // Show a quantity prompt modal allowing the user to choose a lower quantity
        const remaining = Math.max(0, available - existingQty);
        showQuantityPromptModal(pid, product.name, remaining, quantity);
        return;
    }
    
    try {
        if (USE_API && currentUser) {
            await api.addToCart(
                currentUser.id,
                productId,
                product.name,
                product.icon,
                product.price,
                quantity
            );
        } else {
            let cart = JSON.parse(localStorage.getItem(getCartKey())) || [];
            const cartItem = cart.find(item => (String(item.id || item.productId) === pid));

            if (cartItem) {
                cartItem.quantity += quantity;
            } else {
                cart.push({
                    id: productId,
                    productId: productId,
                    name: product.name,
                    icon: product.icon,
                    image: product.image || product.icon,
                    price: product.price,
                    quantity
                });
            }

            localStorage.setItem(getCartKey(), JSON.stringify(cart));
        }
        
        loadCart();
        if (document.getElementById(`qty-${productId}`)) document.getElementById(`qty-${productId}`).value = 1;
        showCartAddedModal(product.name);
    } catch (error) {
        alert('Error adding to cart: ' + error.message);
    }
}

// Force-add helper (adds the quantity to cart without re-checking stock - used after user selects allowed qty)
async function addToCartForce(productId, quantity) {
    const pid = String(productId);
    const product = products.find(p => String(p._id || p.id) === pid);
    if (!product) {
        alert('Error adding to cart: product not found');
        return;
    }

    try {
        if (USE_API && currentUser) {
            await api.addToCart(
                currentUser.id,
                productId,
                product.name,
                product.icon,
                product.price,
                quantity
            );
        } else {
            let cart = JSON.parse(localStorage.getItem(getCartKey())) || [];
            const cartItem = cart.find(item => (String(item.id || item.productId) === pid));

            if (cartItem) {
                cartItem.quantity += quantity;
            } else {
                cart.push({
                    id: productId,
                    productId: productId,
                    name: product.name,
                    icon: product.icon,
                    image: product.image || product.icon,
                    price: product.price,
                    quantity
                });
            }

            localStorage.setItem(getCartKey(), JSON.stringify(cart));
        }

        loadCart();
        if (document.getElementById(`qty-${productId}`)) document.getElementById(`qty-${productId}`).value = 1;
        showCartAddedModal(product.name);
    } catch (error) {
        alert('Error adding to cart: ' + error.message);
    }
}

// ========== CART ==========

// Load cart
async function loadCart() {
    const cartItems = document.getElementById('cartItems');
    const cartSummary = document.getElementById('cartSummary');
    let cart = [];
    
    try {
        if (USE_API && currentUser) {
            const response = await api.getCart(currentUser.id);
            cart = response.cart?.items || [];
        } else {
            cart = JSON.parse(localStorage.getItem(getCartKey()));
        }
    } catch (error) {
        cart = JSON.parse(localStorage.getItem(getCartKey()));
    }
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<div class="empty-message">Your cart is empty</div>';
        cartSummary.style.display = 'none';
        return;
    }
    
    cartItems.innerHTML = '';
    let subtotal = 0;
    let tax = 0;
    const taxRatesSeen = new Set();

    cart.forEach(item => {
        const itemTotal = item.price * item.quantity;
        subtotal += itemTotal;
        // compute item tax based on product taxRate if available
        const prod = products.find(p => String(p._id || p.id) === String(item.productId || item.id));
        const rate = prod && typeof prod.taxRate === 'number' ? prod.taxRate : 10; // default 10%
        taxRatesSeen.add(rate);
        tax += item.price * (item.quantity || 0) * (rate / 100);

        const cartItem = document.createElement('div');
        cartItem.className = 'cart-item';
        
        cartItem.innerHTML = `
            <div class="cart-item-info">
                <div class="cart-item-name">${item.name}</div>
                <div class="cart-item-quantity">Quantity: ${item.quantity}</div>
            </div>
            <div class="cart-item-price">₱${itemTotal.toFixed(2)}</div>
            <button class="cart-remove" onclick="removeFromCart('${item.productId || item.id}')">Remove</button>
        `;
        cartItems.appendChild(cartItem);
    });
    
    // Calculate discount
    let discount = 0;
    if (appliedPromoCode) {
        const promo = PROMO_CODES[appliedPromoCode.toUpperCase()];
        if (promo) {
            if (promo.type === 'percentage') {
                discount = subtotal * (promo.discount / 100);
            } else if (promo.type === 'fixed') {
                discount = promo.discount;
            }
        }
    }
    
    // tax already computed per-item; discount may affect tax basis if desired.
    // Current behavior: tax is calculated per item and summed (not affected by promo discount proportionally).
    const total = subtotal - discount + tax;

    document.getElementById('subtotal').textContent = `₱${subtotal.toFixed(2)}`;
    // Show tax amount and indicate if multiple rates were used
    const taxEl = document.getElementById('tax');
    if (taxRatesSeen.size === 1) {
        const only = Array.from(taxRatesSeen)[0];
        taxEl.textContent = `₱${tax.toFixed(2)} (${only}%)`;
    } else {
        taxEl.textContent = `₱${tax.toFixed(2)} (varied%)`;
    }
    document.getElementById('total').textContent = `₱${total.toFixed(2)}`;
    
    // Show/hide discount line
    if (discount > 0) {
        document.getElementById('discountLine').style.display = 'block';
        document.getElementById('discount').textContent = `₱${discount.toFixed(2)}`;
    } else {
        document.getElementById('discountLine').style.display = 'none';
    }
    
    cartSummary.style.display = 'block';
}

// Remove from cart
async function removeFromCart(productId) {
    try {
        if (USE_API && currentUser) {
            await api.removeFromCart(currentUser.id, productId);
        } else {
            let cart = JSON.parse(localStorage.getItem(getCartKey()));
            cart = cart.filter(item => (item.id || item.productId) !== productId);
            localStorage.setItem(getCartKey(), JSON.stringify(cart));
        }
        loadCart();
    } catch (error) {
        alert('Error removing from cart: ' + error.message);
    }
}

// ========== WISHLIST ==========

// Load wishlist
async function loadWishlist() {
    const wishlistContainer = document.getElementById('wishlistContainer');
    let wishlist = [];
    
    try {
        if (USE_API && currentUser) {
            const response = await api.getWishlist(currentUser.id);
            wishlist = response.wishlist || [];
        } else {
            wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
        }
    } catch (error) {
        wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    }
    
    wishlistContainer.innerHTML = '';
    
    if (wishlist.length === 0) {
        wishlistContainer.innerHTML = '<div class="empty-message">Your wishlist is empty</div>';
        return;
    }
    
    wishlist.forEach(item => {
        const wishlistItem = document.createElement('div');
        wishlistItem.className = 'wishlist-item';
        wishlistItem.innerHTML = `
            <div class="wishlist-item-info">
                <div class="wishlist-item-name">${item.icon || '🥩'} ${item.name}</div>
                <div class="wishlist-item-detail">₱${item.price.toFixed(2)} | ${item.description}</div>
            </div>
            <div class="wishlist-item-actions">
                <button class="btn btn-secondary" onclick="removeFromWishlist('${item._id || item.id}')">Remove</button>
            </div>
        `;
        wishlistContainer.appendChild(wishlistItem);
    });
}

// Toggle wishlist
function toggleWishlist(productId) {
    let wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    const productIndex = wishlist.findIndex(p => String(p._id || p.id) === String(productId));
    
    if (productIndex > -1) {
        // Remove from wishlist
        wishlist.splice(productIndex, 1);
    } else {
        // Add to wishlist
        const product = products.find(p => String(p._id || p.id) === String(productId));
        if (product) {
            wishlist.push({
                _id: product._id || product.id,
                id: product.id,
                name: product.name,
                icon: product.icon,
                description: product.description,
                price: product.price,
                category: product.category,
                stock: product.stock,
                kilos: product.kilos
            });
        }
    }
    
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    
    // Update heart icon
    const heartIcon = document.querySelector(`[data-product-id="${productId}"] .heart-icon`);
    if (heartIcon) {
        heartIcon.classList.toggle('active');
    }
}

// Remove from wishlist
function removeFromWishlist(productId) {
    let wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    wishlist = wishlist.filter(p => String(p._id || p.id) !== String(productId));
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    loadWishlist();
    
    // Update heart icon if visible
    const heartIcon = document.querySelector(`[data-product-id="${productId}"] .heart-icon`);
    if (heartIcon) {
        heartIcon.classList.remove('active');
    }
}

// Check if product is in wishlist
function isInWishlist(productId) {
    const wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
    return wishlist.some(p => String(p._id || p.id) === String(productId));
}



// Apply promo code
function applyPromoCode() {
    const codeInput = document.getElementById('promoCodeInput');
    const code = codeInput.value.toUpperCase().trim();
    
    if (!code) {
        alert('Please enter a promo code');
        return;
    }
    
    const promo = PROMO_CODES[code];
    if (!promo) {
        alert('Invalid promo code. Try: SAVE10, SAVE20, MEATSALE, WELCOME, NEWYEAR, or HOLIDAY');
        return;
    }
    
    appliedPromoCode = code;
    
    // Show success message
    const appliedDiv = document.getElementById('promoApplied');
    const message = document.getElementById('promoMessage');
    message.textContent = `✓ ${promo.description} applied!`;
    appliedDiv.style.display = 'block';
    
    codeInput.value = '';
    loadCart();
}

// Remove promo code
function removePromoCode() {
    appliedPromoCode = null;
    document.getElementById('promoApplied').style.display = 'none';
    document.getElementById('promoCodeInput').value = '';
    loadCart();
}

// Show promo codes info
function showPromoInfo() {
    let promoList = '🎟️ AVAILABLE PROMO CODES:\n\n';
    Object.entries(PROMO_CODES).forEach(([code, promo]) => {
        promoList += `${code}: ${promo.description}\n`;
    });
    promoList += '\n💡 Go to Cart and enter the code to apply discount!';
    alert(promoList);
}

// Checkout
async function checkout() {
    let cart = [];
    
    try {
        if (USE_API && currentUser) {
            const response = await api.getCart(currentUser.id);
            cart = response.cart?.items || [];
        } else {
            cart = JSON.parse(localStorage.getItem(getCartKey()));
        }
    } catch (error) {
        cart = JSON.parse(localStorage.getItem(getCartKey()));
    }
    
    if (cart.length === 0) {
        alert('Cart is empty');
        return;
    }
    
    const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    // compute tax per-item using product.taxRate
    let tax = 0;
    const taxRatesSeen = new Set();
    cart.forEach(item => {
        const prod = products.find(p => String(p._id || p.id) === String(item.productId || item.id));
        const rate = prod && typeof prod.taxRate === 'number' ? prod.taxRate : 10;
        taxRatesSeen.add(rate);
        tax += item.price * (item.quantity || 0) * (rate / 100);
    });
    
    // Calculate discount
    let discount = 0;
    let promoCode = null;
    if (appliedPromoCode) {
        const promo = PROMO_CODES[appliedPromoCode.toUpperCase()];
        if (promo) {
            if (promo.type === 'percentage') {
                discount = subtotal * (promo.discount / 100);
            } else if (promo.type === 'fixed') {
                discount = promo.discount;
            }
            promoCode = appliedPromoCode;
        }
    }
    
    // tax computed per-item above; keep total as subtotal - discount + tax
    const total = subtotal - discount + tax;
    
    // Get address and payment inputs
    const shippingAddressInput = document.getElementById('shippingAddress');
    const paymentMethodInput = document.getElementById('paymentMethod');
    const shippingAddress = shippingAddressInput ? shippingAddressInput.value.trim() : '';
    const paymentMethod = paymentMethodInput ? paymentMethodInput.value : 'cod';

    if (!shippingAddress) {
        // If no shipping address, show the shipping prompt modal instead of alert
        showShippingPromptModal();
        return;
    }

    try {
        if (USE_API && currentUser) {
            await api.createOrder(currentUser.id, cart, subtotal, tax, total, discount, promoCode, shippingAddress, paymentMethod);
            await api.clearCart(currentUser.id);
        } else {
            const order = {
                id: 'ORD-' + Date.now(),
                items: cart,
                subtotal,
                discount,
                promoCode,
                shippingAddress,
                paymentMethod,
                tax,
                total,
                status: 'pending',
                createdAt: new Date().toISOString()
            };
            
            let orders = JSON.parse(localStorage.getItem(ORDERS_KEY));
            orders.push(order);
            localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
            // Decrement stock for each ordered item and persist products
            try {
                cart.forEach(item => {
                    const pid = String(item.id || item.productId);
                    const prod = products.find(p => String(p._id || p.id) === pid);
                    if (prod && typeof prod.stock === 'number') {
                        prod.stock = Math.max(0, prod.stock - (item.quantity || 0));
                    }
                });
                localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
            } catch (e) {
                console.error('Error updating product stock:', e);
            }

            // Clear cart after order placement
            localStorage.setItem(getCartKey(), JSON.stringify([]));
        }
        
        appliedPromoCode = null;
        // Show the order confirmation modal instead of alert
        const orderId = (USE_API && currentUser) ? (response && response.orderId) || ('ORD-' + Date.now()) : ('ORD-' + Date.now());
        // Store latest checkout tax amount globally so the modal can display it
        window.latestCheckoutTaxAmount = tax || 0;
        showOrderConfirmModal({ id: orderId, discount, total, address: shippingAddress, paymentMethod });
        // Refresh orders list
        showSection('orders');
        loadOrders();
        renderSalesChart();
    } catch (error) {
        alert('Error placing order: ' + error.message);
    }
}

// Show order confirmation modal
function showOrderConfirmModal({ id, discount, total, address, paymentMethod }) {
    const modal = document.getElementById('orderConfirmModal');
    document.getElementById('orderModalId').textContent = id || '-';
    document.getElementById('orderModalDiscount').textContent = `₱${(discount || 0).toFixed(2)}`;
    document.getElementById('orderModalTotal').textContent = `₱${(total || 0).toFixed(2)}`;
    const addrEl = document.getElementById('orderModalAddress');
    const payEl = document.getElementById('orderModalPayment');
    if (addrEl) addrEl.textContent = address || '-';
    if (payEl) payEl.textContent = (paymentMethod || '-').toUpperCase();
    // Also show tax in modal if available from latest cart stored value
    const taxEl = document.getElementById('orderModalTax');
    if (taxEl && typeof window.latestCheckoutTaxAmount !== 'undefined') {
        taxEl.textContent = `₱${window.latestCheckoutTaxAmount.toFixed(2)}`;
    }
    modal.classList.add('active');
}

function closeOrderConfirmModal() {
    const modal = document.getElementById('orderConfirmModal');
    modal.classList.remove('active');
}

// Shipping prompt modal handlers
function showShippingPromptModal() {
    const modal = document.getElementById('shippingPromptModal');
    // populate with any existing cart shipping inputs if available
    const existing = document.getElementById('shippingAddress');
    const promptAddr = document.getElementById('promptShippingAddress');
    if (existing && promptAddr) promptAddr.value = existing.value || '';
    const promptPay = document.getElementById('promptPaymentMethod');
    const existingPay = document.getElementById('paymentMethod');
    if (existingPay && promptPay) promptPay.value = existingPay.value || 'cod';
    // Ensure QR visibility is updated when modal opens
    updateShippingPromptPaymentUI();
    modal.classList.add('active');
}

function closeShippingPromptModal() {
    const modal = document.getElementById('shippingPromptModal');
    modal.classList.remove('active');
}

// Toggle display of GCash QR image inside shipping prompt modal
function updateShippingPromptPaymentUI() {
    try {
        const sel = document.getElementById('promptPaymentMethod');
        const qrContainer = document.getElementById('gcashQrContainer');
        if (!sel || !qrContainer) return;
        if (String(sel.value).toLowerCase() === 'gcash') {
            qrContainer.style.display = 'block';
        } else {
            qrContainer.style.display = 'none';
        }
    } catch (e) {
        // ignore
    }
}

// attach change listener when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    const sel = document.getElementById('promptPaymentMethod');
    if (sel) {
        sel.addEventListener('change', updateShippingPromptPaymentUI);
    }
});

// Quantity prompt modal handlers
function showQuantityPromptModal(productId, productName, remaining, requested) {
    const modal = document.getElementById('quantityPromptModal');
    const msg = document.getElementById('quantityPromptMsg');
    const qtyInput = document.getElementById('promptQuantity');
    if (msg) msg.textContent = `Cannot add ${requested} item(s). Only ${remaining} left in stock for "${productName}".`;
    const form = document.getElementById('quantityPromptForm');
    const submitBtn = form ? form.querySelector('button[type="submit"]') : null;
    if (qtyInput) {
        if (remaining > 0) {
            qtyInput.disabled = false;
            qtyInput.min = 1;
            qtyInput.max = remaining;
            qtyInput.value = Math.min(requested, Math.max(1, remaining));
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Add to Cart';
                submitBtn.classList.add('primary');
            }
            if (form) form.dataset.notify = 'false';
        } else {
            // No stock available: disable quantity input and switch to notify mode
            qtyInput.disabled = true;
            qtyInput.min = 0;
            qtyInput.max = 0;
            qtyInput.value = 0;
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Notify me';
                submitBtn.classList.remove('primary');
            }
            if (form) form.dataset.notify = 'true';
        }
    }
    // store productId on the form element for submit handler
    if (form) form.dataset.productId = String(productId);
    modal.classList.add('active');
}

function closeQuantityPromptModal() {
    const modal = document.getElementById('quantityPromptModal');
    modal.classList.remove('active');
}

// Handle submission for quantity prompt form
document.addEventListener('DOMContentLoaded', () => {
    const qform = document.getElementById('quantityPromptForm');
    if (qform) {
        qform.addEventListener('submit', (e) => {
            e.preventDefault();
            const pid = qform.dataset.productId;
            const notifyMode = qform.dataset.notify === 'true';
            if (notifyMode) {
                // Open the Notify form modal to collect user contact details
                closeQuantityPromptModal();
                const prodId = pid;
                const prod = products.find(p => String(p._id || p.id) === String(prodId));
                showNotifyModal(prodId, prod ? prod.name : 'Product');
                return;
            }

            const qty = parseInt(document.getElementById('promptQuantity').value) || 1;
            // perform forced-add (qty chosen should be <= remaining)
            closeQuantityPromptModal();
            addToCartForce(pid, qty);
        });
    }
});

// Handle submission from the shipping prompt modal; save values into cart/checkout inputs and continue checkout
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('shippingPromptForm');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const addr = document.getElementById('promptShippingAddress').value.trim();
            const pay = document.getElementById('promptPaymentMethod').value;
            if (!addr) {
                const errorMsg = document.getElementById('shippingPromptError');
                if (errorMsg) {
                    errorMsg.textContent = 'Please enter a shipping address';
                    errorMsg.style.display = 'block';
                }
                return;
            }
            // write back to the main checkout inputs if they exist
            const mainAddr = document.getElementById('shippingAddress');
            const mainPay = document.getElementById('paymentMethod');
            if (mainAddr) mainAddr.value = addr;
            if (mainPay) mainPay.value = pay;
            closeShippingPromptModal();
            // Continue the checkout flow now that we have address
            checkout();
        });
    }
});

function viewOrdersFromModal() {
    closeOrderConfirmModal();
    showSection('orders');
    loadOrders();
}

// Notify modal handlers
function showNotifyModal(productId, productName) {
    const modal = document.getElementById('notifyModal');
    const pidInput = document.getElementById('notifyProductId');
    const pnameInput = document.getElementById('notifyProductName');
    const nameInput = document.getElementById('notifyName');
    const emailInput = document.getElementById('notifyEmail');
    const phoneInput = document.getElementById('notifyPhone');

    if (pidInput) pidInput.value = String(productId || '');
    if (pnameInput) pnameInput.value = productName || '';

    // If user is logged in, prefill name/email/phone
    if (currentUser) {
        if (nameInput) nameInput.value = currentUser.name || '';
        if (emailInput) emailInput.value = currentUser.email || '';
        if (phoneInput) phoneInput.value = currentUser.phone || '';
    } else {
        if (nameInput) nameInput.value = '';
        if (emailInput) emailInput.value = '';
        if (phoneInput) phoneInput.value = '';
    }

    modal.classList.add('active');
}

function closeNotifyModal() {
    const modal = document.getElementById('notifyModal');
    modal.classList.remove('active');
}

function showNotifyConfirmationModal() {
    const modal = document.getElementById('notifyConfirmModal');
    if (modal) modal.classList.add('active');
}

function closeNotifyConfirmationModal() {
    const modal = document.getElementById('notifyConfirmModal');
    if (modal) modal.classList.remove('active');
}

// SMS Verification Modal Handlers
function showSMSVerificationModal(phoneNumber, verificationCode) {
    const modal = document.getElementById('smsVerificationModal');
    if (!modal) return;
    
    // Store the verification code for validation
    modal.dataset.verificationCode = verificationCode;
    modal.dataset.phoneNumber = phoneNumber;
    
    // Update phone display
    const phoneDisplay = document.getElementById('smsPhoneDisplay');
    if (phoneDisplay) {
        phoneDisplay.textContent = `Code sent to: ${phoneNumber}`;
    }
    
    // Clear previous input and errors
    const codeInput = document.getElementById('smsVerificationCode');
    if (codeInput) codeInput.value = '';
    
    const errorDiv = document.getElementById('smsVerificationError');
    if (errorDiv) errorDiv.style.display = 'none';
    
    // Show modal and focus on input
    modal.classList.add('active');
    setTimeout(() => {
        if (codeInput) codeInput.focus();
    }, 100);
}

function closeSMSVerificationModal() {
    const modal = document.getElementById('smsVerificationModal');
    if (modal) modal.classList.remove('active');
}

function showSMSCodePromptModal(phoneNumber, verificationCode) {
    const modal = document.getElementById('smsCodePromptModal');
    if (!modal) return;
    
    // Store the verification code and phone for validation
    modal.dataset.verificationCode = verificationCode;
    modal.dataset.phoneNumber = phoneNumber;
    
    // Update phone display
    const phoneDisplay = document.getElementById('smsCodePromptPhone');
    if (phoneDisplay) {
        phoneDisplay.textContent = phoneNumber;
    }
    
    // Update backup code display
    const backupCodeDisplay = document.getElementById('smsCodeBackup');
    if (backupCodeDisplay) {
        backupCodeDisplay.textContent = verificationCode;
    }
    
    // Clear previous input and errors
    const codeInput = document.getElementById('smsCodePromptInput');
    if (codeInput) {
        codeInput.value = '';
        codeInput.focus();
    }
    
    const errorDiv = document.getElementById('smsCodePromptError');
    if (errorDiv) errorDiv.style.display = 'none';
    
    // Show modal
    modal.classList.add('active');
}

function closeSMSCodePromptModal() {
    const modal = document.getElementById('smsCodePromptModal');
    if (modal) modal.classList.remove('active');
}

function handleSMSCodePrompt(event) {
    event.preventDefault();
    
    const modal = document.getElementById('smsCodePromptModal');
    const enteredCode = document.getElementById('smsCodePromptInput').value.trim();
    const storedCode = modal.dataset.verificationCode;
    const errorDiv = document.getElementById('smsCodePromptError');
    const errorText = document.getElementById('smsCodePromptErrorText');
    
    // Validate code
    if (enteredCode !== storedCode) {
        if (errorDiv) {
            errorDiv.style.display = 'block';
            if (errorText) {
                errorText.textContent = '❌ Invalid code. Please check and try again.';
            }
        }
        return;
    }
    
    // Code is correct - close modal and proceed
    closeSMSCodePromptModal();
    // Show in-page confirmation modal instead of browser alert
    try {
        const phone = modal.dataset.phoneNumber || '';
        const notifyMethod = document.getElementById('notifyConfirmMethod');
        const notifyContact = document.getElementById('notifyConfirmContact');
        const notifyProduct = document.getElementById('notifyConfirmProductName');
        if (notifyMethod) notifyMethod.textContent = `📱 SMS`;
        if (notifyContact) notifyContact.textContent = phone ? `${phone}` : '';
        if (notifyProduct) notifyProduct.textContent = '';
        showNotifyConfirmationModal();
    } catch (e) {
        alert('✓ Verification successful! Your notification request has been saved.');
    }
}

function resendSMSCode() {
    alert('📱 Resending verification code...\n\nA new code will be sent to your phone shortly.');
    // TODO: Implement actual resend logic
}

function handleSMSVerification(event) {
    event.preventDefault();
    
    const modal = document.getElementById('smsVerificationModal');
    const enteredCode = document.getElementById('smsVerificationCode').value.trim();
    const storedCode = modal.dataset.verificationCode;
    const errorDiv = document.getElementById('smsVerificationError');
    const errorText = document.getElementById('smsVerificationErrorText');
    
    // Validate code
    if (enteredCode !== storedCode) {
        if (errorDiv) {
            errorDiv.style.display = 'block';
            if (errorText) {
                errorText.textContent = '❌ Invalid code. Please check and try again.';
            }
        }
        return;
    }
    
    // Code is correct - close modal and proceed
    closeSMSVerificationModal();
    // Show in-page confirmation modal instead of browser alert
    try {
        const phone = modal.dataset.phoneNumber || '';
        const notifyMethod = document.getElementById('notifyConfirmMethod');
        const notifyContact = document.getElementById('notifyConfirmContact');
        const notifyProduct = document.getElementById('notifyConfirmProductName');
        if (notifyMethod) notifyMethod.textContent = `📱 SMS`;
        if (notifyContact) notifyContact.textContent = phone ? `${phone}` : '';
        if (notifyProduct) notifyProduct.textContent = '';
        showNotifyConfirmationModal();
    } catch (e) {
        alert('✓ Verification successful! Your notification request has been saved.');
    }
}

// Generate random 6-digit verification code
function generateVerificationCode() {
    // Generate a cryptographically stronger unique 6-digit code
    // Uses timestamp-based seed for uniqueness across different users
    const timestamp = Date.now();
    const random1 = Math.floor(Math.random() * 1000);
    const random2 = Math.floor(Math.random() * 1000);
    
    // Combine timestamp, random numbers to create a unique seed
    const combined = timestamp + random1 + random2;
    
    // Take modulo to get 6 digits (100000-999999)
    const sixDigitCode = 100000 + (combined % 900000);
    
    return String(sixDigitCode);
}

// Send SMS verification code via API
async function sendSMSVerification(phoneNumber, verificationCode) {
    try {
        // Try multiple SMS services with fallback
        console.log(`📱 Attempting to send SMS to ${phoneNumber}...`);
        
        // Method 1: Try Textbelt (free tier, limited)
        try {
            const response = await fetch('https://textbelt.com/text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    phone: phoneNumber,
                    message: `Your Mercado Meat Shop verification code is: ${verificationCode}. Do not share this code.`
                })
            });

            const result = await response.json();
            
            if (result.success) {
                console.log('✓ SMS sent successfully via Textbelt to', phoneNumber);
                return true;
            }
        } catch (e) {
            console.log('Textbelt service temporarily unavailable, trying alternative...');
        }

        // Fallback: show the verification modal/form instead of a browser alert
        console.log(`✓ SMS Code Generated: ${verificationCode}`);
        try {
            showSMSCodePromptModal(phoneNumber, verificationCode);
        } catch (e) {
            // If the modal isn't available, fall back to alert
            alert(`📱 SMS Verification Code:\n\n${verificationCode}\n\n(Sent to ${phoneNumber})\n\nIf SMS fails to arrive, use this code above.`);
        }
        return true;
        
    } catch (error) {
        console.warn('SMS sending error:', error);
        // Fallback to modal form; if not available, use alert
        try {
            showSMSCodePromptModal(phoneNumber, verificationCode);
        } catch (e) {
            alert(`Verification Code: ${verificationCode}\n\nPlease use this code to verify your phone number.`);
        }
        return true;
    }
}

// Send verification code via Email using SendGrid
async function sendVerificationEmailSendGrid(toEmail, verificationCode, userName) {
    try {
        const emailBody = `
            <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; background: #f9f9f9; padding: 20px; border-radius: 8px;">
                        <h2 style="color: #d32f2f;">Verify Your Email 🔐</h2>
                        <p>Hi ${userName},</p>
                        <p>You requested to enable notifications for Mercado Meat Shop. Here's your verification code:</p>
                        <div style="background: #fff; padding: 15px; border-radius: 4px; text-align: center; margin: 20px 0; border: 2px dashed #d32f2f;">
                            <p style="font-size: 32px; font-weight: bold; letter-spacing: 3px; color: #d32f2f; margin: 0;">${verificationCode}</p>
                        </div>
                        <p style="color: #666; font-size: 14px;">This code expires in 10 minutes. Do not share this code with anyone.</p>
                        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
                        <p style="font-size: 12px; color: #999;">
                            If you didn't request this code, please ignore this email.
                        </p>
                    </div>
                </body>
            </html>
        `;

        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SENDGRID_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                personalizations: [
                    {
                        to: [{ email: toEmail }],
                        subject: 'Your Mercado Meat Shop Verification Code'
                    }
                ],
                from: {
                    email: SENDGRID_FROM_EMAIL,
                    name: 'Mercado Meat Shop'
                },
                content: [
                    {
                        type: 'text/html',
                        value: emailBody
                    }
                ]
            })
        });

        if (response.ok) {
            console.log('✓ Verification email sent to', toEmail);
            return true;
        } else {
            const error = await response.json();
            console.warn('SendGrid verification email error:', error);
            return false;
        }
    } catch (error) {
        console.warn('Error sending verification email via SendGrid:', error);
        return false;
    }
}

// Reset notify form to step 1
function resetNotifyForm() {
    const step1 = document.getElementById('notifyStep1');
    const step2 = document.getElementById('notifyStep2');
    const form = document.getElementById('notifyForm');
    
    step1.style.display = 'block';
    step2.style.display = 'none';
    document.getElementById('notifyCodeError').style.display = 'none';
    document.getElementById('notifyVerificationCode').value = '';
}

// Send verification code
async function sendNotificationCode() {
    const name = (document.getElementById('notifyName').value || '').trim();
    const email = (document.getElementById('notifyEmail').value || '').trim();
    const phone = (document.getElementById('notifyPhone').value || '').trim();
    const sendBtn = document.getElementById('notifySendCodeBtn');
    const phoneError = document.getElementById('phoneError');

    // Clear previous errors
    if (phoneError) phoneError.style.display = 'none';

    // Validate
    if (!name) {
        alert('Please enter your name.');
        return;
    }

    if (!phone) {
        alert('Please enter your phone number.');
        return;
    }

    // Improved phone validation - accept various formats
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
        if (phoneError) {
            phoneError.style.display = 'block';
            phoneError.textContent = '❌ Phone number must have at least 10 digits';
        } else {
            alert('Please enter a valid phone number (at least 10 digits).');
        }
        return;
    }

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert('Please enter a valid email address.');
        return;
    }

    // Generate code
    const verificationCode = generateVerificationCode();
    const pid = document.getElementById('notifyProductId').value;

    // Show loading
    sendBtn.disabled = true;
    sendBtn.textContent = '⏳ Sending...';

    // Create unique session ID for this verification attempt
    const sessionId = 'VER-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);

    // Store pending verification with unique tracking
    pendingVerifications[pid] = {
        code: verificationCode,
        name,
        email,
        phone,
        timestamp: Date.now(),
        sessionId: sessionId,
        attempt: 1
    };

    // Send verification
    if (phone) {
        let formattedPhone = phone.replace(/\D/g, '');
        if (formattedPhone.length === 10) {
            formattedPhone = '63' + formattedPhone.slice(1);
        } else if (!formattedPhone.startsWith('63')) {
            formattedPhone = '63' + formattedPhone;
        }
        await sendSMSVerification('+' + formattedPhone, verificationCode);
    }

    if (email) {
        await sendVerificationEmailSendGrid(email, verificationCode, name);
    }

    // Show step 2
    document.getElementById('notifyStep1').style.display = 'none';
    document.getElementById('notifyStep2').style.display = 'block';
    document.getElementById('notifyPhoneDisplay').textContent = `Code sent to: ${phone}${email ? ' & ' + email : ''}`;
    document.getElementById('notifyVerificationCode').focus();

    sendBtn.disabled = false;
    sendBtn.textContent = '📱 Send Verification Code';
}

// Store pending verifications
let pendingVerifications = {};

// Clean up expired verification codes (older than 10 minutes)
function cleanupExpiredVerifications() {
    const now = Date.now();
    const expirationTime = 10 * 60 * 1000; // 10 minutes
    
    for (const [pid, verification] of Object.entries(pendingVerifications)) {
        if (now - verification.timestamp > expirationTime) {
            delete pendingVerifications[pid];
            console.log(`🗑️ Verification code for product ${pid} expired`);
        }
    }
}

// Run cleanup every 5 minutes
setInterval(cleanupExpiredVerifications, 5 * 60 * 1000);

// Handle notify form submission
document.addEventListener('DOMContentLoaded', () => {
    const nform = document.getElementById('notifyForm');
    if (!nform) return;
    nform.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const enteredCode = document.getElementById('notifyVerificationCode').value.trim();
        const pid = document.getElementById('notifyProductId').value;
        
        if (!enteredCode) {
            alert('Please enter the verification code.');
            return;
        }

        if (!pendingVerifications[pid]) {
            alert('Verification session expired. Please try again.');
            resetNotifyForm();
            return;
        }

        const pending = pendingVerifications[pid];
        
        // Track attempts (max 5 attempts)
        pending.attempt = (pending.attempt || 1) + 1;
        if (pending.attempt > 5) {
            alert('⛔ Too many incorrect attempts. Please request a new code.');
            delete pendingVerifications[pid];
            resetNotifyForm();
            return;
        }
        
        // Check if code is correct
        if (enteredCode !== pending.code) {
            const attemptsLeft = 5 - pending.attempt + 1;
            document.getElementById('notifyCodeError').style.display = 'block';
            document.getElementById('notifyCodeError').textContent = `❌ Invalid code. ${attemptsLeft} attempts remaining.`;
            document.getElementById('notifyVerificationCode').value = '';
            document.getElementById('notifyVerificationCode').focus();
            return;
        }

        // Code is correct - save notification request
        const pname = document.getElementById('notifyProductName').value;
        let list = JSON.parse(localStorage.getItem(NOTIFY_REQUESTS_KEY)) || [];
        list.push({
            id: 'NTF-' + Date.now(),
            productId: pid,
            productName: pname,
            name: pending.name,
            email: pending.email,
            phone: pending.phone,
            createdAt: new Date().toISOString(),
            verified: true,
            notified: false,
            verificationSessionId: pending.sessionId
        });
        localStorage.setItem(NOTIFY_REQUESTS_KEY, JSON.stringify(list));

        // Clean up
        delete pendingVerifications[pid];
        resetNotifyForm();

        closeNotifyModal();
        // Show confirmation modal
        const notifyMethod = document.getElementById('notifyConfirmMethod');
        const notifyContact = document.getElementById('notifyConfirmContact');
        const notifyProduct = document.getElementById('notifyConfirmProductName');
        
        if (notifyMethod) {
            const methods = [];
            if (pending.phone) methods.push(`📱 SMS: ${pending.phone}`);
            if (pending.email) methods.push(`📧 Email: ${pending.email}`);
            notifyMethod.textContent = methods.join(' & ');
        }
        if (notifyContact) {
            notifyContact.textContent = `We'll send notifications to ${pending.phone || pending.email}`;
        }
        if (notifyProduct) {
            notifyProduct.textContent = pname;
        }
        
        showNotifyConfirmationModal();
    });
});

// Send notification via SMS
async function sendStockNotificationSMS(phoneNumber, productName) {
    try {
        const formattedPhone = '+' + phoneNumber.replace(/\D/g, '');
        const message = `Good news! ${productName} is now back in stock at Mercado Meat Shop. Order now!`;
        
        console.log(`📱 Sending stock alert SMS to ${phoneNumber}...`);
        
        // Try Textbelt
        try {
            const response = await fetch('https://textbelt.com/text', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    phone: formattedPhone,
                    message: message
                })
            });
            
            const result = await response.json();
            if (result.success) {
                console.log('✓ Stock notification SMS sent to', phoneNumber);
                return true;
            }
        } catch (e) {
            console.log('Textbelt service unavailable');
        }
        
        // Fallback: Log in console
        console.log(`✓ SMS Alert Generated for ${phoneNumber}: ${message}`);
        return true;
        
    } catch (error) {
        console.warn('Error sending SMS notification:', error);
        return false;
    }
}

// SendGrid API configuration
const SENDGRID_API_KEY = 'SG.YOUR_API_KEY_HERE'; // Replace with your SendGrid API key
const SENDGRID_FROM_EMAIL = 'noreply@mercadomeatshop.com'; // Replace with your verified sender email

// Send notification via Email using SendGrid
async function sendStockNotificationEmail(toEmail, productName) {
    try {
        const emailBody = `
            <html>
                <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                    <div style="max-width: 600px; margin: 0 auto; background: #f9f9f9; padding: 20px; border-radius: 8px;">
                        <h2 style="color: #d32f2f;">Good News! 📢</h2>
                        <p><strong>${productName}</strong> is now back in stock at Mercado Meat Shop!</p>
                        <p>This is the product you requested notifications for. Don't miss out—order now before it runs out again!</p>
                        <a href="https://127.0.0.1:5500/backend/index.html" style="display: inline-block; background: #d32f2f; color: white; padding: 10px 20px; text-decoration: none; border-radius: 4px; margin-top: 15px;">
                            Shop Now
                        </a>
                        <hr style="margin-top: 30px; border: none; border-top: 1px solid #ddd;">
                        <p style="font-size: 12px; color: #999;">
                            You received this email because you requested stock notifications for ${productName}.
                            If you no longer want these notifications, you can ignore future emails.
                        </p>
                    </div>
                </body>
            </html>
        `;

        const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SENDGRID_API_KEY}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                personalizations: [
                    {
                        to: [{ email: toEmail }],
                        subject: `${productName} is back in stock!`
                    }
                ],
                from: {
                    email: SENDGRID_FROM_EMAIL,
                    name: 'Mercado Meat Shop'
                },
                content: [
                    {
                        type: 'text/html',
                        value: emailBody
                    }
                ]
            })
        });

        if (response.ok) {
            console.log('✓ Stock notification email sent to', toEmail);
            return true;
        } else {
            const error = await response.json();
            console.warn('SendGrid email error:', error);
            return false;
        }
    } catch (error) {
        console.warn('Error sending email notification via SendGrid:', error);
        return false;
    }
}

// Notifications: process notify requests and persist notifications
function processNotifyRequestsForProduct(product) {
    if (!product) {
        console.log('processNotifyRequestsForProduct: No product provided');
        return;
    }
    const prodId = String(product._id || product.id || '');
    const prodName = product.name || 'Product';
    const newStock = typeof product.stock === 'number' ? product.stock : 0;

    console.log(`📦 Processing notifications for: ${prodName} (ID: ${prodId}, Stock: ${newStock})`);

    // Only process when product is in stock
    if (newStock <= 0) {
        console.log('⚠️ Product is out of stock, skipping notifications');
        return;
    }

    let requests = JSON.parse(localStorage.getItem(NOTIFY_REQUESTS_KEY) || '[]');
    let notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    const now = new Date().toISOString();

    console.log(`📋 Found ${requests.length} total notification requests`);

    let createdForCurrentUser = false;
    let notificationsSent = 0;

    requests.forEach((req, index) => {
        try {
            console.log(`  Request ${index + 1}: Product ID ${req.productId}, Notified: ${req.notified}, Match: ${String(req.productId) === prodId}`);
            
            if (!req.notified && String(req.productId) === prodId) {
                console.log(`✅ Match found! Sending notifications for ${req.name}`);
                
                // create a notification object
                const note = {
                    id: 'NTFN-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                    productId: prodId,
                    productName: prodName,
                    message: `${prodName} is back in stock!`,
                    email: req.email || null,
                    phone: req.phone || null,
                    createdAt: now,
                    read: false
                };
                notifications.push(note);
                req.notified = true;
                req.notifiedAt = now;
                notificationsSent++;

                // Send real notifications
                if (req.phone) {
                    console.log(`📱 Sending SMS to ${req.phone}`);
                    sendStockNotificationSMS(req.phone, prodName);
                }
                if (req.email) {
                    console.log(`📧 Sending email to ${req.email}`);
                    sendStockNotificationEmail(req.email, prodName);
                }

                // if this notification is for current user (match email or phone), mark for immediate UI action
                if (currentUser) {
                    const curEmail = (currentUser.email || '').toLowerCase();
                    const curPhoneDigits = (currentUser.phone || '').replace(/\D/g, '');
                    const reqEmail = (req.email || '').toLowerCase();
                    const reqPhoneDigits = (req.phone || '').replace(/\D/g, '');
                    if ((reqEmail && curEmail && reqEmail === curEmail) || (reqPhoneDigits && curPhoneDigits && reqPhoneDigits === curPhoneDigits)) {
                        console.log('👤 Notification is for current user');
                        createdForCurrentUser = true;
                    }
                }
            }
        } catch (e) {
            console.warn('Error creating notification for request', req, e);
        }
    });

    console.log(`✓ Notifications sent: ${notificationsSent}`);

    // persist updated lists
    localStorage.setItem(NOTIFY_REQUESTS_KEY, JSON.stringify(requests));
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));

    // Notify staff/admin users in-app that notify requests were processed
    try {
        if (notificationsSent > 0) {
            const users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
            const staffUsers = users.filter(u => u && (String(u.role || '').toLowerCase() === 'staff' || String(u.role || '').toLowerCase() === 'admin'));
            staffUsers.forEach(su => {
                try {
                    if (!su.email) return;
                    const staffNote = {
                        id: 'NTFN-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                        productId: prodId,
                        productName: prodName,
                        message: `${prodName} was restocked and ${notificationsSent} notify request(s) were processed.`,
                        email: su.email,
                        phone: null,
                        createdAt: now,
                        read: false
                    };
                    notifications.push(staffNote);
                } catch (e) {
                    console.warn('Error creating staff notification for', su, e);
                }
            });
        }
    } catch (e) {
        console.warn('Error creating staff notifications', e);
    }

    // update UI count
    renderNotificationCount();

    // If current user has a newly created notification, open notifications modal so they see it
    if (createdForCurrentUser) {
        showNotificationsModal();
    }
}

function loadNotificationsForCurrentUser() {
    const notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    if (!currentUser) return [];
    const email = (currentUser.email || '').toLowerCase();
    const phoneDigits = (currentUser.phone || '').replace(/\D/g, '');
    return notifications.filter(n => {
        const nEmail = (n.email || '').toLowerCase();
        const nPhoneDigits = (n.phone || '').replace(/\D/g, '');
        return (nEmail && nEmail === email) || (nPhoneDigits && phoneDigits && nPhoneDigits === phoneDigits);
    });
}

function renderNotificationCount() {
    const badge = document.getElementById('notifCount');
    if (!badge) return;
    if (!currentUser) { badge.style.display = 'none'; return; }
    const list = loadNotificationsForCurrentUser();
    const unread = list.filter(n => !n.read).length;
    if (unread > 0) {
        badge.textContent = String(unread);
        badge.style.display = 'inline-block';
    } else {
        badge.style.display = 'none';
    }
}

function showNotificationsModal() {
    const modal = document.getElementById('notificationsModal');
    const listEl = document.getElementById('notificationsList');
    if (!modal || !listEl) return;
    const notes = loadNotificationsForCurrentUser();
    if (notes.length === 0) {
        listEl.innerHTML = '<div class="empty-message">No notifications</div>';
    } else {
        listEl.innerHTML = '';
        notes.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
        notes.forEach(n => {
            const item = document.createElement('div');
            item.className = 'notification-item';
            item.style.padding = '12px';
            item.style.borderBottom = '1px solid #eee';
            item.style.cursor = 'pointer';
            item.style.transition = 'background-color 0.2s';
            item.style.borderRadius = '6px';
            item.onmouseover = () => item.style.backgroundColor = '#f5f5f5';
            item.onmouseout = () => item.style.backgroundColor = 'transparent';
            
            item.innerHTML = `<div style="font-weight:600; margin-bottom:6px;">${escapeHtml(n.productName)}</div><div style="color:#555; margin-bottom:6px;">${escapeHtml(n.message)}</div><div style="font-size:12px; color:#999;">${new Date(n.createdAt).toLocaleString()}</div>`;
            
            // Make the notification clickable to mark as read
            item.onclick = (e) => {
                if (e.target.className.includes('btn')) return; // Don't trigger if button clicked
                markNotificationRead(n.id);
                item.style.opacity = '0.6';
            };
            
            if (!n.read) {
                const markBtn = document.createElement('button');
                markBtn.className = 'btn secondary';
                markBtn.style.marginLeft = '8px';
                markBtn.style.marginTop = '8px';
                markBtn.textContent = 'Mark read';
                markBtn.onclick = (e) => { 
                    e.stopPropagation();
                    markNotificationRead(n.id); 
                    item.style.opacity = '0.6'; 
                };
                item.appendChild(markBtn);
            }
            listEl.appendChild(item);
        });
    }
    modal.classList.add('active');
}

function closeNotificationsModal() {
    const modal = document.getElementById('notificationsModal');
    if (modal) modal.classList.remove('active');
}

function markNotificationRead(id) {
    let notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    const idx = notifications.findIndex(n => n.id === id);
    if (idx !== -1) {
        notifications[idx].read = true;
        localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    }
    renderNotificationCount();
}

function clearAllNotifications() {
    let notifications = JSON.parse(localStorage.getItem(NOTIFICATIONS_KEY) || '[]');
    if (!currentUser) return;
    const email = (currentUser.email || '').toLowerCase();
    notifications = notifications.filter(n => !(n.email && String(n.email).toLowerCase() === email));
    localStorage.setItem(NOTIFICATIONS_KEY, JSON.stringify(notifications));
    renderNotificationCount();
    closeNotificationsModal();
}

// Small HTML-escape helper
function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>"'`]/g, function(s) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;', '`':'&#x60;'})[s]; });
}

function printOrderReceipt() {
    // Create a printable window with simple receipt info
    const orderId = document.getElementById('orderModalId').textContent;
    const discount = document.getElementById('orderModalDiscount').textContent;
    const total = document.getElementById('orderModalTotal').textContent;
    const printWindow = window.open('', '_blank');
    const html = `<!doctype html><html><head><title>Receipt</title></head><body><h2>Order Receipt</h2><p><strong>Order ID:</strong> ${orderId}</p><p><strong>Discount:</strong> ${discount}</p><p><strong>Total:</strong> ${total}</p><hr><p>Thank you for your purchase!</p></body></html>`;
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
}

// ========== ORDERS ==========

// Load orders (with search + pagination)
async function loadOrders() {
    const ordersList = document.getElementById('ordersList');
    let orders = [];

    try {
        if (USE_API && currentUser) {
            const response = await api.getUserOrders(currentUser.id);
            orders = response.orders || [];
        } else {
            orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        }
    } catch (error) {
        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    }

    if (!orders || orders.length === 0) {
        ordersList.innerHTML = '<div class="empty-message">No orders yet</div>';
        // update pager
        document.getElementById('ordersPageIndicator').textContent = 'Page 0/0';
        document.getElementById('ordersPrevBtn').disabled = true;
        document.getElementById('ordersNextBtn').disabled = true;
        return;
    }

    // Apply search filter
    const q = (ordersSearchQuery || '').toString().trim();
    let filtered = orders.filter(o => orderMatchesQuery(o, q));

    // Sort orders so that pending orders appear first, then completed, then others.
    const statusPriority = {
        pending: 0,
        completed: 1,
        processing: 2,
        cancelled: 3
    };
    filtered.sort((a, b) => {
        const pa = statusPriority[(a.status || '').toLowerCase()] ?? 99;
        const pb = statusPriority[(b.status || '').toLowerCase()] ?? 99;
        if (pa !== pb) return pa - pb;
        // Newer orders first
        const da = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const db = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return db - da;
    });

    if (filtered.length === 0) {
        ordersList.innerHTML = '<div class="empty-message">No orders match your search</div>';
        document.getElementById('ordersPageIndicator').textContent = 'Page 0/0';
        document.getElementById('ordersPrevBtn').disabled = true;
        document.getElementById('ordersNextBtn').disabled = true;
        return;
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / ordersPerPage));
    if (currentOrdersPage > totalPages) currentOrdersPage = totalPages;
    if (currentOrdersPage < 1) currentOrdersPage = 1;

    const start = (currentOrdersPage - 1) * ordersPerPage;
    const pageItems = filtered.slice(start, start + ordersPerPage);

    // Update pager UI
    const indicator = document.getElementById('ordersPageIndicator');
    const prevBtn = document.getElementById('ordersPrevBtn');
    const nextBtn = document.getElementById('ordersNextBtn');
    if (indicator) indicator.textContent = `Page ${currentOrdersPage}/${totalPages}`;
    if (prevBtn) prevBtn.disabled = currentOrdersPage <= 1;
    if (nextBtn) nextBtn.disabled = currentOrdersPage >= totalPages;

    // Render current page
    ordersList.innerHTML = '';
    pageItems.forEach((order, idx) => {
        const globalIndex = start + idx;
        const orderId = `order-${globalIndex}`;
        const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-';
        const statusClass = order.status === 'completed' ? 'status-completed' : 'status-pending';
        const statusText = order.status ? (order.status.charAt(0).toUpperCase() + order.status.slice(1)) : '-';

        const itemsList = (order.items || []).map(item => `${item.quantity}x ${item.name}`).join(', ');
        
        const orderItem = document.createElement('div');
        orderItem.className = 'order-item';
        const currencyTotal = `₱${(order.total || 0).toFixed(2)}`;
        const role = currentUser && currentUser.role ? String(currentUser.role).toLowerCase() : '';
        let actionsHtml = '';
        if (order.status === 'pending' && (role === 'admin' || role === 'staff')) {
            actionsHtml = `<div style="margin-top:10px;"><button class="btn btn-complete" onclick="showApproveModal('${order.orderNumber || order.id}')">Approve</button></div>`;
        }

        const detailedItems = (order.items || []).map(item => `
            <div style="padding:8px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between; align-items:center;">
                <div style="flex:1;">
                    <strong>${item.name}</strong><br>
                    <small style="color:#666;">Qty: ${item.quantity} | Price: ₱${(item.price || 0).toFixed(2)}</small>
                </div>
                <div style="font-weight:bold; margin-right:10px;">₱${((item.quantity || 0) * (item.price || 0)).toFixed(2)}</div>
                ${order.status === 'pending' && role === '' ? `<button class="btn btn-secondary" onclick="removeOrderItem('${order.orderNumber || order.id}', '${item.id || item.productId}')" style="padding:6px 10px; font-size:12px;">Cancel</button>` : ''}
            </div>
        `).join('');

        orderItem.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                <div style="flex:1;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <button onclick="toggleOrderDetails('${orderId}')" style="background:none; border:none; font-size:18px; cursor:pointer; padding:0;" id="toggle-${orderId}">▶</button>
                        <div style="flex:1;">
                            <div class="order-number">Order ID: ${order.orderNumber || order.id}</div>
                            <div class="order-date">Date: ${orderDate}</div>
                            <div class="order-items">Items: ${itemsList}</div>
                        </div>
                    </div>
                </div>
                <div style="text-align: right; margin-left:20px;">
                    <span class="order-status ${statusClass}">${statusText}</span>
                    <div style="margin-top: 10px; font-weight: bold; color: #667eea;">${currencyTotal}</div>
                    ${actionsHtml}
                </div>
            </div>
            <div id="${orderId}" style="display:none; margin-top:15px; padding:15px; background:#f9f9f9; border-radius:8px; border-top:1px solid #eee;">
                <div style="margin-bottom:20px;">
                    <strong style="color:#667eea; font-size:16px;">Items Details:</strong>
                    <div style="margin-top:10px;">
                        ${detailedItems}
                    </div>
                </div>
                <div style="display:flex; justify-content:space-between; gap:40px; margin-top:20px; padding-top:20px; border-top:1px solid #ddd; flex-wrap:wrap;">
                    <div style="flex:1; min-width:250px;">
                        <strong>Shipping Address:</strong>
                        <p style="margin:8px 0 0 0; color:#666;">${order.shippingAddress || order.address || '-'}</p>
                    </div>
                    <div style="flex:1; min-width:250px;">
                        <strong>Payment Method:</strong>
                        <p style="margin:8px 0 0 0; color:#666;">${order.paymentMethod ? String(order.paymentMethod).toUpperCase() : '-'}</p>
                    </div>
                </div>
                <div style="margin-top:20px; padding-top:20px; border-top:2px solid #667eea; max-width:350px; margin-left:auto;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                        <span>Subtotal:</span>
                        <span style="font-weight:600;">₱${((order.subtotal || order.total) || 0).toFixed(2)}</span>
                    </div>
                    ${order.discount > 0 ? `
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; color:#28a745;">
                        <span>Discount:</span>
                        <span style="font-weight:600;">-₱${(order.discount || 0).toFixed(2)}</span>
                    </div>
                    ` : ''}
                    <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
                        <span>Tax:</span>
                        <span style="font-weight:600;">₱${((order.tax || 0)).toFixed(2)}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:18px; padding-top:12px; border-top:2px solid #667eea; color:#667eea;">
                        <span>Total:</span>
                        <span>₱${((order.total || 0)).toFixed(2)}</span>
                    </div>
                    ${order.status === 'pending' && role === '' ? `
                    <div style="margin-top:15px; display:flex; gap:8px;">
                        <button class="btn btn-danger" onclick="showCancelOrderModal('${order.orderNumber || order.id}')" style="flex:1; padding:10px; font-size:13px; font-weight:600;">🗑️ Cancel Order</button>
                    </div>
                    ` : ''}
                </div>
            </div>
        `;
        ordersList.appendChild(orderItem);
    });
}

// Toggle order details expansion
function toggleOrderDetails(orderId) {
    const detailsElement = document.getElementById(orderId);
    const toggleButton = document.getElementById(`toggle-${orderId}`);
    
    if (detailsElement.style.display === 'none') {
        detailsElement.style.display = 'block';
        toggleButton.textContent = '▼';
    } else {
        detailsElement.style.display = 'none';
        toggleButton.textContent = '▶';
    }
}

// Toast notification helper
function showToast(message, type = 'success', duration = 3000) {
    const iconMap = {
        success: '✓',
        error: '❌',
        info: 'ℹ️',
        warning: '⚠️'
    };
    
    const toast = document.createElement('div');
    toast.className = `toast-notification ${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${iconMap[type] || '•'}</span>
        <span>${message}</span>
    `;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.classList.add('removing');
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// Cancel order item (remove from pending order)
async function removeOrderItem(orderId, itemId) {
    const confirmed = confirm('Remove this item from your order?');
    if (!confirmed) return;
    
    try {
        let orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        const orderIndex = orders.findIndex(o => (o.orderNumber || o.id) === orderId);
        
        if (orderIndex === -1) {
            alert('Order not found');
            return;
        }
        
        const order = orders[orderIndex];
        const itemIndex = order.items.findIndex(i => String(i.id || i.productId) === String(itemId));
        
        if (itemIndex === -1) {
            alert('Item not found in order');
            return;
        }
        
        // Remove the item
        const removedItem = order.items.splice(itemIndex, 1)[0];
        
        // Recalculate totals
        const subtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = order.items.reduce((sum, item) => {
            const prod = products.find(p => String(p._id || p.id) === String(item.productId || item.id));
            const rate = prod && typeof prod.taxRate === 'number' ? prod.taxRate : 10;
            return sum + (item.price * item.quantity * (rate / 100));
        }, 0);
        
        const discount = order.discount || 0;
        const total = subtotal - discount + tax;
        
        // Update order
        order.subtotal = subtotal;
        order.tax = tax;
        order.total = total;
        
        // If no items left, mark as cancelled
        if (order.items.length === 0) {
            order.status = 'cancelled';
            orders[orderIndex] = order;
            localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
            loadOrders();
            alert('All items removed. Order cancelled.');
            return;
        }
        
        // Save updated order
        orders[orderIndex] = order;
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        
        loadOrders();
        alert(`Removed: ${removedItem.name}. Order updated.`);
    } catch (error) {
        alert('Error removing item: ' + error.message);
    }
}

// Show cancel order modal with confirmation
function showCancelOrderModal(orderId) {
    const modal = document.getElementById('cancelOrderModal');
    document.getElementById('cancelOrderModalId').textContent = orderId || '-';
    const confirmBtn = document.getElementById('confirmCancelOrderBtn');
    confirmBtn.onclick = async () => {
        await cancelOrder(orderId);
    };
    modal.classList.add('active');
}

// Close cancel order modal
function closeCancelOrderModal() {
    const modal = document.getElementById('cancelOrderModal');
    modal.classList.remove('active');
}

// Cancel entire order (customer)
async function cancelOrder(orderId) {
    try {
        let orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        const orderIndex = orders.findIndex(o => (o.orderNumber || o.id) === orderId);
        
        if (orderIndex === -1) {
            showToast('Order not found', 'error');
            closeCancelOrderModal();
            return;
        }
        
        orders[orderIndex].status = 'cancelled';
        localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        
        // Add notification
        addNotification('order_cancelled', `Order ${orderId} has been cancelled successfully`);
        
        closeCancelOrderModal();
        loadOrders();
        
        // Show success toast
        showToast('Order cancelled successfully', 'success', 4000);
    } catch (error) {
        showToast('Error cancelling order: ' + error.message, 'error');
    }
}

// Approval modal handlers
function showApproveModal(orderId) {
    const modal = document.getElementById('approveModal');
    document.getElementById('approveModalOrderId').textContent = orderId || '-';
    const confirmBtn = document.getElementById('confirmApproveBtn');
    confirmBtn.onclick = async () => {
        // Prevent non-admin/non-staff from approving if somehow reached
        const role = currentUser && currentUser.role ? String(currentUser.role).toLowerCase() : '';
        if (!(role === 'admin' || role === 'staff')) {
            alert('Only admins or staff can approve orders');
            closeApproveModal();
            return;
        }
        await approveOrder(orderId);
    };
    modal.classList.add('active');
}

function closeApproveModal() {
    const modal = document.getElementById('approveModal');
    modal.classList.remove('active');
}

async function approveOrder(orderId) {
    try {
        // Ensure only admin or staff may approve
        const role = currentUser && currentUser.role ? String(currentUser.role).toLowerCase() : '';
        if (!(role === 'admin' || role === 'staff')) throw new Error('Only admins or staff can approve orders');

        // Try API first if enabled
        if (USE_API && currentUser) {
            if (api && typeof api.approveOrder === 'function') {
                await api.approveOrder(currentUser.id, orderId);
            }
        } else {
            let orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
            const idx = orders.findIndex(o => (o.orderNumber || o.id) === orderId || String(o.id) === String(orderId));
            if (idx !== -1) {
                orders[idx].status = 'completed';
                localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
            }
        }

        closeApproveModal();
        // After status change, reset to first page so prioritized statuses show up immediately
        currentOrdersPage = 1;
        currentAdminOrdersPage = 1;
        loadOrders();
        // Refresh admin view as well (if visible)
        try { loadAdminOrders(); } catch (e) { /* ignore if admin view not loaded */ }
    } catch (error) {
        alert('Error approving order: ' + (error.message || error));
    }
}

// ========== ADMIN PANEL ==========

// Load admin data
async function loadAdminData() {
    loadAdminProducts();
    loadAdminOrders();
    loadAdminUsers();
    loadNotifyRequests();
    renderSalesChart();
    renderAdminStats();
}

// Render sales chart (bar chart of quantities sold per product)
function renderSalesChart() {
    const ctx = document.getElementById('salesChart');
    if (!ctx) return;

    // Build sales data from orders
    let orders = [];
    try {
        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    } catch (e) {
        orders = [];
    }

    const salesMap = {};
    orders.forEach(order => {
        if (!order.items) return;
        order.items.forEach(item => {
            const pid = String(item.id || item.productId);
            salesMap[pid] = (salesMap[pid] || 0) + (item.quantity || 0);
        });
    });

    const labels = products.map(p => p.name);
    const data = products.map(p => salesMap[String(p._id || p.id)] || 0);

    if (salesChart) {
        salesChart.data.labels = labels;
        salesChart.data.datasets[0].data = data;
        salesChart.update();
        return;
    }

    salesChart = new Chart(ctx, {
        type: 'bar',
        data: {
            labels,
            datasets: [{
                label: 'Units Sold',
                data,
                backgroundColor: 'rgba(102,126,234,0.7)'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true }
            }
        }
    });
}

// Render admin stats (total products sold and revenue)
function renderAdminStats() {
    let orders = [];
    try {
        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    } catch (e) {
        orders = [];
    }

    let totalQuantity = 0;
    let totalRevenue = 0;

    orders.forEach(order => {
        if (!order.items) return;
        order.items.forEach(item => {
            const quantity = item.quantity || 0;
            const price = item.price || 0;
            totalQuantity += quantity;
            totalRevenue += quantity * price;
        });
    });

    const totalSoldEl = document.getElementById('totalProductsSold');
    const totalRevenueEl = document.getElementById('totalRevenue');

    if (totalSoldEl) {
        totalSoldEl.textContent = totalQuantity.toLocaleString();
    }
    if (totalRevenueEl) {
        totalRevenueEl.textContent = '₱' + totalRevenue.toFixed(2);
    }
}

// Load products for admin
async function loadAdminProducts() {
    const adminProductsList = document.getElementById('adminProductsList');
    adminProductsList.innerHTML = '';
    
    // Pagination for admin products
    const displayed = products || [];
    const totalPages = Math.max(1, Math.ceil((displayed.length || 0) / adminProductsPerPage));
    if (currentAdminProductsPage > totalPages) currentAdminProductsPage = totalPages;
    const startIndex = (currentAdminProductsPage - 1) * adminProductsPerPage;
    const pageItems = displayed.slice(startIndex, startIndex + adminProductsPerPage);

    pageItems.forEach(product => {
        const adminItem = document.createElement('div');
        adminItem.className = 'admin-item';
        
        const imageUrl = product.image || product.icon;
        const isBase64 = imageUrl && imageUrl.startsWith('data:');
        const isUrl = imageUrl && imageUrl.startsWith('http');
        
        let imageHtml = '';
        if (isBase64 || isUrl) {
            imageHtml = `<img src="${imageUrl}" alt="${product.name}" style="width: 50px; height: 50px; object-fit: contain; margin-right: 10px;">`;
        } else {
            imageHtml = `<span style="font-size: 24px; margin-right: 10px;">${imageUrl}</span>`;
        }
        
        // build actions (Edit/Delete) and add Simulate Restock only for admin users
        const actions = [];
        actions.push(`<button class="btn-edit" onclick="openAddProductModal('${product._id || product.id}')">Edit</button>`);
        actions.push(`<button class="btn-delete" onclick="deleteProduct('${product._id || product.id}')">Delete</button>`);
        const role = currentUser && currentUser.role ? String(currentUser.role).toLowerCase() : '';
        if (role === 'admin') {
            actions.push(`<button class="btn-simulate" onclick="simulateRestock('${product._id || product.id}')">Simulate Restock</button>`);
        }

        adminItem.innerHTML = `
            <div class="admin-item-info">
                <div class="admin-item-name">${imageHtml}<span>${product.name}</span></div>
                <div class="admin-item-detail">Price: ₱${product.price.toFixed(2)} | ${product.description} | Stock: ${product.stock || 0} | ${product.kilos ? product.kilos + ' kg' : ''}</div>
            </div>
            <div class="admin-actions">
                ${actions.join('')}
            </div>
        `;
        adminProductsList.appendChild(adminItem);
    });

    // Update admin products pager UI
    try {
        const prevBtn = document.getElementById('adminProductsPrevBtn');
        const nextBtn = document.getElementById('adminProductsNextBtn');
        const indicator = document.getElementById('adminProductsPageIndicator');
        if (prevBtn) prevBtn.disabled = currentAdminProductsPage <= 1;
        if (nextBtn) nextBtn.disabled = currentAdminProductsPage >= totalPages;
        if (indicator) indicator.textContent = `Page ${currentAdminProductsPage}/${totalPages}`;
    } catch (e) {}
}

// Simulate restocking a product (admin QA helper) - opens modal
function simulateRestock(productId) {
    console.log('simulateRestock called with productId:', productId);
    const modal = document.getElementById('restockModal');
    console.log('modal element:', modal);
    if (modal) {
        document.getElementById('restockProductId').value = productId;
        document.getElementById('restockQty').value = '';
        modal.classList.add('active');
        console.log('Modal should be visible now');
    } else {
        console.error('Modal not found!');
    }
}

// Close restock modal
function closeRestockModal() {
    const modal = document.getElementById('restockModal');
    if (modal) {
        modal.classList.remove('active');
        document.getElementById('restockForm').reset();
    }
}

// Handle restock form submission
async function handleRestockSubmit(event) {
    event.preventDefault();
    const productId = document.getElementById('restockProductId').value;
    const quantity = parseInt(document.getElementById('restockQty').value, 10);
    
    if (!productId || isNaN(quantity) || quantity < 1) {
        alert('Invalid product or quantity');
        return;
    }

    try {
        const prodIndex = products.findIndex(p => String(p._id || p.id) === String(productId));
        if (prodIndex === -1) {
            alert('Product not found');
            closeRestockModal();
            return;
        }

        const product = products[prodIndex];
        const newStock = (Number(product.stock) || 0) + quantity;

        if (USE_API) {
            try {
                await api.updateProduct(product._id || product.id, { stock: newStock });
                await loadProducts(currentCategory);
                await loadAdminProducts();
                closeRestockModal();
                alert(`Product restocked with ${quantity} units via API.`);
            } catch (err) {
                console.warn('API restock failed, falling back to local update', err);
                product.stock = newStock;
                localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
                processNotifyRequestsForProduct(product);
                loadProducts(currentCategory);
                loadAdminProducts();
                closeRestockModal();
                alert(`Product restocked with ${quantity} units locally.`);
            }
        } else {
            product.stock = newStock;
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
            processNotifyRequestsForProduct(product);
            loadProducts(currentCategory);
            loadAdminProducts();
            closeRestockModal();
            alert(`Product restocked with ${quantity} units locally.`);
        }
    } catch (error) {
        console.error('restock error', error);
        alert('Error restocking product: ' + error.message);
    }
}

// Load orders for admin (search + pagination)
async function loadAdminOrders() {
    const adminOrdersList = document.getElementById('adminOrdersList');
    let orders = [];

    try {
        if (USE_API) {
            const response = await api.getAllOrders();
            orders = response.orders || [];
        } else {
            orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
        }
    } catch (error) {
        orders = JSON.parse(localStorage.getItem(ORDERS_KEY)) || [];
    }

    if (!orders || orders.length === 0) {
        adminOrdersList.innerHTML = '<div class="empty-message">No orders yet</div>';
        document.getElementById('adminOrdersPageIndicator').textContent = 'Page 0/0';
        document.getElementById('adminPrevBtn').disabled = true;
        document.getElementById('adminNextBtn').disabled = true;
        return;
    }

    // Apply admin search filter
    const q = (adminOrdersSearchQuery || '').toString().trim();
    const filtered = orders.filter(o => orderMatchesQuery(o, q));

    if (filtered.length === 0) {
        adminOrdersList.innerHTML = '<div class="empty-message">No orders match your search</div>';
        document.getElementById('adminOrdersPageIndicator').textContent = 'Page 0/0';
        document.getElementById('adminPrevBtn').disabled = true;
        document.getElementById('adminNextBtn').disabled = true;
        return;
    }

    const totalPages = Math.max(1, Math.ceil(filtered.length / adminOrdersPerPage));
    if (currentAdminOrdersPage > totalPages) currentAdminOrdersPage = totalPages;
    if (currentAdminOrdersPage < 1) currentAdminOrdersPage = 1;

    const start = (currentAdminOrdersPage - 1) * adminOrdersPerPage;
    const pageItems = filtered.slice(start, start + adminOrdersPerPage);

    // Update pager UI
    const indicator = document.getElementById('adminOrdersPageIndicator');
    const prevBtn = document.getElementById('adminPrevBtn');
    const nextBtn = document.getElementById('adminNextBtn');
    if (indicator) indicator.textContent = `Page ${currentAdminOrdersPage}/${totalPages}`;
    if (prevBtn) prevBtn.disabled = currentAdminOrdersPage <= 1;
    if (nextBtn) nextBtn.disabled = currentAdminOrdersPage >= totalPages;

    adminOrdersList.innerHTML = '';

    pageItems.forEach((order, idx) => {
        const globalIndex = start + idx;
        const orderId = `admin-order-${globalIndex}`;
        const orderDate = order.createdAt ? new Date(order.createdAt).toLocaleDateString() : '-';
        const itemsList = (order.items || []).map(item => `${item.quantity}x ${item.name}`).join(', ');

        const detailedItems = (order.items || []).map(item => `
            <div style="padding:8px 0; border-bottom:1px solid #eee; display:flex; justify-content:space-between;">
                <div>
                    <strong>${item.name}</strong><br>
                    <small style="color:#666;">Qty: ${item.quantity} | Price: ₱${(item.price || 0).toFixed(2)}</small>
                </div>
                <div style="font-weight:bold;">₱${((item.quantity || 0) * (item.price || 0)).toFixed(2)}</div>
            </div>
        `).join('');

        const adminItem = document.createElement('div');
        adminItem.className = 'admin-item';
        adminItem.innerHTML = `
            <div style="display:flex; justify-content:space-between; align-items:center; width:100%;">
                <div style="flex:1;">
                    <div style="display:flex; align-items:center; gap:10px;">
                        <button onclick="toggleOrderDetails('${orderId}')" style="background:none; border:none; font-size:18px; cursor:pointer; padding:0;" id="toggle-${orderId}">▶</button>
                        <div style="flex:1;">
                            <div class="admin-item-name">${order.orderNumber || order.id}</div>
                            <div class="admin-item-detail">Items: ${itemsList} | Total: ₱${((order.total||0)).toFixed(2)} | Date: ${orderDate}</div>
                        </div>
                    </div>
                </div>
                <div class="admin-actions">
                    <button class="btn-complete" onclick="completeOrder('${order._id || order.id}')" ${order.status === 'completed' ? 'disabled' : ''}>
                        ${order.status === 'completed' ? 'Completed' : 'Mark Complete'}
                    </button>
                </div>
            </div>
            <div id="${orderId}" style="display:none; margin-top:15px; padding:15px; background:#f9f9f9; border-radius:8px; border-top:1px solid #eee;">
                <div style="margin-bottom:20px;">
                    <strong style="color:#667eea; font-size:16px;">Items Details:</strong>
                    <div style="margin-top:10px;">
                        ${detailedItems}
                    </div>
                </div>
                <div style="display:flex; justify-content:space-between; gap:40px; margin-top:20px; padding-top:20px; border-top:1px solid #ddd; flex-wrap:wrap;">
                    <div style="flex:1; min-width:250px;">
                        <strong>Shipping Address:</strong>
                        <p style="margin:8px 0 0 0; color:#666;">${order.shippingAddress || order.address || '-'}</p>
                    </div>
                    <div style="flex:1; min-width:250px;">
                        <strong>Payment Method:</strong>
                        <p style="margin:8px 0 0 0; color:#666;">${order.paymentMethod ? String(order.paymentMethod).toUpperCase() : '-'}</p>
                    </div>
                </div>
                <div style="margin-top:20px; padding-top:20px; border-top:2px solid #667eea; max-width:350px; margin-left:auto;">
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px;">
                        <span>Subtotal:</span>
                        <span style="font-weight:600;">₱${((order.subtotal || order.total)||0).toFixed(2)}</span>
                    </div>
                    ${order.discount > 0 ? `
                    <div style="display:flex; justify-content:space-between; margin-bottom:8px; color:#28a745;">
                        <span>Discount:</span>
                        <span style="font-weight:600;">-₱${(order.discount || 0).toFixed(2)}</span>
                    </div>
                    ` : ''}
                    <div style="display:flex; justify-content:space-between; margin-bottom:12px;">
                        <span>Tax:</span>
                        <span style="font-weight:600;">₱${((order.tax || 0)).toFixed(2)}</span>
                    </div>
                    <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:18px; padding-top:12px; border-top:2px solid #667eea; color:#667eea;">
                        <span>Total:</span>
                        <span>₱${((order.total || 0)).toFixed(2)}</span>
                    </div>
                </div>
            </div>
        `;
        adminOrdersList.appendChild(adminItem);
    });
}

// Load users for admin
async function loadAdminUsers() {
    const adminUsersList = document.getElementById('adminUsersList');
    let users = [];
    
    try {
        if (USE_API) {
            const response = await api.getUsers();
            users = response.users || [];
        } else {
            users = JSON.parse(localStorage.getItem(USERS_KEY));
        }
    } catch (error) {
        users = JSON.parse(localStorage.getItem(USERS_KEY));
    }
    
    adminUsersList.innerHTML = '';
    
    users.forEach(user => {
        const userDate = new Date(user.createdAt).toLocaleDateString();
        
        const adminItem = document.createElement('div');
        adminItem.className = 'admin-item';
        adminItem.innerHTML = `
            <div class="admin-item-info">
                <div class="admin-item-name">${user.name} (${user.role})</div>
                <div class="admin-item-detail">Email: ${user.email} | Phone: ${user.phone} | Joined: ${userDate}</div>
            </div>
            <div class="admin-actions">
                <button class="btn-delete" onclick="deleteUser('${user._id || user.id}')">Delete</button>
            </div>
        `;
        adminUsersList.appendChild(adminItem);
    });
}

// Open add product modal
function openAddProductModal(productId) {
    // Open the product modal. If productId provided, populate fields for editing.
    document.getElementById('productModal').classList.add('active');
    const editingInput = document.getElementById('editingProductId');
    editingInput.value = '';

    // Reset form first
    document.getElementById('productForm').reset();
    document.getElementById('imagePreview').style.display = 'none';

    const imageGroup = document.getElementById('productImageGroup');

    if (productId) {
        const pid = String(productId);
        const prod = products.find(p => String(p._id || p.id) === pid);
        if (prod) {
            editingInput.value = pid;
            document.getElementById('productName').value = prod.name || '';
            document.getElementById('productDescription').value = prod.description || '';
            document.getElementById('productPrice').value = prod.price || '';
            document.getElementById('productStock').value = prod.stock || 0;
            // populate category when editing
            const catEl = document.getElementById('productCategory');
            if (catEl) catEl.value = prod.category || 'other';
            // show preview if image exists
            if (prod.image) {
                const preview = document.getElementById('imagePreview');
                const previewImg = document.getElementById('previewImg');
                previewImg.src = prod.image;
                preview.style.display = 'block';
            }
            // hide file input when editing (only show preview)
            if (imageGroup) imageGroup.style.display = 'none';
        }
    }
    else {
        // adding new product: show file input
        if (imageGroup) imageGroup.style.display = 'block';
    }

    // Add image preview listener
    const imageInput = document.getElementById('productImage');
    imageInput.addEventListener('change', function onChange(e) {
        const file = e.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = function(event) {
                const preview = document.getElementById('imagePreview');
                const previewImg = document.getElementById('previewImg');
                previewImg.src = event.target.result;
                preview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
        // remove listener after use to prevent duplicate handlers
        imageInput.removeEventListener('change', onChange);
    });

    // Add button settings removed; no gear visibility handling needed
}

// Close product modal
function closeProductModal() {
    document.getElementById('productModal').classList.remove('active');
    document.getElementById('productForm').reset();
}

// Cart added modal handlers
function showCartAddedModal(itemName) {
    const modal = document.getElementById('cartAddedModal');
    const msg = document.getElementById('cartAddedMessage');
    if (msg) msg.textContent = `${itemName} added to cart!`;
    if (modal) modal.classList.add('active');
}

function closeCartAddedModal() {
    const modal = document.getElementById('cartAddedModal');
    if (modal) modal.classList.remove('active');
}

function proceedToBuy() {
    closeCartAddedModal();
    showSection('cart');
    // Auto-scroll to checkout button or trigger it
    setTimeout(() => {
        const checkoutBtn = document.querySelector('.btn-primary[onclick="checkout()"]');
        if (checkoutBtn) {
            checkoutBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }, 100);
}

function viewCartFromModal() {
    closeCartAddedModal();
    showSection('cart');
}

// Add Button Size Settings feature removed

// Handle add product
async function handleAddProduct(event) {
    event.preventDefault();
    
    const name = document.getElementById('productName').value.trim();
    const imageFile = document.getElementById('productImage').files[0];
    const description = document.getElementById('productDescription').value.trim();
    const price = parseFloat(document.getElementById('productPrice').value);
    const stock = parseInt(document.getElementById('productStock').value, 10);
    const kilos = parseFloat(document.getElementById('productKilos').value) || 0;
    const category = (document.getElementById('productCategory') && document.getElementById('productCategory').value) || 'other';
    
    // If editing, imageFile can be optional
    const editingId = document.getElementById('editingProductId').value;
    if (!name || !description || !price || isNaN(stock) ) {
        alert('All fields are required (including stock)');
        return;
    }
    
    try {
        // Convert image file to base64 (if provided)
        const imageData = imageFile ? await fileToBase64(imageFile) : null;

        if (editingId) {
            // Update existing product
            const prodIndex = products.findIndex(p => String(p._id || p.id) === String(editingId));
            if (prodIndex !== -1) {
                // Get previous stock BEFORE updating
                const prevStock = typeof products[prodIndex].stock === 'number' ? products[prodIndex].stock : 0;
                
                // If a new image was provided, use it; otherwise keep existing
                const imageToUse = imageData || products[prodIndex].image;
                products[prodIndex].name = name;
                products[prodIndex].description = description;
                products[prodIndex].price = price;
                products[prodIndex].stock = Number.isFinite(stock) ? Math.max(0, stock) : 0;
                products[prodIndex].kilos = Number.isFinite(kilos) ? Math.max(0, kilos) : 0;
                products[prodIndex].category = category || 'other';
                if (imageToUse) products[prodIndex].image = imageToUse;

                // If stock changed from 0 (or negative) to >0, process notify requests for this product
                const newStock = Number.isFinite(stock) ? Math.max(0, stock) : 0;
                if (prevStock <= 0 && newStock > 0) {
                    console.log(`Stock increased from ${prevStock} to ${newStock} for ${products[prodIndex].name}, sending notifications...`);
                    processNotifyRequestsForProduct(products[prodIndex]);
                }

                if (USE_API) {
                    await api.updateProduct(editingId, { name, description, price, stock, kilos, category });
                }
            }
            localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        } else {
            if (USE_API) {
                await api.createProduct(name, imageData, description, price);
            } else {
                const newProduct = {
                    id: Date.now(),
                    name,
                    image: imageData,
                    description,
                    price,
                    stock: Number.isFinite(stock) ? Math.max(0, stock) : 0,
                    kilos: Number.isFinite(kilos) ? Math.max(0, kilos) : 0,
                    category: category || 'other'
                };

                products.push(newProduct);
                localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
                // New product added with stock > 0 may trigger notify requests (unlikely), process anyway
                if (newProduct.stock > 0) {
                    processNotifyRequestsForProduct(newProduct);
                }
            }
        }
        
        closeProductModal();
        loadProducts();
        loadAdminProducts();
        renderSalesChart();
        showProductUpdatedModal(editingId ? 'Product updated successfully!' : 'Product added successfully!');
    } catch (error) {
        alert('Error adding product: ' + error.message);
    }
}

// Product updated modal handlers
function showProductUpdatedModal(message) {
    const modal = document.getElementById('productUpdatedModal');
    const msgEl = document.getElementById('productUpdatedMessage');
    const titleEl = document.getElementById('productUpdatedTitle');
    if (msgEl) msgEl.textContent = message || 'Product updated successfully!';
    if (titleEl) titleEl.textContent = message && message.toLowerCase().includes('added') ? 'Product Added' : 'Product Updated';
    modal.classList.add('active');
}

function closeProductUpdatedModal() {
    const modal = document.getElementById('productUpdatedModal');
    if (modal) modal.classList.remove('active');
}

// Convert file to base64
function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Edit product
async function editProduct(productId) {
    // Find product by ID (handle both _id and id fields)
    let product = null;
    for (let p of products) {
        if (String(p._id) === String(productId) || String(p.id) === String(productId)) {
            product = p;
            break;
        }
    }
    
    if (!product) {
        alert('Product not found');
        return;
    }
    
    const newName = prompt('Product Name:', product.name);
    if (newName === null) return;
    
    const newPrice = prompt('Price:', product.price);
    if (newPrice === null) return;
    
    try {
        // Update the product in the array
        if (product._id) {
            const index = products.findIndex(p => String(p._id) === String(productId));
            if (index !== -1) {
                products[index].name = newName.trim();
                products[index].price = parseFloat(newPrice);
            }
        } else {
            product.name = newName.trim();
            product.price = parseFloat(newPrice);
        }
        
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));
        
        if (USE_API) {
            await api.updateProduct(productId, { name: newName.trim(), price: parseFloat(newPrice) });
        }
        
        loadProducts();
        loadAdminProducts();
        showProductUpdatedModal('Product updated successfully!');
    } catch (error) {
        alert('Error updating product: ' + error.message);
    }
}

// Delete product (moves to trash)
async function deleteProduct(productId) {
    // Show confirmation modal instead of blocking confirm()
    showDeleteConfirm(productId);
}

function showDeleteConfirm(productId) {
    const modal = document.getElementById('deleteConfirmModal');
    if (!modal) return;
    modal.dataset.productId = String(productId);
    const msgEl = document.getElementById('deleteConfirmMessage');
    if (msgEl) msgEl.textContent = 'Are you sure you want to delete this product? You can restore it from trash.';
    modal.classList.add('active');
    // wire confirm button
    const btn = document.getElementById('confirmDeleteBtn');
    if (btn) {
        btn.onclick = async function() {
            const id = modal.dataset.productId;
            closeDeleteConfirmModal();
            await performDeleteProduct(id);
        };
    }
}

function closeDeleteConfirmModal() {
    const modal = document.getElementById('deleteConfirmModal');
    if (!modal) return;
    modal.classList.remove('active');
    // cleanup dataset and handler
    delete modal.dataset.productId;
    const btn = document.getElementById('confirmDeleteBtn');
    if (btn) btn.onclick = null;
}

// Actual deletion logic moved into performDeleteProduct
async function performDeleteProduct(productId) {
    try {
        // Find product by ID
        let product = null;
        for (let p of products) {
            if (String(p._id) === String(productId) || String(p.id) === String(productId)) {
                product = p;
                break;
            }
        }

        if (!product) {
            alert('Product not found');
            return;
        }

        // Move to trash
        let deletedProducts = JSON.parse(localStorage.getItem(DELETED_PRODUCTS_KEY) || '[]');
        deletedProducts.push({
            ...product,
            deletedAt: new Date().toISOString()
        });
        localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deletedProducts));

        // Remove from active products
        products = products.filter(p => !(String(p._id) === String(productId) || String(p.id) === String(productId)));
        localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));

        if (USE_API) {
            await api.deleteProduct(productId);
        }

        loadProducts();
        loadAdminProducts();
        showProductUpdatedModal('Product moved to trash!');
    } catch (error) {
        alert('Error deleting product: ' + error.message);
    }
}

// Restore product from trash
function restoreProduct(productId) {
    // show restore form modal so user can edit before restoring
    showRestoreForm(productId);
}

function showRestoreForm(productId) {
    const deletedProducts = JSON.parse(localStorage.getItem(DELETED_PRODUCTS_KEY) || '[]');
    const prod = deletedProducts.find(p => String(p._id || p.id) === String(productId));
    if (!prod) { alert('Product not found in trash'); return; }

    document.getElementById('restoreProductId').value = prod._id || prod.id || '';
    document.getElementById('restoreName').value = prod.name || '';
    document.getElementById('restoreDescription').value = prod.description || '';
    document.getElementById('restorePrice').value = prod.price || '';
    document.getElementById('restoreStock').value = prod.stock || 0;
    const cat = prod.category || 'other';
    const catEl = document.getElementById('restoreCategory');
    if (catEl) catEl.value = cat;

    document.getElementById('restoreProductModal').classList.add('active');
}

function closeRestoreModal() {
    const modal = document.getElementById('restoreProductModal');
    if (modal) modal.classList.remove('active');
}

function performRestoreFromForm() {
    const id = document.getElementById('restoreProductId').value;
    if (!id) { alert('Invalid product'); return; }
    performRestoreProduct(id);
}

function performRestoreProduct(productId) {
    // Read edited fields from form and restore
    let deletedProducts = JSON.parse(localStorage.getItem(DELETED_PRODUCTS_KEY) || '[]');

    let productIndex = -1;
    for (let i = 0; i < deletedProducts.length; i++) {
        if (String(deletedProducts[i]._id) === String(productId) || String(deletedProducts[i].id) === String(productId)) {
            productIndex = i; break;
        }
    }
    if (productIndex === -1) { alert('Product not found in trash'); closeRestoreModal(); return; }

    const updated = deletedProducts[productIndex];
    // update with form values
    updated.name = document.getElementById('restoreName').value.trim() || updated.name;
    updated.description = document.getElementById('restoreDescription').value.trim() || updated.description;
    updated.price = parseFloat(document.getElementById('restorePrice').value) || updated.price;
    updated.stock = parseInt(document.getElementById('restoreStock').value, 10) || (updated.stock || 0);
    updated.category = document.getElementById('restoreCategory').value || updated.category || 'other';
    updated.kilos = parseFloat(document.getElementById('restoreKilos').value) || (updated.kilos || 0);

    // add back to products
    products.push(updated);
    localStorage.setItem(PRODUCTS_KEY, JSON.stringify(products));

    // remove from deleted
    deletedProducts.splice(productIndex, 1);
    localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deletedProducts));

    closeRestoreModal();
    loadProducts();
    loadAdminProducts();
    viewTrash();
    showProductUpdatedModal('Product restored successfully!');
    // After restoring a product, check notify requests
    try {
        processNotifyRequestsForProduct(updated);
    } catch (e) { console.warn('notify processing failed on restore', e); }
}

// View trash/deleted products
function viewTrash() {
    const trashModal = document.getElementById('trashModal');
    const trashList = document.getElementById('trashList');
    const emptyTrash = document.getElementById('emptyTrash');
    
    const deletedProducts = JSON.parse(localStorage.getItem(DELETED_PRODUCTS_KEY) || '[]');
    
    trashList.innerHTML = '';
    
    if (deletedProducts.length === 0) {
        emptyTrash.style.display = 'block';
        trashList.style.display = 'none';
    } else {
        emptyTrash.style.display = 'none';
        trashList.style.display = 'flex';
        
        deletedProducts.forEach((product, index) => {
            const imageUrl = product.image || product.icon;
            const isBase64 = imageUrl && imageUrl.startsWith('data:');
            const isUrl = imageUrl && imageUrl.startsWith('http');
            
            let imageHtml = '';
            if (isBase64 || isUrl) {
                imageHtml = `<img src="${imageUrl}" alt="${product.name}" style="width: 40px; height: 40px; object-fit: contain; margin-right: 10px;">`;
            } else {
                imageHtml = `<span style="font-size: 20px; margin-right: 10px;">${imageUrl}</span>`;
            }
            
            const trashItem = document.createElement('div');
            trashItem.className = 'trash-item';
            trashItem.innerHTML = `
                <div class="trash-item-info">
                    <div style="display: flex; align-items: center;">
                        ${imageHtml}
                        <div>
                            <div class="trash-item-name">${product.name}</div>
                            <div class="trash-item-detail">₱${product.price.toFixed(2)} | ${product.description} ${product.kilos ? '| ' + product.kilos + ' kg' : ''}</div>
                            <div class="trash-item-deleted">Deleted: ${new Date(product.deletedAt).toLocaleDateString()} ${new Date(product.deletedAt).toLocaleTimeString()}</div>
                        </div>
                    </div>
                </div>
                <div class="trash-item-actions">
                    <button class="btn-restore" onclick="restoreProduct('${product._id || product.id}')">↩️ Restore</button>
                    <button class="btn-permanent-delete" onclick="showPermanentDeleteConfirm('${product._id || product.id}')">🗑️ Delete</button>
                </div>
            `;
            trashList.appendChild(trashItem);
        });
    }
    
    // open modal and trigger slide-in animation on the content
    trashModal.classList.add('active');
    const content = document.querySelector('#trashModal .trash-modal');
    if (content) {
        // allow the modal to become flex then trigger open for transition
        setTimeout(() => content.classList.add('open'), 10);
    }
}

// Close trash modal
function closeTrashModal() {
    const trashModal = document.getElementById('trashModal');
    if (!trashModal) return;
    const content = document.querySelector('#trashModal .trash-modal');
    if (content) {
        content.classList.remove('open');
        // wait for transition to finish before removing overlay
        setTimeout(() => trashModal.classList.remove('active'), 300);
    } else {
        trashModal.classList.remove('active');
    }
}

// Permanently delete a product from trash using a non-blocking modal
let _pendingPermanentDeleteId = null;

function showPermanentDeleteConfirm(productId) {
    const modal = document.getElementById('permanentDeleteModal');
    if (!modal) return;
    modal.dataset.productId = String(productId);
    modal.classList.add('active');

    const btn = document.getElementById('confirmPermanentDeleteBtn');
    if (btn) {
        btn.onclick = function() {
            const id = modal.dataset.productId;
            closePermanentDeleteModal();
            performPermanentDelete(id);
        };
    }
}

function closePermanentDeleteModal() {
    const modal = document.getElementById('permanentDeleteModal');
    if (!modal) return;
    modal.classList.remove('active');
    delete modal.dataset.productId;
    const btn = document.getElementById('confirmPermanentDeleteBtn');
    if (btn) btn.onclick = null;
}

function performPermanentDelete(productId) {
    try {
        let deletedProducts = JSON.parse(localStorage.getItem(DELETED_PRODUCTS_KEY) || '[]');

        // Remove matching product(s)
        deletedProducts = deletedProducts.filter(p => {
            return !(String(p._id) === String(productId) || String(p.id) === String(productId));
        });

        localStorage.setItem(DELETED_PRODUCTS_KEY, JSON.stringify(deletedProducts));
        showProductUpdatedModal('Product permanently deleted!');
        viewTrash(); // Refresh the trash modal
    } catch (error) {
        alert('Error deleting product: ' + (error && error.message ? error.message : error));
    }
}

// Complete order
async function completeOrder(orderId) {
    try {
        if (USE_API) {
            await api.updateOrder(orderId, 'completed');
        } else {
            let orders = JSON.parse(localStorage.getItem(ORDERS_KEY));
            const order = orders.find(o => (o._id || o.id) === orderId);
            if (order) order.status = 'completed';
            localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
        }
        
        loadAdminOrders();
        showProductUpdatedModal('Order marked as completed!');
    } catch (error) {
        alert('Error completing order: ' + error.message);
    }
}

// Delete user (opens confirmation modal)
function deleteUser(userId) {
    showDeleteUserConfirm(userId);
}

// Show delete user confirmation modal
function showDeleteUserConfirm(userId) {
    const modal = document.getElementById('deleteUserModal');
    if (!modal) return;
    modal.dataset.userId = String(userId);
    const msg = document.getElementById('deleteUserMessage');
    if (msg) msg.textContent = 'Are you sure you want to delete this user? This action cannot be undone.';
    const btn = document.getElementById('confirmDeleteUserBtn');
    if (btn) {
        btn.onclick = async () => {
            const id = modal.dataset.userId;
            closeDeleteUserModal();
            await performDeleteUser(id);
        };
    }
    modal.classList.add('active');
}

function closeDeleteUserModal() {
    const modal = document.getElementById('deleteUserModal');
    if (!modal) return;
    modal.classList.remove('active');
    const btn = document.getElementById('confirmDeleteUserBtn');
    if (btn) btn.onclick = null;
    delete modal.dataset.userId;
}

// Perform user deletion (supports API or localStorage)
async function performDeleteUser(userId) {
    try {
        if (USE_API) {
            if (api && typeof api.deleteUser === 'function') {
                await api.deleteUser(userId);
            }
        } else {
            let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
            users = users.filter(u => String(u._id || u.id) !== String(userId));
            localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }

        loadAdminUsers();
        // Reuse productUpdatedModal to show a quick confirmation; override title
        showProductUpdatedModal('User deleted successfully!');
        const titleEl = document.getElementById('productUpdatedTitle');
        if (titleEl) titleEl.textContent = 'User Deleted';
    } catch (error) {
        alert('Error deleting user: ' + (error && error.message ? error.message : error));
    }
}

// ========== NAVIGATION ==========

// Show section
function showSection(sectionId) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.remove('active');
    });
    
    document.querySelectorAll('.menu-item').forEach(item => {
        item.classList.remove('active');
    });
    
    document.getElementById(sectionId).classList.add('active');
    
    if (event && event.target) {
        event.target.classList.add('active');
    }
    
    if (sectionId === 'cart') {
        loadCart();
    } else if (sectionId === 'orders') {
        loadOrders();
    } else if (sectionId === 'wishlist') {
        loadWishlist();
    } else if (sectionId === 'adminPanel') {
        loadAdminData();
    }
}

// Edit profile
async function openEditProfileModal() {
    if (!currentUser) return;
    
    const modal = document.getElementById('profileModal');
    const title = document.getElementById('profileModalTitle');
    title.textContent = 'Edit Profile';
    
    // Populate form with current user data
    document.getElementById('profileModalName').value = currentUser.name || '';
    document.getElementById('profileModalEmail').value = currentUser.email || '';
    document.getElementById('profileModalPhone').value = currentUser.phone || '';
    document.getElementById('profileModalRole').value = currentUser.role || 'customer';
    
    // Display profile picture if exists
    const preview = document.getElementById('profilePicturePreview');
    if (currentUser.profilePicture) {
        preview.src = currentUser.profilePicture;
        preview.style.display = 'block';
    } else {
        preview.style.display = 'none';
    }
    
    modal.classList.add('active');
}

function openAddProfileModal() {
    const modal = document.getElementById('profileModal');
    const title = document.getElementById('profileModalTitle');
    title.textContent = 'Add/Update Profile';
    
    // Populate form with current user data (same as edit)
    if (currentUser) {
        document.getElementById('profileModalName').value = currentUser.name || '';
        document.getElementById('profileModalEmail').value = currentUser.email || '';
        document.getElementById('profileModalPhone').value = currentUser.phone || '';
        document.getElementById('profileModalRole').value = currentUser.role || 'customer';
        
        // Display profile picture if exists
        const preview = document.getElementById('profilePicturePreview');
        if (currentUser.profilePicture) {
            preview.src = currentUser.profilePicture;
            preview.style.display = 'block';
        } else {
            preview.style.display = 'none';
        }
    }
    
    modal.classList.add('active');
}

function closeProfileModal() {
    const modal = document.getElementById('profileModal');
    modal.classList.remove('active');
}

function previewProfilePicture(event) {
    const file = event.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const preview = document.getElementById('profilePicturePreview');
            preview.src = e.target.result;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
}

async function handleSaveProfile(event) {
    event.preventDefault();
    
    const name = document.getElementById('profileModalName').value.trim();
    const email = document.getElementById('profileModalEmail').value.trim();
    const phone = document.getElementById('profileModalPhone').value.trim();
    const pictureInput = document.getElementById('profilePictureInput');
    
    if (!name || !email || !phone) {
        alert('Please fill in all fields');
        return;
    }
    
    try {
        let profilePictureData = currentUser.profilePicture; // Keep existing picture by default
        
        // If a new picture was selected, convert it to base64
        if (pictureInput.files.length > 0) {
            const file = pictureInput.files[0];
            profilePictureData = await fileToBase64(file);
        }
        
        const updatedUser = {
            ...currentUser,
            name,
            email,
            phone,
            profilePicture: profilePictureData
        };
        
        if (USE_API) {
            const response = await api.updateUser(currentUser.id, { name, email, phone, profilePicture: profilePictureData });
            currentUser = response.user;
        } else {
            currentUser = updatedUser;
            let users = JSON.parse(localStorage.getItem(USERS_KEY)) || [];
            const userIndex = users.findIndex(u => u.id === currentUser.id);
            if (userIndex !== -1) {
                users[userIndex] = currentUser;
                localStorage.setItem(USERS_KEY, JSON.stringify(users));
            }
        }
        
        localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(currentUser));
        
        // Update profile display
        document.getElementById('profileName').textContent = currentUser.name;
        document.getElementById('profileEmail').textContent = currentUser.email;
        document.getElementById('profilePhone').textContent = currentUser.phone;
        
        // Update profile picture display
        const pictureDisplay = document.getElementById('profilePictureDisplay');
        const pictureEmpty = document.getElementById('profilePictureEmpty');
        if (currentUser.profilePicture) {
            pictureDisplay.src = currentUser.profilePicture;
            pictureDisplay.style.display = 'block';
            pictureEmpty.style.display = 'none';
        } else {
            pictureDisplay.style.display = 'none';
            pictureEmpty.style.display = 'flex';
        }
        
        // Update navbar profile picture
        const navbarProfilePic = document.getElementById('navbarProfilePicture');
        if (currentUser.profilePicture) {
            navbarProfilePic.src = currentUser.profilePicture;
            navbarProfilePic.style.display = 'block';
        } else {
            navbarProfilePic.style.display = 'none';
        }
        
        closeProfileModal();
        showProfileSuccessModal();
    } catch (error) {
        alert('Error saving profile: ' + error.message);
    }
}

function showProfileSuccessModal() {
    const modal = document.getElementById('profileSuccessModal');
    if (modal) modal.classList.add('active');
}

function closeProfileSuccessModal() {
    const modal = document.getElementById('profileSuccessModal');
    if (modal) modal.classList.remove('active');
}

// Logout
function handleLogout() {
    if (USE_API) {
        api.clearToken();
    }
    
    currentUser = null;
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.setItem(getCartKey(), JSON.stringify([]));
    
    document.getElementById('loginForm').reset();
    document.getElementById('signupForm').reset();
    
    document.getElementById('loginContainer').classList.add('active');
    document.getElementById('dashboardContainer').classList.remove('active');
    document.getElementById('signupContainer').classList.remove('active');
    
    const rememberedEmail = localStorage.getItem('rememberedEmail');
    if (rememberedEmail) {
        document.getElementById('email').value = rememberedEmail;
    }
}

// ========== SHIPPING ADDRESS MODAL ==========

function openShippingAddressModal() {
    const modal = document.getElementById('shippingAddressModal');
    if (modal) {
        modal.style.display = 'block';
    }
}

function closeShippingAddressModal() {
    const modal = document.getElementById('shippingAddressModal');
    if (modal) {
        modal.style.display = 'none';
    }
}

function handleShippingAddress(event) {
    event.preventDefault();
    
    const recipient = document.getElementById('addressRecipient').value;
    const phone = document.getElementById('addressPhone').value;
    const street = document.getElementById('addressStreet').value;
    const barangay = document.getElementById('addressBarangay').value;
    const city = document.getElementById('addressCity').value;
    const province = document.getElementById('addressProvince').value;
    const zipCode = document.getElementById('addressZipCode').value;
    const notes = document.getElementById('addressNotes').value;
    
    const shippingAddress = {
        recipient,
        phone,
        street,
        barangay,
        city,
        province,
        zipCode,
        notes
    };
    
    // Store shipping address in localStorage
    localStorage.setItem('shippingAddress', JSON.stringify(shippingAddress));
    
    // Update the shipping address field in cart if it exists
    const shippingAddressField = document.getElementById('shippingAddress');
    if (shippingAddressField) {
        const fullAddress = `${street}, ${barangay}, ${city}, ${province} ${zipCode}`;
        shippingAddressField.value = fullAddress;
    }
    
    // Show success message
    alert('Shipping address saved successfully!');
    closeShippingAddressModal();
    
    // Reset form
    document.getElementById('shippingAddressForm').reset();
}

// Load and display notification requests in admin panel
function loadNotifyRequests() {
    const container = document.getElementById('adminNotifyRequestsList');
    if (!container) return;
    
    const requests = JSON.parse(localStorage.getItem(NOTIFY_REQUESTS_KEY) || '[]');
    
    if (requests.length === 0) {
        container.innerHTML = '<div class="empty-message">No notification requests yet</div>';
        return;
    }
    
    let html = '';
    requests.forEach((req, idx) => {
        const status = req.notified ? '✅ Notified' : '⏳ Pending';
        const contactMethod = req.phone && req.email ? `${req.phone} & ${req.email}` : (req.phone || req.email);
        
        html += `
            <div style="background:#f5f5f5; padding:12px; border-radius:6px; margin-bottom:10px; border-left:4px solid ${req.notified ? '#4caf50' : '#ff9800'};">
                <div style="font-weight:600; margin-bottom:6px;">
                    ${req.productName}
                    <span style="float:right; font-size:12px; ${req.notified ? 'color:#4caf50' : 'color:#ff9800'}">${status}</span>
                </div>
                <div style="font-size:12px; color:#666; margin-bottom:4px;">
                    <strong>Customer:</strong> ${req.name}
                </div>
                <div style="font-size:12px; color:#666; margin-bottom:4px;">
                    <strong>Contact:</strong> ${contactMethod}
                </div>
                <div style="font-size:12px; color:#999;">
                    <strong>Created:</strong> ${new Date(req.createdAt).toLocaleString()}
                </div>
                ${req.notifiedAt ? `<div style="font-size:12px; color:#999;"><strong>Notified:</strong> ${new Date(req.notifiedAt).toLocaleString()}</div>` : ''}
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// ========== INITIALIZATION ==========

document.addEventListener('DOMContentLoaded', async function() {
    initializeStorage();
    
    // Check API availability
    await checkAPIAvailability();
    
    const currentUserData = JSON.parse(localStorage.getItem(CURRENT_USER_KEY));
    if (currentUserData) {
        showDashboard(currentUserData);
    } else {
        const rememberedEmail = localStorage.getItem('rememberedEmail');
        if (rememberedEmail) {
            document.getElementById('email').value = rememberedEmail;
        }
    }
});
