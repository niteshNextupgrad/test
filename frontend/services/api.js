
import axios from 'axios';

const baseURL = process.env.NEXT_PUBLIC_API_URL;

// Main Axios instance
const api = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Separate instance for refreshing tokens
const refreshApi = axios.create({
    baseURL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Prevent multiple simultaneous refresh requests
let refreshPromise = null;

// Response interceptor
api.interceptors.response.use(
    (response) => response,

    async (error) => {
        const originalRequest = error.config;

        if (!originalRequest || error.response?.status !== 401) {
            return Promise.reject(error);
        }

        // Don't retry the same request repeatedly
        if (originalRequest._retry) {
            return Promise.reject(error);
        }

        // Don't refresh for login, logout or refresh requests
        const excludedUrls = [
            '/auth/login',
            '/auth/logout',
            '/auth/refresh',
        ];

        if (excludedUrls.some((url) =>
            originalRequest.url?.includes(url)
        )) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            if (!refreshPromise) {
                refreshPromise = refreshApi
                    .post('/auth/refresh')
                    .finally(() => {
                        refreshPromise = null;
                    });
            }

            await refreshPromise;

            // Retry the original request with the new cookie
            return api(originalRequest);

        } catch (refreshError) {
            // Refresh failed: login is required
            if (typeof window !== 'undefined') {
                window.location.assign('/login');
            }

            return Promise.reject(refreshError);
        }
    }
);

// API functions
export const userLogin = async (payload) => {
    const res = await api.post('/auth/login', payload);
    return res.data;
};

export const userRegister = async (payload) => {
    const res = await api.post('/auth/register', payload);
    return res.data;
};

export const userLogout = async (payload) => {
    const res = await api.post('/auth/logout', payload);
    return res.data;
};

export const getprofileData = async () => {
    const res = await api.get('/auth/profile');
    return res.data;
};


export const getAddresses = async () => {
    const res = await api.get('/addresses');
    return res.data;
}

export const addNewAddress = async (payload) => {
    const res = await api.post('/addresses', payload);
    return res.data;
}

export const updateAddress = async (id, payload) => {
    const res = await api.put(`/addresses/${id}`, payload);
    return res.data;
}
export const deleteAddress = async (id) => {
    const res = await api.delete(`/addresses/${id}`);
    return res.data;
}

export const setDefaultAddress = async (id) => {
    const res = await api.put(`/addresses/${id}/default`);
    return res.data;
}


// ================= ADMIN ORDER APIs =================

// Get all admin orders with pagination and filters
export const getAdminOrders = async (params = {}) => {
    const res = await api.get('/admin/orders', { params });
    return res.data;
};

// Get single admin order
export const getAdminOrderById = async (id) => {
    const res = await api.get(`/admin/orders/${id}`);
    return res.data;
};

// Update admin order status
export const updateAdminOrderStatus = async (id, payload) => {
    const res = await api.put(
        `/admin/orders/${id}/status`,
        payload
    );

    return res.data;
};

export default api;
