
























import { createContext, useContext, useState } from 'react';
import { managementAuthAPI } from '../services/apiService';

// ==========================================
// ১. অথেনটিকেশন কন্টেক্সট (AuthContext)
// ==========================================
export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('userInfo');
      const userData = savedUser ? JSON.parse(savedUser) : null;
      const managementToken = userData?.token
        || userData?.access_token
        || localStorage.getItem('managementToken');

      if (userData?.role === 'admin' && !managementToken) {
        localStorage.removeItem('userInfo');
        localStorage.removeItem('managementToken');
        return null;
      }

      return userData;
    } catch (error) {
      console.error('Saved user could not be restored:', error);
      return null;
    }
  });
  const [loading, setLoading] = useState(false);
  const isAuthInitialized = true;

  const persistUser = (userData) => {
    if (userData) {
      localStorage.setItem('userInfo', JSON.stringify(userData));
      if (userData.role === 'admin' && userData.token) {
        localStorage.setItem('managementToken', userData.token);
      } else {
        localStorage.removeItem('managementToken');
      }
    } else {
      localStorage.removeItem('userInfo');
      localStorage.removeItem('managementToken');
    }
    setUser(userData);
  };

  // মক লগইন সিস্টেম (ডেভ সুইচারের জন্য)
  const persistManagementLogin = (data) => {
    if (data?.user?.role !== 'admin' || !data?.access_token) {
      throw new Error('Management login response was incomplete.');
    }

    const managementUser = {
      ...data.user,
      token: data.access_token,
      profilePic: data.user.profilePic || 'https://images.unsplash.com/photo-1519345182560-3f2917c472ef?auto=format&fit=crop&w=100&q=80',
    };

    persistUser(managementUser);
    return managementUser;
  };

  const loginManagement = async (identifier, password) => {
    setLoading(true);
    try {
      const { data } = await managementAuthAPI.login({ username: identifier, password }, 'admin');
      return persistManagementLogin(data);
    } catch (error) {
      persistUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const completeManagementSso = async (code) => {
    setLoading(true);
    try {
      const { data } = await managementAuthAPI.exchangeMicrosoftGrant(code);
      return persistManagementLogin(data);
    } catch (error) {
      persistUser(null);
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => persistUser(null);
  const updateUser = (updates) => persistUser({ ...user, ...updates });

  return (
    <AuthContext.Provider value={{ user, loading, isAuthInitialized, loginManagement, completeManagementSso, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

