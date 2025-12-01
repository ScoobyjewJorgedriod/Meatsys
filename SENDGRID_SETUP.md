# SendGrid Email Integration Setup

This guide helps you set up SendGrid for sending verification and notification emails in the Mercado Meat Shop application.

## Step 1: Create a SendGrid Account

1. Go to [SendGrid.com](https://sendgrid.com)
2. Sign up for a free account
3. Verify your email address

## Step 2: Get Your API Key

1. Log in to SendGrid dashboard
2. Navigate to **Settings > API Keys**
3. Click **Create API Key**
4. Give it a name like "Mercado Meat Shop"
5. Choose **Full Access** permissions
6. Copy the API Key

## Step 3: Verify Sender Email

1. Go to **Settings > Sender Authentication**
2. Click **Verify a Single Sender**
3. Enter your sender email (e.g., noreply@mercadomeatshop.com)
4. Check the email for verification link
5. Click the link to verify

## Step 4: Update Configuration in script.js

Open `c:\Users\iamlo\Meatsys\script.js` and find these lines (around line 1403):

```javascript
// SendGrid API configuration
const SENDGRID_API_KEY = 'SG.YOUR_API_KEY_HERE'; // Replace with your SendGrid API key
const SENDGRID_FROM_EMAIL = 'noreply@mercadomeatshop.com'; // Replace with your verified sender email
```

Replace with your actual values:
- Replace `SG.YOUR_API_KEY_HERE` with your SendGrid API Key
- Replace `noreply@mercadomeatshop.com` with your verified sender email

**Example:**
```javascript
const SENDGRID_API_KEY = 'SG.1234567890abcdefghijklmnop';
const SENDGRID_FROM_EMAIL = 'notifications@yourdomain.com';
```

## Step 5: Test Email Sending

1. Open the application in your browser
2. Try the "Notify Me" feature on an out-of-stock product
3. Enter your email address
4. Click "Send Verification"
5. Check your email for the verification code

## Email Templates Included

### 1. **Verification Email**
Sent when user requests notifications. Contains:
- Verification code (large, easy to copy)
- Expiration time (10 minutes)
- Security warning

### 2. **Stock Alert Email**
Sent when requested product is back in stock. Contains:
- Product name
- "Shop Now" button
- Link to the store

## Free SendGrid Limits

- **Free tier:** Up to 100 emails/day
- **Perfect for:** Testing and small applications
- **Scale up:** Upgrade plan for higher limits

## Troubleshooting

### Emails not sending?

1. **Check API Key**: Ensure you copied the full API key correctly
2. **Verify Sender Email**: Make sure the sender email is verified in SendGrid
3. **Check Console**: Open browser DevTools (F12) > Console for error messages
4. **SendGrid Dashboard**: Check Activity feed for delivery status

### Common Errors

| Error | Solution |
|-------|----------|
| `401 Unauthorized` | API key is invalid or incorrect |
| `403 Forbidden` | API key doesn't have email send permissions |
| `400 Bad Request` | Sender email is not verified |
| `Invalid email` | Email format is incorrect |

## Security Best Practices

1. **Never commit API keys** to version control
2. **Use environment variables** in production
3. **Rotate API keys** regularly
4. **Monitor SendGrid activity** for suspicious usage
5. **Enable IP whitelisting** if available

## Production Deployment

For production, use environment variables:

```javascript
// Instead of hardcoding:
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const SENDGRID_FROM_EMAIL = process.env.SENDGRID_FROM_EMAIL;
```

## Support

- SendGrid Support: https://support.sendgrid.com
- API Documentation: https://docs.sendgrid.com/api-reference
- Rate Limits: https://docs.sendgrid.com/ui/account-and-settings/mail-send-rate-limits
