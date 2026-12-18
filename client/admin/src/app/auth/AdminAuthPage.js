'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../hooks/useAuth';
import { managementAuthAPI } from '../../services/apiService';

export default function AdminAuthPage() {
  const router = useRouter();
  const { loginManagement, completeManagementSso, loading } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [gateway, setGateway] = useState(null);
  const [error, setError] = useState('');
  const [authHelp, setAuthHelp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const completeSsoRef = useRef(completeManagementSso);

  useEffect(() => {
    completeSsoRef.current = completeManagementSso;
  }, [completeManagementSso]);

  useEffect(() => {
    let active = true;
    const search = new URLSearchParams(window.location.search);
    const code = search.get('management_code');

    if (code) {
      window.history.replaceState(null, '', window.location.pathname);
      completeSsoRef.current(code)
        .then((admin) => {
          if (active && admin.role === 'admin') router.replace('/');
        })
        .catch((requestError) => {
          if (active) setError(requestError.response?.data?.message || requestError.message || 'SSO login failed.');
        })
        .finally(() => {
          if (active) setSubmitting(false);
        });
    }

    managementAuthAPI.getGateway()
      .then(({ data }) => {
        if (active) setGateway(data);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Admin login service is unavailable.');
      });

    return () => {
      active = false;
    };
  }, [router]);

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await loginManagement(identifier.trim().toLowerCase(), password);
      router.replace('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message
        || requestError.response?.data?.errors?.username?.[0]
        || requestError.response?.data?.errors?.email?.[0]
        || requestError.message
        || 'à¦²à¦—à¦‡à¦¨ à¦•à¦°à¦¾ à¦¯à¦¾à§Ÿà¦¨à¦¿à¥¤');
    } finally {
      setSubmitting(false);
    }
  };

  const busy = submitting || loading;
  const inputClass = 'mt-1 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-slate-800 bg-white p-7 shadow-2xl sm:p-9">
        <header className="mb-7 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-orange-600">AmarBazar Management</p>
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900">Admin sign in</h1>
          <p className="mt-2 text-sm text-slate-500">à¦¶à§à¦§à§ à¦…à¦¨à§à¦®à§‹à¦¦à¦¿à¦¤ admin account à¦¦à¦¿à§Ÿà§‡ à¦ªà§à¦°à¦¬à§‡à¦¶ à¦•à¦°à§à¦¨à¥¤</p>
        </header>

        {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        {gateway?.password_login_enabled && (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="admin-username" className="text-sm font-semibold text-slate-700">User ID</label>
              <input id="admin-username" name="username" type="text" autoComplete="username" required value={identifier} onChange={(event) => setIdentifier(event.target.value)} className={inputClass} />
              <p className="mt-1 text-xs text-slate-500">à¦ªà§à¦°à¦¥à¦®à¦¬à¦¾à¦° User ID à¦¸à§‡à¦Ÿ à¦¨à¦¾ à¦¥à¦¾à¦•à¦²à§‡ à¦¬à¦¿à¦¦à§à¦¯à¦®à¦¾à¦¨ account email à¦¦à¦¿à§Ÿà§‡ à¦ªà§à¦°à¦¬à§‡à¦¶ à¦•à¦°à§‡ Profile à¦¥à§‡à¦•à§‡ User ID à¦¸à§‡à¦Ÿ à¦•à¦°à§à¦¨à¥¤</p>
            </div>
            <div>
              <label htmlFor="admin-password" className="text-sm font-semibold text-slate-700">à¦ªà¦¾à¦¸à¦“à§Ÿà¦¾à¦°à§à¦¡</label>
              <input id="admin-password" name="password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
            </div>
            <button type="submit" disabled={busy} className="w-full rounded-xl bg-orange-600 px-4 py-3 font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? 'à¦…à¦ªà§‡à¦•à§à¦·à¦¾ à¦•à¦°à§à¦¨...' : 'Admin login'}
            </button>
          </form>
        )}

        {gateway?.sso_enabled && (
          <a href={managementAuthAPI.getMicrosoftLoginUrl()} className="mt-4 block w-full rounded-xl border border-slate-300 px-4 py-3 text-center font-semibold text-slate-700 transition hover:bg-slate-50">
            Microsoft à¦¦à¦¿à§Ÿà§‡ à¦ªà§à¦°à¦¬à§‡à¦¶ à¦•à¦°à§à¦¨
          </a>
        )}

        {gateway && !gateway.password_login_enabled && !gateway.sso_enabled && (
          <p role="status" className="rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            Admin login à¦¬à¦°à§à¦¤à¦®à¦¾à¦¨à§‡ à¦•à¦¨à¦«à¦¿à¦—à¦¾à¦° à¦•à¦°à¦¾ à¦¨à§‡à¦‡à¥¤ Backend-à¦ password login à¦¬à¦¾ Microsoft SSO à¦šà¦¾à¦²à§ à¦•à¦°à§à¦¨à¥¤
          </p>
        )}

        {!gateway && !error && <p role="status" className="text-center text-sm text-slate-500">à¦²à¦—à¦‡à¦¨ à¦¸à§‡à¦¬à¦¾ à¦¯à¦¾à¦šà¦¾à¦‡ à¦•à¦°à¦¾ à¦¹à¦šà§à¦›à§‡...</p>}

        <div className="mt-6 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between gap-4 text-sm">
            <button type="button" onClick={() => setAuthHelp(authHelp === 'forgot' ? '' : 'forgot')} aria-expanded={authHelp === 'forgot'} className="font-semibold text-orange-700 hover:text-orange-800">
              Forgot password?
            </button>
            <button type="button" onClick={() => setAuthHelp(authHelp === 'register' ? '' : 'register')} aria-expanded={authHelp === 'register'} className="font-semibold text-slate-700 hover:text-orange-700">
              Register
            </button>
          </div>
          {authHelp && (
            <p role="status" className="mt-3 rounded-xl bg-slate-50 p-3 text-sm leading-6 text-slate-600">
              {authHelp === 'register'
                ? 'Admin accounts are created by an authorized administrator. Contact your organization’s system administrator to request access.'
                : gateway?.sso_enabled
                  ? 'If your organization uses Microsoft sign-in, use the Microsoft sign-in button above to access your account.'
                  : 'Password recovery is not enabled for management accounts. Contact your organization’s system administrator to reset your password.'}
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
