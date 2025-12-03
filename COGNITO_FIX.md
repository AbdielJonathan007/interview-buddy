# Cognito Authentication Fix Guide

## Quick Fix Summary

Your React SPA is trying to use a custom domain (`abdielcloud.live`) that isn't configured yet. **Use the default Cognito domain instead** until you complete the custom domain setup.

## Immediate Fix (5 minutes)

### Step 1: Update Your `.env` File

In `frontend/.env`, change:

```env
# ❌ WRONG - Custom domain not configured yet
VITE_COGNITO_DOMAIN=https://abdielcloud.live

# ✅ CORRECT - Use default Cognito domain
# Note: Domain uses hyphens (not underscores) even though user pool ID has underscore
VITE_COGNITO_AUTHORITY=https://us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com
VITE_COGNITO_CLIENT_ID=760oqbhkd2salk0jpablmee36c
```

**Important Notes:**
- Use `VITE_COGNITO_AUTHORITY` (not `VITE_COGNITO_DOMAIN`)
- The domain format is: `https://<user-pool-id>.auth.<region>.amazoncognito.com`
- AWS converts underscores to hyphens in the domain URL
- Your user pool ID is `us-east-1_9kLcrQr3x` (with underscore), but the domain uses hyphens: `us-east-1-9klcrqr3x`

### Step 2: Verify Your Cognito Domain

1. Go to [AWS Cognito Console](https://console.aws.amazon.com/cognito/)
2. Select **User Pools** → `us-east-1_9kLcrQr3x`
3. Click **App domains** in the left sidebar
4. You should see: `us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com`
   - Note: In the console it shows with hyphens, but in the URL use underscores

### Step 3: Configure App Client Settings

**Critical:** You must configure callback URLs in Cognito Console:

1. Go to **App clients and analytics** → Select your app client (`760oqbhkd2salk0jpablmee36c`)
2. Click **Edit**
3. Under **Hosted UI settings**, configure:

   **Callback URLs** (add both):
   ```
   http://localhost:3000
   http://localhost:3000/
   ```

   **Sign out URLs**:
   ```
   http://localhost:3000
   http://localhost:3000/
   ```

   **Allowed OAuth flows**:
   - ✅ Authorization code grant
   - ✅ Implicit grant (optional, for compatibility)
   - ✅ Refresh token grant

   **Allowed OAuth scopes**:
   - ✅ openid
   - ✅ email
   - ✅ profile

   **Allowed CORS origins**:
   ```
   http://localhost:3000
   ```

4. Click **Save changes**

### Step 4: Test the Configuration

```bash
# Test OIDC discovery endpoint
curl https://us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com/.well-known/openid-configuration
```

You should get JSON with OIDC metadata. If you get 404, wait 30 seconds after saving Cognito settings and try again.

### Step 5: Test Local Login

```bash
cd frontend
npm run dev
```

1. Open `http://localhost:3000`
2. Click "Sign In"
3. Should redirect to Cognito hosted UI
4. After login, should redirect back with tokens

## Environment Variables Reference

### For Local Development

```env
VITE_COGNITO_AUTHORITY=https://us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com
VITE_COGNITO_CLIENT_ID=760oqbhkd2salk0jpablmee36c
```

### For Production (After Custom Domain Setup)

```env
VITE_COGNITO_AUTHORITY=https://auth.abdielcloud.live
VITE_COGNITO_CLIENT_ID=760oqbhkd2salk0jpablmee36c
```

## Common Errors & Solutions

### Error: `ERR_NAME_NOT_RESOLVED`

**Cause:** Using a custom domain that isn't configured or wrong domain format.

**Fix:** 
- Use the default Cognito domain: `https://us-east-1_9kLcrQr3x.auth.us-east-1.amazoncognito.com`
- Check for typos (underscore vs hyphen, capital letters)

### Error: `CORS policy: No 'Access-Control-Allow-Origin' header`

**Cause:** Your origin (`http://localhost:3000`) isn't in Cognito's allowed CORS origins.

**Fix:**
1. Go to Cognito Console → App clients → Edit
2. Add `http://localhost:3000` to **Allowed CORS origins**
3. Save and wait 30 seconds

### Error: `/.well-known/openid-configuration 404 Not Found`

**Cause:** Callback URLs not configured in Cognito.

**Fix:**
1. Go to Cognito Console → App clients → Edit
2. Add callback URLs: `http://localhost:3000` and `http://localhost:3000/`
3. Save changes
4. Wait 30 seconds and retry

### Error: `redirect_uri_mismatch`

**Cause:** Your app's redirect URI doesn't match Cognito's callback URLs.

**Fix:**
- If app runs on `http://localhost:3000`, callback URL must be `http://localhost:3000`
- If app runs on `https://yourdomain.com`, callback URL must be `https://yourdomain.com`
- Make sure both with and without trailing slash are added

## Custom Domain Setup (For Later)

Once you want to use `auth.abdielcloud.live`:

### Prerequisites
- ✅ Domain registered (`abdielcloud.live`)
- ⏳ ACM certificate in **us-east-1** region
- ⏳ DNS access to your registrar

### Step 1: Request ACM Certificate

1. Go to [AWS Certificate Manager](https://console.aws.amazon.com/acm/) → **US East (N. Virginia)**
2. Click **Request certificate**
3. Enter domain: `auth.abdielcloud.live`
4. Choose **DNS validation**
5. Add the CNAME record to your DNS provider
6. Wait for validation (5-15 minutes)

### Step 2: Create Cognito Custom Domain

1. Go to Cognito → User Pools → `us-east-1_9kLcrQr3x`
2. Click **App domains** → **Create custom domain**
3. Enter: `auth.abdielcloud.live`
4. Select your ACM certificate
5. Click **Create domain**
6. Wait for status: **Active**

### Step 3: Update DNS

AWS will provide a CloudFront domain. Add a CNAME record:

```
Type: CNAME
Name: auth.abdielcloud.live
Value: <cloudfront-domain-from-cognito>
```

### Step 4: Update Environment Variables

```env
VITE_COGNITO_AUTHORITY=https://auth.abdielcloud.live
VITE_COGNITO_CLIENT_ID=760oqbhkd2salk0jpablmee36c
```

### Step 5: Update Cognito Callback URLs

Add your production domain to callback URLs:
```
https://yourdomain.com
https://yourdomain.com/
```

## Code Changes Made

1. ✅ Fixed `MainPage.jsx` to use `auth.signoutRedirect()` instead of manual logout URL
2. ✅ Added environment variable validation in `App.jsx`
3. ✅ Created `.env.example` with correct configuration

## Testing Checklist

- [ ] `.env` file has `VITE_COGNITO_AUTHORITY` (not `VITE_COGNITO_DOMAIN`)
- [ ] Cognito callback URLs include `http://localhost:3000` and `http://localhost:3000/`
- [ ] CORS origins include `http://localhost:3000`
- [ ] OAuth flows enabled: Authorization code grant, Refresh token grant
- [ ] OAuth scopes enabled: openid, email, profile
- [ ] `curl` test to `/.well-known/openid-configuration` returns JSON
- [ ] Local login flow works end-to-end

## Next Steps

1. ✅ Fix `.env` file with correct `VITE_COGNITO_AUTHORITY`
2. ✅ Configure Cognito App Client settings
3. ✅ Test local login
4. ⏳ Deploy frontend to production
5. ⏳ Set up custom domain (optional)
6. ⏳ Update production callback URLs

