import { useState } from 'react';
import { useAuth } from '../../../../hooks/useAuth';

export default function Register({ onSuccess, onShowLogin }) {
  const { registerCustomer, loading } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    try {
      await registerCustomer({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        password_confirmation: passwordConfirmation,
        role: 'customer',
      });
      onSuccess?.();
    } catch (requestError) {
      const errors = requestError.response?.data?.errors;
      setError(
        errors?.email?.[0]
        || errors?.password?.[0]
        || requestError.response?.data?.message
        || requestError.message
        || 'Could not create your account.',
      );
    }
  };

  const inputClass = 'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <label className="block text-sm font-semibold text-slate-700">
        Full name
        <input type="text" required autoComplete="name" maxLength={255} value={name} onChange={(event) => setName(event.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Email
        <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Password
        <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
      </label>
      <label className="block text-sm font-semibold text-slate-700">
        Confirm password
        <input type="password" required minLength={8} autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} className={inputClass} />
      </label>
      <button type="submit" disabled={loading} className="w-full rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
        {loading ? 'Creating account…' : 'Create account'}
      </button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <button type="button" onClick={onShowLogin} className="font-semibold text-orange-600 hover:text-orange-700">Sign in</button>
      </p>
    </form>
  );
}
