# Stack Auth Setup for Neon Project: ep-shiny-resonance-aekjlcx5

This guide will help you provision Stack Auth for your Pokemon Card Maker application using your Neon database.

## Quick Setup

### Option 1: Automated Script (Recommended)

1. **Get your Neon API Key**:
   - Go to [Neon Console API Keys](https://console.neon.tech/app/settings/api-keys)
   - Click "Create API Key"
   - Copy the generated key

2. **Run the provisioning script**:
   ```bash
   node provision-stack-auth.js YOUR_NEON_API_KEY
   ```

   This script will:
   - Automatically get your project's branch ID
   - Provision Stack Auth integration
   - Update your `.env.local` file with credentials

### Option 2: Manual Setup

#### Step 1: Get Project Information

First, get your project's branch ID:

```bash
curl --request GET \
  --url 'https://console.neon.tech/api/v2/projects/ep-shiny-resonance-aekjlcx5/branches' \
  --header 'authorization: Bearer YOUR_NEON_API_KEY' \
  --header 'accept: application/json'
```

Look for the branch with `"default": true` and copy its `id`.

#### Step 2: Provision Stack Auth

```bash
curl --request POST \
  --url 'https://console.neon.tech/api/v2/projects/auth/create' \
  --header 'authorization: Bearer YOUR_NEON_API_KEY' \
  --header 'content-type: application/json' \
  --data '{
    "auth_provider": "stack",
    "project_id": "ep-shiny-resonance-aekjlcx5",
    "branch_id": "YOUR_BRANCH_ID_FROM_STEP_1",
    "database_name": "neondb",
    "role_name": "neondb_owner"
  }'
```

#### Step 3: Update Environment Variables

Copy the response values to your `.env.local` file:

```bash
# Stack Auth Configuration  
NEXT_PUBLIC_STACK_PROJECT_ID="auth_provider_project_id_from_response"
NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY="pub_client_key_from_response"
STACK_SECRET_SERVER_KEY="secret_server_key_from_response"
```

## Verification

### 1. Test Environment Variables

```bash
npm run dev
# In another terminal:
curl http://localhost:3000/api/test-env
```

You should see all Stack Auth variables populated.

### 2. Check Database Schema

Connect to your Neon database and verify the auth schema was created:

```sql
-- Check if the auth schema exists
SELECT schema_name FROM information_schema.schemata WHERE schema_name = 'neon_auth';

-- Check if the users sync table exists
SELECT table_name FROM information_schema.tables 
WHERE table_schema = 'neon_auth' AND table_name = 'users_sync';
```

### 3. Test Authentication Flow

Visit your application and test the authentication:
- Sign up flow
- Sign in flow
- User profile access

## Configuration Details

### Your Neon Project
- **Project ID**: `ep-shiny-resonance-aekjlcx5`
- **Database URL**: Already configured in your `.env.local`
- **Database Name**: `neondb`
- **Role**: `neondb_owner`

### Stack Auth Integration
- **Provider**: Stack Auth
- **Authentication Schema**: `neon_auth`
- **User Sync Table**: `users_sync`
- **API Base URL**: `https://api.stack-auth.com`

## Troubleshooting

### Common Issues

1. **API Key Issues**:
   - Ensure your API key has the correct permissions
   - Check that it's not expired
   - Verify you're using the correct project ID

2. **Branch ID Issues**:
   - Make sure you're using the default/main branch ID
   - Check that the branch exists and is active

3. **Environment Variable Issues**:
   - Restart your development server after updating `.env.local`
   - Check for typos in variable names
   - Ensure no trailing spaces in values

### Error Responses

- **401 Unauthorized**: Check your API key
- **404 Not Found**: Verify project ID and branch ID
- **409 Conflict**: Stack Auth may already be provisioned
- **422 Unprocessable Entity**: Check request data format

## Next Steps

After successful setup:

1. **Implement Authentication UI**:
   - Sign in/up components
   - Protected routes
   - User profile management

2. **Set Up Row-Level Security (RLS)**:
   ```sql
   -- Enable RLS on your tables
   ALTER TABLE cards ENABLE ROW LEVEL SECURITY;
   
   -- Create policies
   CREATE POLICY user_cards_policy ON cards
   FOR ALL USING (user_id = current_setting('app.current_user_id'));
   ```

3. **Configure Production Settings**:
   - Set up allowed redirect domains
   - Configure production environment variables
   - Set up monitoring and logging

## Support Resources

- [Neon Console](https://console.neon.tech/app/projects/ep-shiny-resonance-aekjlcx5)
- [Stack Auth Dashboard](https://app.stack-auth.com/)
- [Stack Auth Documentation](https://docs.stack-auth.com/)
- [Neon Auth Integration Guide](https://neon.com/docs/guides/neon-auth)
