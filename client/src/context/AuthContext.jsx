import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('nexus_token'));
  const [user, setUser] = useState(() => {
    const cached = localStorage.getItem('nexus_user');
    if (cached) {
      try { return JSON.parse(cached); } catch {}
    }
    const guestUser = {
      id: 'guest_' + Math.random().toString(36).substring(2, 9),
      username: 'Player_' + Math.floor(1000 + Math.random() * 9000),
      avatar: 'cyber-ninja',
      theme: 'cyberpunk',
      isGuest: true,
      elo: 1200,
      level: 1,
      wins: 0,
      losses: 0,
      ties: 0,
      xp: 0,
      bio: 'Ready to battle!'
    };
    localStorage.setItem('nexus_user', JSON.stringify(guestUser));
    return guestUser;
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (token) {
      fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          if (data.user) {
            setUser(data.user);
            localStorage.setItem('nexus_user', JSON.stringify(data.user));
          } else {
            // Token expired or invalid
            logout();
          }
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (username, password) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to login');
    }
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('nexus_token', data.token);
    localStorage.setItem('nexus_user', JSON.stringify(data.user));
    if (data.user.theme) {
      localStorage.setItem('nexus_theme', data.user.theme);
    }
    return data.user;
  };

  const register = async ({ username, email, password, avatar, theme }) => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, avatar, theme })
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to register');
    }
    setToken(data.token);
    setUser(data.user);
    localStorage.setItem('nexus_token', data.token);
    localStorage.setItem('nexus_user', JSON.stringify(data.user));
    return data.user;
  };

  const updateProfile = async (updates) => {
    if (!token || user?.isGuest) {
      // Local guest profile update
      const updatedUser = { ...user, ...updates };
      setUser(updatedUser);
      localStorage.setItem('nexus_user', JSON.stringify(updatedUser));
      return updatedUser;
    }
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify(updates)
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to update profile');
    }
    if (data.token) {
      setToken(data.token);
      localStorage.setItem('nexus_token', data.token);
    }
    setUser(data.user);
    localStorage.setItem('nexus_user', JSON.stringify(data.user));
    return data.user;
  };

  const refreshUser = (updatedUserData) => {
    setUser(prev => {
      const next = { ...prev, ...updatedUserData };
      localStorage.setItem('nexus_user', JSON.stringify(next));
      return next;
    });
  };

  const logout = () => {
    setToken(null);
    const guestUser = {
      id: 'guest_' + Math.random().toString(36).substring(2, 9),
      username: 'Player_' + Math.floor(1000 + Math.random() * 9000),
      avatar: 'cyber-ninja',
      theme: 'cyberpunk',
      isGuest: true,
      elo: 1200,
      level: 1,
      wins: 0,
      losses: 0,
      ties: 0,
      xp: 0,
      bio: 'Ready to battle!'
    };
    setUser(guestUser);
    localStorage.removeItem('nexus_token');
    localStorage.setItem('nexus_user', JSON.stringify(guestUser));
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      loading,
      isAuthenticated: Boolean(token && !user?.isGuest),
      login,
      register,
      logout,
      updateProfile,
      refreshUser
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
