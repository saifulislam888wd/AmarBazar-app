export function getAdminAuthPath() {
  const path = import.meta.env.NEXT_PUBLIC_ADMIN_LOGIN_PATH
    || import.meta.env.VITE_ADMIN_LOGIN_PATH
    || 'auth/admin/login/admin-entry-v1';

  return `/${path.split('/').filter(Boolean).join('/')}`;
}
