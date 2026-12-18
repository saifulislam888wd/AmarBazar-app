import { useState } from 'react';
import { authAPI } from '../../../../services/apiService';

export default function ForgotPassword({ onShowLogin }) {
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [step, setStep] = useState('request');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const requestReset = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await authAPI.requestPasswordReset(email.trim().toLowerCase());
      setMessage(response.data?.message || 'If an account exists for this email, password reset instructions have been sent.');
      setStep('reset');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not request a password reset.');
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    if (password !== passwordConfirmation) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const response = await authAPI.resetPassword({
        email: email.trim().toLowerCase(),
        token: token.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
      setMessage(response.data?.message || 'Your password has been reset. You can sign in now.');
      setStep('done');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message || 'Could not reset your password.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass = 'mt-1 w-full rounded-xl border border-slate-300 px-3 py-2.5 text-slate-900 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100';

  return (
    <div className="space-y-4">
      <p className="text-sm leading-6 text-slate-600">
        {step === 'request'
          ? 'Enter the email address linked to your account. We’ll send instructions to reset your password.'
          : step === 'reset'
            ? 'Enter the reset code from your email and choose a new password.'
            : 'Your password has been updated. Sign in with your new password.'}
      </p>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}

      {step === 'request' && (
        <form onSubmit={requestReset} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'Sending…' : 'Send reset instructions'}
          </button>
        </form>
      )}

      {step === 'reset' && (
        <form onSubmit={resetPassword} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            Reset code
            <input type="text" required autoComplete="one-time-code" value={token} onChange={(event) => setToken(event.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            New password
            <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} />
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            Confirm new password
            <input type="password" required minLength={8} autoComplete="new-password" value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} className={inputClass} />
          </label>
          <button type="submit" disabled={loading} className="w-full rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60">
            {loading ? 'Updating…' : 'Reset password'}
          </button>
          <button type="button" onClick={() => { setStep('request'); setError(''); setMessage(''); }} className="w-full text-sm font-semibold text-slate-600 hover:text-orange-600">Send another code</button>
        </form>
      )}

      {step === 'done' && <button type="button" onClick={onShowLogin} className="w-full rounded-xl bg-orange-500 px-4 py-2.5 font-bold text-white transition hover:bg-orange-600">Back to sign in</button>}

      {step !== 'done' && (
        <p className="text-center text-sm text-slate-600">
          Remember your password?{' '}
          <button type="button" onClick={onShowLogin} className="font-semibold text-orange-600 hover:text-orange-700">Sign in</button>
        </p>
      )}
    </div>
  );
}
