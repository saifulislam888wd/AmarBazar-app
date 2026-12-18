import { useState } from 'react';
import { useAuth } from '../../../../hooks/useAuth';

export default function Login({ onSuccess, onShowRegister, onShowForgotPassword }) {
  const { login, loading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await login(email.trim(), password, 'customer');
      onSuccess?.();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Login failed.');
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold text-slate-700">
        Email
        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500" />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Password
        <input type="password" required autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 outline-none focus:border-orange-500" />
      </label>
      <button type="submit" disabled={loading} className="w-full rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white disabled:opacity-60">
        {loading ? 'Signing in...' : 'Login'}
      </button>
      <div className="flex items-center justify-between gap-3 text-sm">
        <button type="button" onClick={onShowForgotPassword} className="font-semibold text-orange-600 hover:text-orange-700">Forgot password?</button>
        <button type="button" onClick={onShowRegister} className="font-semibold text-slate-700 hover:text-orange-700">Create account</button>
      </div>
    </form>
  );
}
