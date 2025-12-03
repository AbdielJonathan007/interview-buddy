import React from 'react';
import { AuthProvider } from 'react-oidc-context';
import { MockAuthProvider } from './auth/MockAuthProvider';
import { useUnifiedAuth } from './auth/useUnifiedAuth';
import LoginPage from './pages/LoginPage';
import MainPage from './pages/MainPage';
import './styles/App.css';

// Development mode: Set VITE_USE_MOCK_AUTH=true to bypass Cognito
const USE_MOCK_AUTH = import.meta.env.VITE_USE_MOCK_AUTH === 'true';

// OIDC configuration for Cognito (only used when not in dev mode)
const cognitoAuthority = import.meta.env.VITE_COGNITO_AUTHORITY;
const cognitoClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;

// Check if we should use mock auth
const shouldUseMockAuth = USE_MOCK_AUTH || !cognitoAuthority || !cognitoClientId;

if (shouldUseMockAuth && !USE_MOCK_AUTH) {
  console.warn(
    '⚠️ Cognito not configured. Using mock authentication for development.\n' +
    'Set VITE_USE_MOCK_AUTH=true in .env to explicitly enable dev mode.'
  );
}

const oidcConfig = cognitoAuthority && cognitoClientId ? {
  authority: cognitoAuthority,
  client_id: cognitoClientId,
  redirect_uri: window.location.origin + '/',
  post_logout_redirect_uri: window.location.origin + '/',
  response_type: 'code',
  scope: 'openid email profile',
  onSigninCallback: () => {
    window.history.replaceState({}, document.title, window.location.pathname);
  },
} : null;

function App() {
  // Use mock auth if explicitly enabled or if Cognito isn't configured
  if (shouldUseMockAuth) {
    if (USE_MOCK_AUTH) {
      console.log('🔧 Development mode: Using mock authentication (Cognito bypassed)');
    } else {
      console.log('🔧 Development mode: Cognito not configured, using mock authentication');
    }
    
    return (
      <MockAuthProvider>
        <AppContent />
      </MockAuthProvider>
    );
  }

  // Production mode: Use real Cognito
  console.log('✅ Production mode: Using Cognito authentication');
  return (
    <AuthProvider {...oidcConfig}>
      <AppContent />
    </AuthProvider>
  );
}

function AppContent() {
  // Use the unified auth hook that works with both providers
  const auth = useUnifiedAuth();

  if (auth.isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (auth.error) {
    return (
      <div className="loading">
        <p>Error: {auth.error.message}</p>
        {shouldUseMockAuth ? (
          <p style={{ marginTop: '10px', fontSize: '14px', color: '#666' }}>
            Using development mode with mock authentication
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="app">
      {!auth.isAuthenticated ? <LoginPage /> : <MainPage />}
    </div>
  );
}

export default App;
