import nodemailer from 'nodemailer';

// Create transporter - will use environment variables
let transporter;

const initTransporter = () => {
  if (!transporter) {
    const transporterConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT) || 587,
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || 'test@example.com',
        pass: process.env.SMTP_PASS || 'test_password',
      },
    };

    transporter = nodemailer.createTransport(transporterConfig);
  }
  return transporter;
};

// Send password reset email
export const sendPasswordResetEmail = async (email, resetToken, name) => {
  try {
    const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/auth/reset-password/${resetToken}`;

    await initTransporter().sendMail({
      from: `"ECommerce" <${process.env.SMTP_USER || 'no-reply@ecommerce.com'}>`,
      to: email,
      subject: 'Password Reset Link - ECommerce',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Password Reset</h2>
          <p>Hello ${name},</p>
          <p>We received a request to reset your password. Click the button below to create a new password:</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" style="background: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold;">
              Reset Password
            </a>
          </div>
          <p>This link will expire in 10 minutes for security reasons.</p>
          <p>If you didn't request this password reset, you can safely ignore this email.</p>
          <p>Best regards,<br/>The ECommerce Team</p>
        </div>
      `,
    });

    console.log(`Password reset email sent to: ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending password reset email:', error);
    return { success: false, message: error.message };
  }
};

// Send welcome email (after registration)
export const sendWelcomeEmail = async (email, name) => {
  try {
    await initTransporter().sendMail({
      from: `"ECommerce" <${process.env.SMTP_USER || 'no-reply@ecommerce.com'}>`,
      to: email,
      subject: 'Welcome to ECommerce!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Welcome to ECommerce!</h2>
          <p>Hello ${name},</p>
          <p>Thank you for registering with us. We're excited to have you on board.</p>
          <p>You can now start shopping our wide range of products.</p>
          <ul>
            <li>Browse thousands of products</li>
            <li>Add items to your cart</li>
            <li>Checkout securely</li>
            <li>Track your orders</li>
          </ul>
          <p>If you have any questions, our support team is here to help.</p>
          <br/>
          <p>Best regards,<br/>The ECommerce Team</p>
        </div>
      `,
    });

    console.log(`Welcome email sent to: ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending welcome email:', error);
    return { success: false, message: error.message };
  }
};

// Send order confirmation email
export const sendOrderConfirmationEmail = async (email, orderId, totalAmount, itemsCount) => {
  try {
    await initTransporter().sendMail({
      from: `"ECommerce" <${process.env.SMTP_USER || 'no-reply@ecommerce.com'}>`,
      to: email,
      subject: 'Order Confirmation - ECommerce',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #333;">Order Confirmation</h2>
          <p>Thank you for your order! Your order has been received successfully.</p>
          <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Order ID:</strong> #{orderId}</p>
            <p><strong>Total Amount:</strong> $${totalAmount}</p>
            <p><strong>Items Ordered:</strong> ${itemsCount}</p>
          </div>
          <p>We'll process your order and send you shipping updates at every stage.</p>
          <p>If you have any questions, please contact our support team.</p>
          <br/>
          <p>Best regards,<br/>The ECommerce Team</p>
        </div>
      `,
    });

    console.log(`Order confirmation email sent to: ${email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending order confirmation email:', error);
    return { success: false, message: error.message };
  }
};

export default { sendPasswordResetEmail, sendWelcomeEmail, sendOrderConfirmationEmail };