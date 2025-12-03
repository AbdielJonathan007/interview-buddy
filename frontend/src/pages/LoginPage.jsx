import React, { useState } from 'react';
import Turnstile from 'react-turnstile';
import { useUnifiedAuth } from '../auth/useUnifiedAuth';
import '../styles/LoginPage.css';

function LoginPage() {
  const auth = useUnifiedAuth();
  const [captchaValue, setCaptchaValue] = useState(null);

  // Redirect to Cognito login page
  const handleSignIn = () => {
    if (captchaValue) {
      auth.signinRedirect();
    }
  };

  // Redirect to logout
  const handleSignOut = () => {
    // Use the OIDC signout redirect provided by react-oidc-context so the library
    // performs the proper end session request to the provider.
    try {
      auth.signoutRedirect();
    } catch (err) {
      // Fallback: remove local user and redirect to homepage
      // This ensures the app doesn't remain in a logged-in state if the redirect fails.
      // eslint-disable-next-line no-console
      console.error('signoutRedirect failed', err);
      auth.removeUser();
      window.location.href = window.location.origin;
    }
  };

  // Google login via Cognito hosted UI (only works with real Cognito)
  const handleGoogleLogin = () => {
    if (!captchaValue) return;

    // Mock auth doesn't support identity providers, so just sign in normally
    if (typeof auth.signinRedirect === 'function') {
      try {
        auth.signinRedirect({ extraQueryParams: { identity_provider: 'Google' } });
      } catch (e) {
        // Fallback for mock auth
        auth.signinRedirect();
      }
    } else {
      auth.signinRedirect();
    }
  };

  const onTurnstileVerify = (token) => {
    setCaptchaValue(token);
  };

  if (auth.isLoading) {
    return <div className="login-container"><p>Loading...</p></div>;
  }

  if (auth.error) {
    return <div className="login-container"><p>Error: {auth.error.message}</p></div>;
  }

  // User is authenticated
  if (auth.isAuthenticated) {
    return (
      <div className="login-container">
        <div className="login-box">
          <h1>Welcome, {auth.user?.profile.email}</h1>
          <p>AI-Powered Interview Question Trainer</p>

          <div className="tokens">
            <p><strong>ID Token:</strong> {auth.user?.id_token}</p>
            <p><strong>Access Token:</strong> {auth.user?.access_token}</p>
            <p><strong>Refresh Token:</strong> {auth.user?.refresh_token}</p>
          </div>

          <button onClick={handleSignOut}>Sign Out</button>
        </div>
      </div>
    );
  }

  // User is not authenticated
  return (
    <div className="login-container">
      <div className="login-box">
        <h1>Interview Buddy</h1>
        <p>AI-Powered Interview Question Trainer</p>

        <div className="recaptcha-container" style={{ margin: '20px 0', display: 'flex', justifyContent: 'center' }}>
          <Turnstile
            sitekey={import.meta.env.VITE_TURNSTILE_SITE_KEY || "1x00000000000000000000AA"} // Test key
            onVerify={onTurnstileVerify}
          />
        </div>

        <button onClick={handleSignIn} disabled={!captchaValue}>Sign In with Email</button>
        <div className="divider">OR</div>
        <button className="google-btn" onClick={handleGoogleLogin} disabled={!captchaValue}>
          Sign In with Google
        </button>
      </div>
    </div>
  );
}

export default LoginPage;
