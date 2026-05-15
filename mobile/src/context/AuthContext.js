import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const userStr = await SecureStore.getItemAsync('ramdas_user');
      const token = await SecureStore.getItemAsync('ramdas_token');
      if (userStr && token) {
        setUser(JSON.parse(userStr));
      }
    } catch (e) {}
    setLoading(false);
  };

  const login = async (token, userData) => {
    await SecureStore.setItemAsync('ramdas_token', token);
    await SecureStore.setItemAsync('ramdas_user', JSON.stringify(userData));
    setUser(userData);
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('ramdas_token');
    await SecureStore.deleteItemAsync('ramdas_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
