import React, { createContext, useContext, useState, useEffect } from 'react';

// Mock auth context for development when Cognito isn't configured
export const MockAuthContext = createContext(null);

export const MockAuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading
    setTimeout(() => {
      // Check if user was previously "logged in" (stored in localStorage)
      const mockUser = localStorage.getItem('mockAuthUser');
      if (mockUser) {
        setUser(JSON.parse(mockUser));
      }
      setIsLoading(false);
    }, 500);
  }, []);

  const signinRedirect = () => {
    // Mock login - just set a fake user
    const mockUser = {
      profile: {
        email: 'dev@example.com',
        name: 'Dev User',
        sub: 'mock-user-id-123',
      },
      id_token: 'mock-id-token-dev-mode',
      access_token: 'mock-access-token-dev-mode',
      refresh_token: 'mock-refresh-token-dev-mode',
    };
    setUser(mockUser);
    localStorage.setItem('mockAuthUser', JSON.stringify(mockUser));
  };

  const signoutRedirect = () => {
    setUser(null);
    localStorage.removeItem('mockAuthUser');
  };

  const removeUser = () => {
    setUser(null);
    localStorage.removeItem('mockAuthUser');
  };

  const value = {
    user,
    isLoading,
    isAuthenticated: !!user,
    error: null,
    signinRedirect,
    signoutRedirect,
    removeUser,
  };

  return (
    <MockAuthContext.Provider value={value}>
      {children}
    </MockAuthContext.Provider>
  );
};

export const useMockAuth = () => {
  const context = useContext(MockAuthContext);
  if (!context) {
    throw new Error('useMockAuth must be used within MockAuthProvider');
  }
  return context;
};

