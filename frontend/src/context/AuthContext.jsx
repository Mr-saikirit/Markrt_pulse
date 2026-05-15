import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

const DEFAULT_BALANCE = 100000; // ₹1,00,000 starting balance

export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);
  const [balance, setBalance] = useState(DEFAULT_BALANCE);
  const [loading, setLoading] = useState(true);

  // Load user + balance from localStorage on startup
  useEffect(() => {
    const stored = localStorage.getItem('marketpulse_user');
    const token  = localStorage.getItem('marketpulse_token');
    if (stored && token) {
      const userData = JSON.parse(stored);
      setUser(userData);
      // Load balance keyed to this user's email
      const savedBalance = localStorage.getItem(`mp_balance_${userData.email}`);
      setBalance(savedBalance !== null ? parseFloat(savedBalance) : DEFAULT_BALANCE);
    }
    setLoading(false);
  }, []);

  const login = (token, userData) => {
    localStorage.setItem('marketpulse_token', token);
    localStorage.setItem('marketpulse_user', JSON.stringify(userData));
    setUser(userData);
    // Load this user's balance
    const savedBalance = localStorage.getItem(`mp_balance_${userData.email}`);
    setBalance(savedBalance !== null ? parseFloat(savedBalance) : DEFAULT_BALANCE);
  };

  const logout = () => {
    localStorage.removeItem('marketpulse_token');
    localStorage.removeItem('marketpulse_user');
    setUser(null);
    setBalance(DEFAULT_BALANCE);
  };

  // Save balance to localStorage whenever it changes
  const _saveBalance = (email, amount) => {
    localStorage.setItem(`mp_balance_${email}`, amount.toString());
  };

  // Add money to balance (deposits)
  const addBalance = (amount) => {
    if (!user) return;
    const newBalance = balance + amount;
    setBalance(newBalance);
    _saveBalance(user.email, newBalance);
  };

  // Deduct money when buying stocks — returns false if insufficient funds
  const deductBalance = (amount) => {
    if (!user) return false;
    if (balance < amount) return false; // insufficient funds
    const newBalance = balance - amount;
    setBalance(newBalance);
    _saveBalance(user.email, newBalance);
    return true;
  };

  // Refund money when selling stocks
  const refundBalance = (amount) => {
    if (!user) return;
    const newBalance = balance + amount;
    setBalance(newBalance);
    _saveBalance(user.email, newBalance);
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      isAdmin: user?.role === 'admin',
      balance,
      addBalance,
      deductBalance,
      refundBalance,
      login,
      logout,
    }}>
      {!loading && children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);