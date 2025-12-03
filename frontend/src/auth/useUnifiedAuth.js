import { useContext } from 'react';
import { useAuth } from 'react-oidc-context';
import { MockAuthContext } from './MockAuthProvider';

// Unified auth hook that works with both Cognito and mock auth
// Tries to use the appropriate provider based on what's mounted
export function useUnifiedAuth() {
  // Try to use mock auth context first (if MockAuthProvider is mounted)
  const mockAuthContext = useContext(MockAuthContext);
  if (mockAuthContext) {
    return mockAuthContext;
  }
  
  // Otherwise, try to use Cognito auth (if AuthProvider is mounted)
  // This will throw if AuthProvider isn't mounted, which is expected
  return useAuth();
}

