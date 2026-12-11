
export const ADMIN_ROLES = [
    'superadmin',
    'admin',
    'product_manager',
    'order_manager',
    'support_staff',
    'marketing_manager',
];

export const ADMIN_NAVIGATION = [
    {
        title: 'OVERVIEW',
        items: [
            {
                label: 'Dashboard',
                href: '/admin',
                icon: 'LayoutDashboard',
                permission: 'dashboard',
            },
        ],
    },
    {
        title: 'STORE MANAGEMENT',
        items: [
            {
                label: 'Products',
                href: '/admin/products',
                icon: 'Package',
                permission: 'products',
            },
            {
                label: 'Categories',
                href: '/admin/categories',
                icon: 'Layers',
                permission: 'categories',
            },
            {
                label: 'Brands',
                href: '/admin/brands',
                icon: 'Tags',
                permission: 'brands',
            },
            {
                label: 'Inventory',
                href: '/admin/inventory',
                icon: 'Boxes',
                permission: 'inventory',
            },
        ],
    },
    {
        title: 'SALES',
        items: [
            {
                label: 'Orders',
                href: '/admin/orders',
                icon: 'ShoppingBag',
                permission: 'orders',
            },
            {
                label: 'Returns',
                href: '/admin/returns',
                icon: 'RotateCcw',
                permission: 'returns',
            },
            {
                label: 'Refunds',
                href: '/admin/refunds',
                icon: 'Wallet',
                permission: 'refunds',
            },
            {
                label: 'Payments',
                href: '/admin/payments',
                icon: 'CreditCard',
                permission: 'payments',
            },
        ],
    },
    {
        title: 'CUSTOMERS',
        items: [
            {
                label: 'Customers',
                href: '/admin/customers',
                icon: 'Users',
                permission: 'customers',
            },
            {
                label: 'Reviews',
                href: '/admin/reviews',
                icon: 'MessageSquare',
                permission: 'reviews',
            },
            { label: 'Product Q&A', href: '/admin/questions', icon: 'MessageSquare', permission: 'reviews' },
        ],
    },
    {
        title: 'MARKETING',
        items: [
            {
                label: 'Coupons',
                href: '/admin/coupons',
                icon: 'Ticket',
                permission: 'coupons',
            },
            {
                label: 'Campaigns',
                href: '/admin/campaigns',
                icon: 'Megaphone',
                permission: 'campaigns',
            },
            {
                label: 'Banners',
                href: '/admin/banners',
                icon: 'Image',
                permission: 'banners',
            },
            { label: 'Newsletter', href: '/admin/newsletter', icon: 'Mail', permission: 'newsletter' },
        ],
    },
    {
        title: 'ANALYTICS',
        items: [
            {
                label: 'Reports',
                href: '/admin/reports',
                icon: 'ChartNoAxesCombined',
                permission: 'reports',
            },
        ],
    },
    {
        title: 'ADMINISTRATION',
        items: [
            {
                label: 'Admin Users',
                href: '/admin/admin-users',
                icon: 'UserCog',
                permission: 'admin_users',
            },
            {
                label: 'Roles & Permissions',
                href: '/admin/roles',
                icon: 'ShieldCheck',
                permission: 'roles',
            },
            {
                label: 'Settings',
                href: '/admin/settings',
                icon: 'Settings',
                permission: 'settings',
            },
            {
                label: 'Activity Logs',
                href: '/admin/activity-logs',
                icon: 'History',
                permission: 'activity_logs',
            },
        ],
    },
];

// Permissions assigned to each role.
// Super Admin gets every permission.
export const ROLE_PERMISSIONS = {
    superadmin: ['*'],

    admin: [
        'dashboard',
        'products',
        'categories',
        'brands',
        'inventory',
        'orders',
        'returns',
        'refunds',
        'payments',
        'customers',
        'reviews',
        'coupons',
        'campaigns',
        'banners',
        'newsletter',
        'reports',
        'roles',
        'settings',
        'activity_logs',
    ],

    product_manager: [
        'dashboard',
        'products',
        'categories',
        'brands',
        'inventory',
    ],

    order_manager: [
        'dashboard',
        'orders',
        'returns',
        'refunds',
        'payments',
    ],

    support_staff: [
        'dashboard',
        'orders',
        'returns',
        'refunds',
        'customers',
        'reviews',
    ],

    marketing_manager: [
        'dashboard',
        'coupons',
        'campaigns',
        'banners',
        'newsletter',
        'reports',
    ],
};

export const normalizeRole = (role = '') => {
    const normalized = role.toLowerCase().trim().replace(/[-\s]+/g, '_');

    return normalized === 'super_admin'
        ? 'superadmin'
        : normalized;
};

export const hasPermission = (role, permission) => {
    const normalizedRole = normalizeRole(role);
    const permissions = ROLE_PERMISSIONS[normalizedRole] || [];

    return (
        permissions.includes('*') ||
        permissions.includes(permission)
    );
};
