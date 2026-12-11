import axios from 'axios';
import useAuthStore from '@/store/auth-store';

const baseURL = process.env.NEXT_PUBLIC_API_URL;

const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});

const refreshApi = axios.create({
    baseURL,
    withCredentials: true,
    headers: { 'Content-Type': 'application/json' },
});
const getAdminCollection = async (url, params = {}) => {
    const requestedLimit = Math.min(100, Math.max(1, Number(params.limit) || 100));
    const firstResponse = await api.get(url, { params: { ...params, page: params.page || 1, limit: requestedLimit } });
    const first = firstResponse.data;
    // When a page is explicitly requested, preserve the endpoint's pagination contract.
    if (params.page !== undefined || !first?.success || !Array.isArray(first.data)) return first;
    const pages = Math.max(1, Number(first.pages) || 1);
    if (pages === 1) return first;
    const remaining = await Promise.all(
        Array.from({ length: pages - 1 }, (_, index) =>
            api.get(url, { params: { ...params, page: index + 2, limit: requestedLimit } })
                .then((response) => response.data)
        )
    );
    const records = [first, ...remaining].flatMap((result) =>
        result?.success && Array.isArray(result.data) ? result.data : []
    );
    return { ...first, data: records, page: 1, pages: 1, total: Number(first.total) || records.length };
};


let refreshPromise = null;
let redirectingToLogin = false;

api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        if (!originalRequest || error.response?.status !== 401 || originalRequest._retry) {
            return Promise.reject(error);
        }

        const excludedUrls = ['/auth/login', '/auth/logout', '/auth/refresh'];
        if (excludedUrls.some((url) => originalRequest.url?.includes(url))) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;
        try {
            if (!refreshPromise) {
                refreshPromise = refreshApi.post('/auth/refresh').finally(() => {
                    refreshPromise = null;
                });
            }
            await refreshPromise;
            return api(originalRequest);
        } catch (refreshError) {
            if (typeof window !== 'undefined' && !redirectingToLogin) {
                redirectingToLogin = true;

                // Clear invalid persisted login state
                useAuthStore.getState().logout();

                // Redirect only once
                window.location.replace('/login');
            }

            return Promise.reject(refreshError);
        }
    }
);

// Authentication APIs
export const userLogin = async (payload) => (await api.post('/auth/login', payload)).data;
export const userRegister = async (payload) => (await api.post('/auth/register', payload)).data;
export const requestPasswordReset = async (payload) => (await api.post('/auth/forgot-password', payload)).data;
export const submitPasswordReset = async (token, payload) => (await api.post(`/auth/reset-password/${token}`, payload)).data;
export const sendContactMessage = async (payload) => (await api.post('/contact', payload)).data;
export const userLogout = async (payload) => (await api.post('/auth/logout', payload)).data;
export const getprofileData = async () => (await api.get('/auth/profile')).data;
export const updateProfile = async (payload) => (await api.put('/auth/profile', payload)).data;

// Address APIs
export const getAddresses = async () => (await api.get('/addresses')).data;
export const addNewAddress = async (payload) => (await api.post('/addresses', payload)).data;
export const updateAddress = async (id, payload) => (await api.put(`/addresses/${id}`, payload)).data;
export const deleteAddress = async (id) => (await api.delete(`/addresses/${id}`)).data;
export const setDefaultAddress = async (id) => (await api.put(`/addresses/${id}/default`)).data;

