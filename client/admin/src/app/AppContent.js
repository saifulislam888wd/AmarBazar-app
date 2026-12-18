import { useCallback, useEffect, useState } from 'react';
import AdminDashboard from '../ProtectedRoute/AdminRoute';
import { useAuth } from '../context/AuthContext';
import { getNextHistory, getPreviousHistory } from '../utils/navigationHistory';

const getAdminNavigationKey = (user) => {
  const identity = user?._id || user?.id || user?.email || 'admin';
  return `amarBazarNavigation:admin:${identity}`;
};

const getInitialNavigation = (user) => {
  const defaultTab = 'admin-dashboard';
  if (typeof window === 'undefined') return { activeTab: defaultTab, history: [defaultTab] };

  const urlTab = new URLSearchParams(window.location.search).get('tab');
  try {
    const saved = JSON.parse(localStorage.getItem(getAdminNavigationKey(user)));
    const activeTab = urlTab || saved?.activeTab || defaultTab;
    const history = Array.isArray(saved?.history) ? saved.history : [defaultTab];
    return { activeTab, history: getNextHistory(history, activeTab) };
  } catch (error) {
    console.warn('Admin navigation could not be restored:', error);
    return { activeTab: urlTab || defaultTab, history: [defaultTab, ...(urlTab ? [urlTab] : [])] };
  }
};

export default function AppContent() {
  const { user } = useAuth();
  const [navigation, setNavigation] = useState(() => getInitialNavigation(user));
  const { activeTab, history } = navigation;

  const navigateTo = useCallback((tab) => {
    if (!tab || tab === activeTab) return;
    const nextHistory = getNextHistory(history, tab);
    const url = new URL(window.location.href);
    url.searchParams.set('tab', tab);
    window.history.pushState({ appTab: tab }, '', url);
    setNavigation({ activeTab: tab, history: nextHistory });
  }, [activeTab, history]);

  const handleBack = useCallback(() => {
    const nextHistory = getPreviousHistory(history, 'admin-dashboard');
    const previousTab = nextHistory[nextHistory.length - 1] || 'admin-dashboard';
    const url = new URL(window.location.href);
    url.searchParams.set('tab', previousTab);
    window.history.replaceState({ appTab: previousTab }, '', url);
    setNavigation({ activeTab: previousTab, history: nextHistory });
  }, [history]);

  useEffect(() => {
    const restoreNavigation = (event) => {
      const tab = event.state?.appTab || new URLSearchParams(window.location.search).get('tab') || 'admin-dashboard';
      setNavigation((current) => ({ activeTab: tab, history: getNextHistory(current.history, tab) }));
    };
    window.addEventListener('popstate', restoreNavigation);
    return () => window.removeEventListener('popstate', restoreNavigation);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(getAdminNavigationKey(user), JSON.stringify(navigation));
    } catch (error) {
      console.warn('Admin navigation could not be saved:', error);
    }
  }, [navigation, user]);

  return (
    <AdminDashboard
      activeTab={activeTab}
      navigateTo={navigateTo}
      handleBack={handleBack}
      history={history}
    />
  );
}
