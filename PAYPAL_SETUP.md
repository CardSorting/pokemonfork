# PayPal Integration Setup

This guide explains how to set up PayPal integration for the marketplace and credit purchase system.

## Environment Variables Required

Add these environment variables to your `.env.local` or `.env` file:

```bash
# PayPal Configuration
# For development, use PayPal Sandbox credentials
# For production, use live PayPal credentials
NEXT_PUBLIC_PAYPAL_CLIENT_ID="your_paypal_client_id"
PAYPAL_CLIENT_ID="your_paypal_client_id" 
PAYPAL_CLIENT_SECRET="your_paypal_client_secret"

# Admin Configuration
ADMIN_EMAIL="willcruzdesigner@gmail.com"
ADMIN_USER_ID="eba02976-5458-4ca9-843d-8a5d4a9ad8d0"
NEXT_PUBLIC_ADMIN_EMAIL="willcruzdesigner@gmail.com"
NEXT_PUBLIC_ADMIN_USER_ID="eba02976-5458-4ca9-843d-8a5d4a9ad8d0"
```

## PayPal Developer Account Setup

1. Go to [PayPal Developer Dashboard](https://developer.paypal.com/)
2. Sign in with your PayPal account
3. Create a new application:
   - For development: Select "Sandbox"
   - For production: Select "Live"
4. Copy the Client ID and Client Secret
5. Add your return URLs (adjust the domain for your deployment):
   - Return URL: `https://yourdomain.com/marketplace?payment=success`
   - Cancel URL: `https://yourdomain.com/marketplace?payment=cancelled`
6. Enable PayPal Payouts for automatic seller withdrawals:
   - In your PayPal app settings, enable "Payouts" capability
   - This allows the admin system to automatically send money to sellers

## Features Implemented

### Marketplace with USD Pricing
- Marketplace now displays prices in USD instead of credits
- PayPal checkout integration for purchasing cards
- Secure payment processing with order verification

### Credit Purchase System
- Multiple credit packages with bonus credits for bulk purchases
- PayPal integration for credit purchases
- Automatic credit balance updates after successful payment
- Clickable credits chip in header that takes users to purchase page

### Database Changes
- Added `price_usd` column to `marketplace_listings` table
- Added `paypal_transactions` table to track all PayPal payments
- Added `seller_balances` table to track seller earnings
- Added `seller_transactions` table for seller financial history
- Added `withdrawal_requests` table for withdrawal management
- Maintains backward compatibility with existing credit system for boosters

## Credit Pricing Structure

- **Conversion Rate**: 1 credit = $0.01 (100 credits = $1.00)
- **Booster Packs**: Cost 38 credits each (38 cents)
- **AI Generation**: Cost 25 credits each (25 cents)
- **Credit Packages**:
  - Starter Pack: 800 credits + 0 bonus = $8.00
  - Value Pack: 2000 credits + 200 bonus = $18.00 (most popular)
  - Premium Pack: 4000 credits + 600 bonus = $32.00 
  - Mega Pack: 8000 credits + 1600 bonus = $60.00

## API Endpoints

### PayPal Marketplace Purchase
- `POST /api/paypal/create-order` - Create PayPal order for marketplace item
- `POST /api/paypal/capture-order` - Capture payment and transfer ownership

### PayPal Credit Purchase  
- `POST /api/paypal/create-credit-order` - Create PayPal order for credit package
- `POST /api/paypal/capture-credit-order` - Capture payment and add credits

### Seller Balance Management
- `GET /api/seller/balance` - Get seller balance and transaction history
- `POST /api/seller/withdraw` - Create withdrawal request
- `GET /api/seller/withdraw` - Get withdrawal history

### Admin Withdrawal Management
- `GET /api/admin/withdrawals` - Get all withdrawal requests (admin only)
- `POST /api/admin/withdrawals/review` - Approve/reject withdrawals (admin only)

## Testing

1. Use PayPal Sandbox for development testing
2. Create test buyer accounts in PayPal Sandbox
3. Test both marketplace purchases and credit purchases
4. Verify database transactions are created correctly
5. Test error handling for failed payments

## Security Features

- Order verification before payment capture
- Atomic database transactions
- Price validation to prevent tampering
- Secure PayPal webhook handling
- Proper error handling and rollback

## Admin Dashboard

### Access Control
The admin dashboard is located at `/admin` and requires admin privileges. Admin access is determined by environment variables:

**Environment Variables Required:**
```bash
# Admin Configuration
ADMIN_EMAIL="your-admin-email@example.com"
ADMIN_USER_ID="your-admin-user-id"
NEXT_PUBLIC_ADMIN_EMAIL="your-admin-email@example.com"  # For client-side components
NEXT_PUBLIC_ADMIN_USER_ID="your-admin-user-id"          # For client-side components
```

**Current Admin Credentials:**
- Email address: `willcruzdesigner@gmail.com`
- User ID: `eba02976-5458-4ca9-843d-8a5d4a9ad8d0`

**To change admin access**, update the environment variables in your `.env.local` or `.env` file.

### Withdrawal Management (`/admin/withdrawals`)
- View all withdrawal requests with status filtering
- Approve withdrawals (triggers automatic PayPal payout)
- Reject withdrawals (returns funds to seller balance)
- Track PayPal payout IDs and processing status
- Add admin notes to withdrawal decisions

### Automatic Payout Process
1. **Seller Request**: Seller requests withdrawal via dashboard
2. **Admin Review**: Admin reviews request in admin dashboard
3. **Approval**: Admin clicks "Approve" → triggers PayPal payout API
4. **PayPal Processing**: PayPal automatically sends money to seller's email
5. **Completion**: Status updated to "completed" with payout ID

### Security Features
- Admin-only routes with authentication checks
- Atomic database transactions for financial operations
- PayPal payout failure handling with automatic rollback
- Comprehensive audit trail of all actions

## Migration Notes

- Existing marketplace listings have been migrated to include USD pricing
- Credit system remains unchanged for booster functionality
- All prices are displayed in USD in the frontend
- Backend maintains both credit and USD values for compatibility
- Seller earnings are now tracked in USD with automatic payout system
