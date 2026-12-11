import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dbConnect from './config/dbConfig.js';
import morgan from 'morgan';

import { apiLimiter } from './middleware/rateLimit.middleware.js';
import { errorHandler, notFound } from './middleware/error.middleware.js';

import authRoutes from './routes/auth.routes.js';
import categoryRoutes from './routes/category.routes.js';
import productRoutes from './routes/product.routes.js';
import cartRoutes from './routes/cart.routes.js';
import orderRoutes from './routes/order.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import addressRoutes from './routes/address.routes.js';
import reviewRoutes from './routes/review.routes.js';
import couponRoutes from './routes/coupon.routes.js';
import wishlistRoutes from './routes/wishlist.routes.js';
import adminRoutes from './routes/admin/index.js';
import sellerRoutes from './routes/seller.routes.js';
import contactRoutes from './routes/contact.routes.js';
import storefrontRoutes from './routes/storefront.routes.js';
import workflowRoutes from './routes/workflow.routes.js';
import productEngagementRoutes from './routes/product-engagement.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import { expireStaleOnlineOrders } from './controllers/order.controller.js';
import { auditTrail } from './middleware/audit.middleware.js';
import { enforceMaintenanceMode } from './middleware/maintenance.middleware.js';


const app = express();

// Behind nginx / a load balancer / Render / Railway set TRUST_PROXY=1 so rate limits
// and logs use the real visitor IP instead of the proxy's IP.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY) || process.env.TRUST_PROXY);
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});
morgan.token("datetime", () =>
  new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
  })
);

app.use(morgan(':datetime :method :url :status :response-time ms'));
// CORS Configuration
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// app.use(cors())

// Body Parsers
app.use(express.json({ verify: (req, _res, buffer) => { req.rawBody = Buffer.from(buffer); } }));
app.use(express.urlencoded({ extended: true }));

// Cookie Parser
app.use(cookieParser());

// General API Rate Limiter
app.use(apiLimiter);

app.use(auditTrail);
app.use(enforceMaintenanceMode);

// Health Check Route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Server is running'
    });
});

// Favicon Handler
app.get('/favicon.ico', (req, res) => {
    res.status(204).end();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/storefront', storefrontRoutes);
app.use('/api/workflows', workflowRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/engagement', productEngagementRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/seller', sellerRoutes);

// 404 Not Found Handler
app.use(notFound);

// Global Error Handler
app.use(errorHandler);

// Start Server
const PORT = process.env.PORT || 8000;

const startServer = async () => {
    try {
        const requiredEnvironment = ["MONGODB_URL", "JWT_ACCESS_SECRET", "JWT_REFRESH_SECRET", "JWT_RESET_SECRET"];
        const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key]);
        if (missingEnvironment.length) throw new Error(`Missing required environment variables: ${missingEnvironment.join(", ")}`);
        await dbConnect();
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });

        // Every 10 minutes release stock held by online orders that were never paid.
        const sweep = () => expireStaleOnlineOrders()
            .then((count) => { if (count) console.log(`Cancelled ${count} unpaid online order(s)`); })
            .catch((error) => console.error('Unpaid order cleanup failed:', error.message));
        setTimeout(sweep, 60 * 1000).unref();
        setInterval(sweep, 10 * 60 * 1000).unref();

    } catch (error) {
        console.error('Failed to start server:', error.message);
        process.exit(1);
    }
};

startServer();