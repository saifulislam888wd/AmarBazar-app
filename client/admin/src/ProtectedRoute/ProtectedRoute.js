'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return;
    if (!user) router.replace('/Customer/login');
    else if (!allowedRoles.includes(user.role)) router.replace('/');
  }, [allowedRoles, loading, router, user]);

  if (loading || !user || !allowedRoles.includes(user.role)) {
    return <div className="text-center p-10 font-bold">লোড হচ্ছে...</div>;
  }
  return children;
};

export const DynamicHomeRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.replace('/');
  }, [loading, router, user]);

  if (loading || user) return <div className="text-center p-10 font-bold">লোড হচ্ছে...</div>;
  return children;
};