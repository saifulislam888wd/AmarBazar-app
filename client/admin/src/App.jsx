import AppContent from './app/AppContent';
import AdminAuthPage from './app/auth/AdminAuthPage';
import Providers from './app/providers';
import { useAuth } from './hooks/useAuth';
import './app/globals.css';

function AppRoot() {
  const { user, isAuthInitialized } = useAuth();

  if (!isAuthInitialized) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-950 text-white">Loading...</main>;
  }

  return user?.role === 'admin' ? <AppContent /> : <AdminAuthPage />;
}

export default function App() {
  return (
    <Providers>
      <AppRoot />
    </Providers>
  );
}