// Storefront catalogue APIs
export const getProducts = async (params = {}, config = {}) => (await api.get('/products', { params, ...config })).data;
export const getProductById = async (id, config = {}) => (await api.get(`/products/${id}`, config)).data;
export const getCategories = async (config = {}) => (await api.get('/categories', config)).data;
export const getCart = async () => (await api.get('/cart')).data;
export const createOrder = async (payload) => (await api.post('/orders', payload)).data;
export const getMyOrders = async () => (await api.get('/orders/me')).data;
export const getOrderById = async (id) => (await api.get(`/orders/${id}`)).data;
export const cancelOrder = async (id) => (await api.put(`/orders/${id}/cancel`)).data;
export const createPayment = async (payload) => (await api.post('/payments', payload)).data;
export const verifyRazorpayPayment = async (payload) => (await api.post('/payments/verify', payload)).data;
export const validateCoupon = async (code, orderAmount) => (await api.get(`/coupons/validate/${encodeURIComponent(code)}`, { params: { orderAmount } })).data;
export const addToCart = async (payload) => (await api.post('/cart', payload)).data;
export const updateCartItem = async (productId, payload) => (await api.put(`/cart/${productId}`, payload)).data;
export const removeFromCart = async (productId) => (await api.delete(`/cart/${productId}`)).data;
export const getWishlist = async () => (await api.get('/wishlist')).data;
export const addToWishlist = async (payload) => (await api.post('/wishlist', payload)).data;
export const removeFromWishlist = async (productId) => (await api.delete(`/wishlist/${productId}`)).data;
export const checkWishlist = async (productId) => (await api.get(`/wishlist/check/${productId}`)).data;

// Admin order APIs
export const getAdminOrders = async (params = {}) => (await api.get('/admin/orders', { params })).data;
export const getAdminOrderById = async (id) => (await api.get(`/admin/orders/${id}`)).data;
export const updateAdminOrderStatus = async (id, payload) => (await api.put(`/admin/orders/${id}/status`, payload)).data;

// Admin catalogue APIs


