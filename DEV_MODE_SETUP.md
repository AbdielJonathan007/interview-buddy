# Development Mode Setup (Skip Cognito Authentication)

This guide shows you how to bypass Cognito authentication and continue developing other features of your app.

## Quick Start

### Step 1: Enable Development Mode

Add this to your `frontend/.env` file:

```env
VITE_USE_MOCK_AUTH=true
```

That's it! The app will now use mock authentication instead of Cognito.

### Step 2: Start Your App

```bash
cd frontend
npm run dev
```

### Step 3: Test Mock Login

1. Open `http://localhost:3000`
2. Click "Sign In with Email" or "Sign In with Google"
3. You'll be automatically logged in as `dev@example.com`
4. No Cognito configuration needed!

## How It Works

When `VITE_USE_MOCK_AUTH=true`:
- ✅ No Cognito domain required
- ✅ No AWS configuration needed
- ✅ Instant login (no redirects)
- ✅ Works offline
- ✅ Same API interface as real Cognito

The mock auth provides:
- User email: `dev@example.com`
- Mock tokens (for API testing)
- Same React hooks interface (`useUnifiedAuth()`)

## Switching Back to Cognito

When you're ready to use real Cognito:

1. Remove or set `VITE_USE_MOCK_AUTH=false` in `.env`
2. Configure your Cognito settings:
   ```env
   VITE_COGNITO_AUTHORITY=https://your-pool-id.auth.us-east-1.amazoncognito.com
   VITE_COGNITO_CLIENT_ID=your-client-id
   ```
3. Restart your dev server

## What Gets Bypassed

- ❌ Cognito User Pool domain
- ❌ OIDC discovery endpoint
- ❌ Hosted UI redirects
- ❌ Token validation (mock tokens only)

## What Still Works

- ✅ All React components
- ✅ API calls (with mock tokens)
- ✅ UI/UX flows
- ✅ State management
- ✅ Everything except real authentication

## Mock User Details

- **Email:** `dev@example.com`
- **Name:** `Dev User`
- **ID Token:** `mock-id-token-dev-mode`
- **Access Token:** `mock-access-token-dev-mode`

These are stored in localStorage and persist across page refreshes.

## Troubleshooting

### App still tries to use Cognito

Make sure:
1. `.env` file has `VITE_USE_MOCK_AUTH=true`
2. Restart your dev server (`npm run dev`)
3. Check browser console for auth mode message

### Mock login not working

1. Clear browser localStorage
2. Refresh the page
3. Check browser console for errors

### Want to test with real users

Set `VITE_USE_MOCK_AUTH=false` and configure Cognito properly (see `COGNITO_FIX.md`).

## Next Steps

Now that authentication is bypassed, you can:

1. ✅ Work on UI/UX features
2. ✅ Test API integrations (backend can accept mock tokens)
3. ✅ Develop resume upload functionality
4. ✅ Build question generation features
5. ✅ Set up backend infrastructure
6. ⏳ Configure Cognito later when ready

## Files Modified

- `frontend/src/auth/MockAuthProvider.jsx` - Mock auth provider
- `frontend/src/auth/useUnifiedAuth.js` - Unified auth hook
- `frontend/src/App.jsx` - Auto-detects dev mode
- `frontend/src/pages/LoginPage.jsx` - Uses unified auth
- `frontend/src/pages/MainPage.jsx` - Uses unified auth

All changes are backward compatible - when Cognito is configured, it will automatically use real authentication.

