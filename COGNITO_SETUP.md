# Cognito OIDC Setup for Local & Production

This guide fixes the `ERR_NAME_NOT_RESOLVED` and `.well-known/openid-configuration 404` errors.

## Problem

- **react-oidc-context** uses **OIDC Authority** (user pool domain) for discovery
- Your App Client callback URLs weren't configured in AWS Cognito Console
- CORS origins weren't whitelisted
- Without these, the OIDC discovery endpoint fails

## Solution: Configure Cognito in AWS Console (5 minutes)

### Step 1: Get Your Default Domain
AWS automatically creates a default domain for your user pool. Find it:

1. Go to **AWS Cognito Console** → **User Pools** → `us-east-1_9kLcrQr3x`
2. Click **App domains** (left sidebar)
3. You should see a domain like: `us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com`

**This is your OIDC Authority.** It works immediately—no setup needed.

> ✅ This is already set in `.env` as `VITE_COGNITO_AUTHORITY=https://us-east-1-9kLcrQr3x.auth.us-east-1.amazoncognito.com`

### Step 2: Configure App Client Callback URLs
nslookup us-east-1-9kLcrQr3x.auth.us-east-1.amazoncognito.com
# or (if dig installed)
dig +short us-east-1-9kLcrQr3x.auth.us-east-1.amazoncognito.com
1. Go to **Cognito Console** → **User Pools** → `us-east-1_9kLcrQr3x`
2. Click **App clients and analytics** (left sidebar)
3. Select your app client: `760oqbhkd2salk0jpablmee36c`
4. Click **Edit**

Scroll down to **Authentication Flows Configuration** or **Allowed OAuth Flows**:

**For Local Development:**
- Enable: `Authorization code grant` ✓
- Enable: `Implicit grant` ✓
- Enable: `Refresh token grant` ✓
- Enable: `ALLOW_USER_PASSWORD_AUTH` (optional, for testing)

**Callback URLs (MUST include both):**
```
http://localhost:3000
http://localhost:3000/
```

**Sign out URLs (post logout redirect):**
```
http://localhost:3000
http://localhost:3000/
```

**Allowed CORS origins:**
```
http://localhost:3000
```

5. Click **Save changes**

### Step 3: Test OIDC Discovery Locally

After saving, test that the OIDC endpoint is accessible:

```bash
curl https://us-east-1-9klcrqr3x.auth.us-east-1.amazoncognito.com/.well-known/openid-configuration
```

Should return JSON with OIDC metadata (issuer, authorization_endpoint, token_endpoint, etc.).

### Step 4: Test Local Login Flow

```bash
cd frontend
npm run dev
```

1. Open browser → `http://localhost:3000`
2. Click **Sign In** button
3. Should redirect to Cognito hosted UI
4. Sign in or create account
5. Should redirect back to `http://localhost:3000` with auth tokens

If successful, you'll see ID/Access/Refresh tokens in the UI.

---

## (OPTIONAL) Custom Domain Setup

You attempted `abdielcloud.live`. To complete custom domain setup:

### Prerequisites
- Registered domain (abdielcloud.live) ✓ you have this
- AWS ACM certificate in **us-east-1** (required for Cognito custom domain)
- DNS access to your registrar

### Step 1: Create ACM Certificate for Custom Domain

1. Go to **AWS Certificate Manager (ACM)** → **US East (N. Virginia)** region
2. Click **Request certificate**
3. Enter domain: `auth.abdielcloud.live`
4. Choose **DNS validation**
5. AWS will provide a DNS record to add to your registrar
6. Add the CNAME record to your registrar (GoDaddy, Namecheap, etc.)
7. Wait for validation (usually 5-15 minutes)

### Step 2: Create Cognito Custom Domain

1. Go to **Cognito** → **User Pools** → `us-east-1_9kLcrQr3x`
2. Click **App domains**
3. Click **Create custom domain**
4. Enter domain name: `auth.abdielcloud.live` (must match ACM cert)
5. Select the ACM certificate you created
6. Click **Create domain**
7. Wait for status to show "Active"

### Step 3: Update .env

Once custom domain is active:

```env
VITE_COGNITO_AUTHORITY=https://auth.abdielcloud.live
```

### Step 4: Update Cognito Callback URLs

Go back to **App clients and analytics** → App client settings and update:

**Callback URLs (for production):**
```
https://yourdomain.com
https://yourdomain.com/
```

**Sign out URLs:**
```
https://yourdomain.com
https://yourdomain.com/
```

**Allowed CORS origins:**
```
https://yourdomain.com
```

---

## Troubleshooting

### `.well-known/openid-configuration` still returns 404

**Cause:** Callback URLs not saved in Cognito Console.

**Fix:** 
1. Go to Cognito → App clients → Edit
2. Verify callback URLs include `http://localhost:3000` or production domain
3. Click **Save changes** again
4. Wait 30 seconds and retry curl command

### CORS error when accessing Cognito domain

**Cause:** CORS origins not whitelisted.

**Fix:**
1. Go to Cognito → App clients → Edit
2. Scroll to **Allowed CORS origins**
3. Add `http://localhost:3000` (for dev) or your production domain
4. Click **Save changes**

### redirect_uri_mismatch error at login

**Cause:** Your app's redirect URL doesn't match Cognito's callback URLs.

**Fix:**
- App is at `http://localhost:3000` → Callback URL must be `http://localhost:3000`
- App is at `https://yourdomain.com` → Callback URL must be `https://yourdomain.com`

### Tokens not appearing after login

**Cause:** Token types might not be enabled.

**Fix:**
1. Go to Cognito → App clients → Edit
2. Scroll to **Token validity period**
3. Set reasonable values (default 1 hour is fine)
4. Enable **ID Token**, **Access Token**, **Refresh Token**
5. Click **Save changes**

---

## Next Steps

After testing local login ✓:

1. Set up backend API endpoints (Lambda + API Gateway)
2. Test full flow: login → call backend API with token → receive questions
3. Deploy frontend to S3 + CloudFront
4. Deploy Lambda functions to AWS
5. Deploy RDS PostgreSQL
6. Test production flow

## Files Modified

- `frontend/.env` - Updated `VITE_COGNITO_AUTHORITY` (was `VITE_COGNITO_DOMAIN`)
- `frontend/src/App.jsx` - Updated to use `VITE_COGNITO_AUTHORITY`