export const uploadAdminImages = async (files) => {
    const formData = new FormData();
    Array.from(files || []).forEach((file) => formData.append('images', file));
    const response = await api.post('/admin/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};

// Seller workspace APIs. Seller endpoints enforce ownership in the backend.
export const getSellerDashboard = async () => (await api.get('/seller/dashboard')).data;
export const getSellerProducts = async (params = {}) => (await api.get('/seller/products', { params })).data;
export const createSellerProduct = async (payload) => (await api.post('/seller/products', payload)).data;
export const updateSellerProduct = async (id, payload) => (await api.put(`/seller/products/${id}`, payload)).data;
export const deleteSellerProduct = async (id) => (await api.delete(`/seller/products/${id}`)).data;
export const restoreSellerProduct = async (id) => (await api.patch(`/seller/products/${id}/restore`)).data;
export const uploadSellerImages = async (files) => {
    const formData = new FormData();
    Array.from(files || []).forEach((file) => formData.append('images', file));
    const response = await api.post('/seller/products/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
};
export const getSellerOrders = async (params = {}) => (await api.get('/seller/orders', { params })).data;
export const updateSellerOrderStatus = async (id, payload) => (await api.patch(`/seller/orders/${id}/status`, payload)).data;

export const uploadAdminImage = async (file, type = 'products') => {
    const formData = new FormData();

    formData.append('image', file);

    const response = await api.post(
        `/admin/${type}/upload`,
        formData,
        {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        }
    );

    return response.data;
};

export const getAdminProducts = async (params = {}) => getAdminCollection('/admin/products', params);
export const createAdminProduct = async (payload) => (await api.post('/admin/products', payload)).data;
export const updateAdminProduct = async (id, payload) => (await api.put(`/admin/products/${id}`, payload)).data;
export const deleteAdminProduct = async (id) => (await api.delete(`/admin/products/${id}`)).data;
export const updateAdminProductStock = async (id, stock) => (await api.patch(`/admin/products/${id}/stock`, { stock })).data;
export const getAdminProductStats = async () => (await api.get('/admin/products/stats')).data;
export const getAdminCategories = async () => (await api.get('/admin/categories')).data;
export const createAdminCategory = async (payload) => (await api.post('/admin/categories', payload)).data;
export const updateAdminCategory = async (id, payload) => (await api.put(`/admin/categories/${id}`, payload)).data;
export const deleteAdminCategory = async (id) => (await api.delete(`/admin/categories/${id}`)).data;
export const getAdminBrands = async () => (await api.get('/admin/brands')).data;
export const createAdminBrand = async (payload) => (await api.post('/admin/brands', payload)).data;
export const updateAdminBrand = async (id, payload) => (await api.put(`/admin/brands/${id}`, payload)).data;
export const deleteAdminBrand = async (id) => (await api.delete(`/admin/brands/${id}`)).data;
export const getAdminReportSummary = async () => (await api.get('/admin/reports/summary')).data;
export const getAdminDashboard = async () => (await api.get('/admin/dashboard')).data;
export const getAdminUsers = async (params = {}) => getAdminCollection('/admin/users', params);
export const updateAdminUser = async (id, payload) => (await api.put(`/admin/users/${id}`, payload)).data;
export const deleteAdminUser = async (id) => (await api.delete(`/admin/users/${id}`)).data;
export const getAdminCustomers = async (params = {}) => getAdminCollection('/admin/customers', params);
export const updateAdminCustomerStatus = async (id, isBlocked) => (await api.patch(`/admin/customers/${id}/status`, { isBlocked })).data;
export const getAdminReviews = async () => (await api.get('/admin/reviews')).data;
export const updateAdminReviewStatus = async (id, status) => (await api.patch(`/admin/reviews/${id}/status`, { status })).data;
export const getAdminPayments = async () => (await api.get('/payments')).data;
export const getAdminCoupons = async () => (await api.get('/coupons')).data;
export const createAdminCoupon = async (payload) => (await api.post('/coupons', payload)).data;
export const updateAdminCoupon = async (id, payload) => (await api.put(`/coupons/${id}`, payload)).data;
export const deleteAdminCoupon = async (id) => (await api.delete(`/coupons/${id}`)).data;
export const getAdminCampaigns = async () => (await api.get('/admin/campaigns')).data;
export const createAdminCampaign = async (payload) => (await api.post('/admin/campaigns', payload)).data;
export const updateAdminCampaign = async (id, payload) => (await api.put(`/admin/campaigns/${id}`, payload)).data;
export const deleteAdminCampaign = async (id) => (await api.delete(`/admin/campaigns/${id}`)).data;
export const getAdminBanners = async () => (await api.get('/admin/banners')).data;
export const createAdminBanner = async (payload) => (await api.post('/admin/banners', payload)).data;
export const updateAdminBanner = async (id, payload) => (await api.put(`/admin/banners/${id}`, payload)).data;
export const deleteAdminBanner = async (id) => (await api.delete(`/admin/banners/${id}`)).data;

export default api;

// Customer return, refund and newsletter workflows
export const createReturnRequest = async (payload) => (await api.post('/workflows/returns', payload)).data;
export const getMyReturnRequests = async () => (await api.get('/workflows/returns/me')).data;
export const createRefundRequest = async (payload) => (await api.post('/workflows/refunds', payload)).data;
export const getMyRefundRequests = async () => (await api.get('/workflows/refunds/me')).data;
export const subscribeNewsletter = async (email) => (await api.post('/workflows/newsletter/subscribe', { email })).data;
export const unsubscribeNewsletter = async (email) => (await api.post('/workflows/newsletter/unsubscribe', { email })).data;

// Admin operational workflows
export const getAdminReturns = async () => (await api.get('/admin/returns')).data;
export const updateAdminReturn = async (id, payload) => (await api.patch(`/admin/returns/${id}`, payload)).data;
export const getAdminRefunds = async () => (await api.get('/admin/refunds')).data;
export const updateAdminRefund = async (id, payload) => (await api.patch(`/admin/refunds/${id}`, payload)).data;
export const getAdminAuditLogs = async (params = {}) => (await api.get('/admin/audit-logs', { params })).data;
export const getStoreSettings = async () => (await api.get('/admin/settings')).data;
export const updateStoreSettings = async (settings) => (await api.put('/admin/settings', { settings })).data;
export const getAdminNewsletter = async () => (await api.get('/admin/newsletter')).data;
export const deleteAdminNewsletter = async (id) => (await api.delete(`/admin/newsletter/${id}`)).data;
export const getAdminRolePermissions = async () => (await api.get('/admin/role-permissions')).data;
export const updateAdminRolePermissions = async (payload) => (await api.put('/admin/role-permissions', payload)).data;
export const getPublicStoreSettings = async () => (await api.get('/storefront/settings')).data;
export const getStorefrontBanners = async (config = {}) => (await api.get('/storefront/banners', config)).data;
export const googleLogin = async (credential) => (await api.post('/auth/google', { credential })).data;

export const getMyAdminPermissions = async () => (await api.get('/admin/my-permissions')).data;
export const sendAdminNewsletter = async (payload) => (await api.post('/admin/newsletter/send', payload)).data;
export const confirmNewsletterUnsubscribe = async (token) => (await api.post(`/workflows/newsletter/unsubscribe/${encodeURIComponent(token)}`)).data;
export const trackBannerEvent = async (id, event) => (await api.post(`/storefront/banners/${id}/events`, { event })).data;

export const createReview = async (payload) => (await api.post("/reviews", payload)).data;
export const getMyReviews = async () => (await api.get("/reviews/mine")).data;

export const getMyNotifications = async () => (await api.get('/notifications')).data;
export const markNotificationRead = async (id) => (await api.patch(`/notifications/${id}/read`)).data;
export const markAllNotificationsRead = async () => (await api.patch('/notifications/read-all')).data;
export const savePushSubscription = async (subscription) => (await api.post('/notifications/push-subscriptions', subscription)).data;


// Customer support console
export const getAdminCustomerSupportDetails = async (id) => (await api.get(`/admin/customers/${id}/support`)).data;
export const updateAdminCustomerDetails = async (id, payload) => (await api.put(`/admin/customers/${id}`, payload)).data;

export const createAdminRole = async (payload) => (await api.post('/admin/roles', payload)).data;
export const renameAdminRole = async (role, payload) => (await api.patch(`/admin/roles/${encodeURIComponent(role)}`, payload)).data;
export const deleteAdminRole = async (role) => (await api.delete(`/admin/roles/${encodeURIComponent(role)}`)).data;

export const importAdminProductsCsv = async (csv) => (await api.post('/admin/products/import.csv', csv, { headers: { 'Content-Type': 'text/csv' } })).data;
export const exportAdminProductsCsv = async () => (await api.get('/admin/products/export.csv', { responseType: 'blob' })).data;

export const importSellerProductsCsv = async (csv) => (await api.post('/seller/products/import.csv', csv, { headers: { 'Content-Type': 'text/csv' } })).data;

export const getSellerReviews = async (params = {}) => (await api.get('/seller/reviews', { params })).data;
export const replyToSellerReview = async (id, reply) => (await api.post(`/seller/reviews/${id}/reply`, { reply })).data;
export const reportSellerReview = async (id, reason) => (await api.post(`/seller/reviews/${id}/report`, { reason })).data;

// Customer product discovery and engagement
export const getProductQuestions = async (productId, params = {}) => (await api.get(`/engagement/products/${productId}/questions`, { params })).data;
export const askProductQuestion = async (productId, question) => (await api.post(`/engagement/products/${productId}/questions`, { question })).data;
export const createProductPriceAlert = async (productId, targetPrice) => (await api.post(`/engagement/products/${productId}/price-alert`, { targetPrice })).data;
export const getMyPriceAlerts = async () => (await api.get('/engagement/price-alerts/me')).data;
export const deleteMyPriceAlert = async (alertId) => (await api.delete(`/engagement/price-alerts/${alertId}`)).data;
export const getSellerProductQuestions = async (params = {}) => (await api.get('/engagement/seller/questions', { params })).data;
export const answerSellerProductQuestion = async (questionId, answer) => (await api.post(`/engagement/seller/questions/${questionId}/answer`, { answer })).data;
export const getAdminProductQuestions = async (params = {}) => (await api.get('/admin/questions', { params })).data;
export const moderateAdminProductQuestion = async (questionId, status) => (await api.patch(`/admin/questions/${questionId}`, { status })).data;

export const getAdminInventoryMovements = async (params = {}) => (await api.get('/admin/inventory/movements', { params })).data;
