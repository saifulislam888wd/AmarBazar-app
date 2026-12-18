import React, { useState, useCallback, useEffect } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import AdminSidebar from './AdminSidebar';
import { LockKeyhole, X } from 'lucide-react';
import { managementAPI } from '../../services/apiService';

const SIDEBAR_OPEN_STATE_PREFIX = 'amarBazarSidebarOpenStates';
const emptyOpenStates = () => ({ 1: {}, 2: {}, 3: {} });

const getSidebarScope = (user) => {
  const identity = user?._id || user?.id || user?.email || 'guest';
  return `${user?.role || 'guest'}:${identity}`;
};

const getSavedOpenStates = (user) => {
  if (typeof window === 'undefined') return emptyOpenStates();

  try {
    const savedStates = JSON.parse(localStorage.getItem(`${SIDEBAR_OPEN_STATE_PREFIX}:${getSidebarScope(user)}`));
    return {
      1: savedStates?.[1] && typeof savedStates[1] === 'object' ? savedStates[1] : {},
      2: savedStates?.[2] && typeof savedStates[2] === 'object' ? savedStates[2] : {},
      3: savedStates?.[3] && typeof savedStates[3] === 'object' ? savedStates[3] : {},
    };
  } catch (error) {
    console.warn('Sidebar state could not be restored:', error);
    return emptyOpenStates();
  }
};

const Sidebar = ({ activeTab, setActiveTab, isPinned, setIsPinned, isVisible = true, onToggleVisibility }) => {
  const { user } = useAuth();
  const [isHovered, setIsHovered] = useState(false);
  const [openStates, setOpenStates] = useState(emptyOpenStates);
  const [isOpenStatesHydrated, setIsOpenStatesHydrated] = useState(false);
  const [sidebarScope, setSidebarScope] = useState(() => getSidebarScope(user));
  const [isOfficeControlUnlocked, setIsOfficeControlUnlocked] = useState(false);
  const [isOfficePasswordOpen, setIsOfficePasswordOpen] = useState(false);
  const [officePassword, setOfficePassword] = useState('');
  const [officePasswordError, setOfficePasswordError] = useState('');
  const [officePasswordNotice, setOfficePasswordNotice] = useState('');
  const [officePasswordFailedAttempts, setOfficePasswordFailedAttempts] = useState(0);
  const [isVerifyingOfficePassword, setIsVerifyingOfficePassword] = useState(false);
  const [showOfficePasswordRecovery, setShowOfficePasswordRecovery] = useState(false);
  const [officeRecoveryStep, setOfficeRecoveryStep] = useState('request');
  const [officeRecoveryForm, setOfficeRecoveryForm] = useState({ user_id: '', phone: '', otp: '', password: '', password_confirmation: '' });
  const [isOfficeRecoveryBusy, setIsOfficeRecoveryBusy] = useState(false);
  const sidebarScrollRef = useRef(null);
  const savedScrollTopRef = useRef(0);

  const isExpanded = isPinned || isHovered;
  const requestOfficeControlAccess = useCallback(() => {
    setOfficePassword('');
    setOfficePasswordError('');
    setOfficePasswordNotice('');
    setOfficePasswordFailedAttempts(0);
    setShowOfficePasswordRecovery(false);
    setOfficeRecoveryStep('request');
    setOfficeRecoveryForm({ user_id: '', phone: '', otp: '', password: '', password_confirmation: '' });
    setIsOfficePasswordOpen(true);
  }, []);

  const requestOfficePasswordOtp = async (event) => {
    event.preventDefault();
    setIsOfficeRecoveryBusy(true);
    setOfficePasswordError('');
    setOfficePasswordNotice('');
    try {
      const { data } = await managementAPI.requestOfficeControlPasswordReset({ user_id: officeRecoveryForm.user_id, phone: officeRecoveryForm.phone });
      setOfficePasswordNotice(data.message || 'তথ্য মিললে নিবন্ধিত মোবাইলে OTP পাঠানো হয়েছে।');
      setOfficeRecoveryStep('reset');
    } catch (error) {
      setOfficePasswordError(error.response?.data?.message || 'OTP পাঠানো যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsOfficeRecoveryBusy(false);
    }
  };

  const resetOfficeControlPassword = async (event) => {
    event.preventDefault();
    setIsOfficeRecoveryBusy(true);
    setOfficePasswordError('');
    setOfficePasswordNotice('');
    try {
      const { data } = await managementAPI.resetOfficeControlPassword(officeRecoveryForm);
      setShowOfficePasswordRecovery(false);
      setOfficeRecoveryStep('request');
      setOfficeRecoveryForm({ user_id: '', phone: '', otp: '', password: '', password_confirmation: '' });
      setOfficePassword('');
      setOfficePasswordNotice(data.message || 'নতুন password সেট হয়েছে। এখন নতুন password দিয়ে unlock করুন।');
    } catch (error) {
      const validationErrors = error.response?.data?.errors;
      setOfficePasswordError(validationErrors ? Object.values(validationErrors).flat()[0] : error.response?.data?.message || 'Password reset করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setIsOfficeRecoveryBusy(false);
    }
  };

  const verifyOfficeControlAccess = async (event) => {
    event.preventDefault();
    // Password managers may fill the input without firing React's change event.
    const submittedPassword = new FormData(event.currentTarget).get('officeControlPassword');
    const passwordToVerify = typeof submittedPassword === 'string' ? submittedPassword : officePassword;
    if (!passwordToVerify) {
      setOfficePasswordError('Password দিন।');
      return;
    }
    setIsVerifyingOfficePassword(true);
    setOfficePasswordError('');
    try {
      await managementAPI.verifyOfficeControlPassword(passwordToVerify);
      setIsOfficeControlUnlocked(true);
      setOfficePasswordFailedAttempts(0);
      setIsOfficePasswordOpen(false);
      setOfficePassword('');
      setOpenStates((current) => ({ ...current, 1: { ...current[1], AdminStaff: true } }));
      setIsPinned(true);
      setActiveTab('AdminStaffOverview');
    } catch (error) {
      setOfficePasswordFailedAttempts((attempts) => attempts + 1);
      setOfficePasswordError(error.response?.data?.message || 'Password verification failed. Please try again.');
    } finally {
      setIsVerifyingOfficePassword(false);
    }
  };

  const toggleState = useCallback((level, id, forceValue = null) => {
    setOpenStates(prev => ({
      ...prev,
      [level]: { ...prev[level], [id]: forceValue !== null ? forceValue : !prev[level]?.[id] }
    }));
  }, []);

  useLayoutEffect(() => {
    const scrollContainer = sidebarScrollRef.current;
    if (!scrollContainer || !isExpanded || !isVisible) return undefined;

    // Collapsing the menu can clamp scrollTop to zero; restore the last expanded position.
    const restoreTimer = window.setTimeout(() => {
      scrollContainer.scrollTop = savedScrollTopRef.current;
    }, 350);
    return () => window.clearTimeout(restoreTimer);
  }, [isExpanded, isVisible, openStates]);

  useEffect(() => {
    setOpenStates(getSavedOpenStates(user));
    setIsOpenStatesHydrated(true);
    setIsOfficeControlUnlocked(false);
    setIsOfficePasswordOpen(false);
  }, [user]);

  useEffect(() => {
    const nextSidebarScope = getSidebarScope(user);
    if (nextSidebarScope === sidebarScope) return;

    setSidebarScope(nextSidebarScope);
    setOpenStates(getSavedOpenStates(user));
  }, [user, sidebarScope]);

  useEffect(() => {
    if (!isOpenStatesHydrated || sidebarScope !== getSidebarScope(user) || typeof window === 'undefined') return;

    try {
      localStorage.setItem(`${SIDEBAR_OPEN_STATE_PREFIX}:${sidebarScope}`, JSON.stringify(openStates));
    } catch (error) {
      console.warn('Sidebar state could not be saved:', error);
    }
  }, [openStates, sidebarScope, user, isOpenStatesHydrated]);

  const isTabActive = useCallback((prefix, id) => {
    if (!activeTab) return false;
    const parts = activeTab.split('-');
    const targetId = String(id);

    if (parts[0] === prefix && String(parts[1]) === targetId) return true;
    if (parts[0] === 'sub' && prefix === 'sub' && String(parts[2]) === targetId) return true;
    return activeTab === `${prefix}-${targetId}` || activeTab.endsWith(`-${targetId}`);
  }, [activeTab]);

  return (
    <>
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-expanded={isExpanded}
      className="relative flex h-full min-h-0 flex-col text-gray-300 select-none"
    >
      <div
        ref={sidebarScrollRef}
        onScroll={(event) => {
          if (isExpanded && isVisible) savedScrollTopRef.current = event.currentTarget.scrollTop;
        }}
        className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden scrollbar-thin scrollbar-thumb-slate-700 scrollbar-track-slate-900"
      >
        <div className="space-y-1">
          {user?.role === 'admin' && (
            <AdminSidebar
              isExpanded={isExpanded}
              setIsPinned={setIsPinned}
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              openStates={openStates}
              toggleState={toggleState}
              isTabActive={isTabActive}
              isOfficeControlUnlocked={isOfficeControlUnlocked}
              onRequestOfficeControlAccess={requestOfficeControlAccess}
            />
          )}
        </div>
      </div>
    </div>
    {isOfficePasswordOpen && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget && !isVerifyingOfficePassword) setIsOfficePasswordOpen(false); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="office-control-password-title" className="w-full max-w-md rounded-2xl bg-white/20 backdrop-blur-2xl p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3"><span className="rounded-xl bg-indigo-50 p-3 text-indigo-700"><LockKeyhole size={21} /></span><div><h2 id="office-control-password-title" className="text-lg font-bold text-slate-900">{showOfficePasswordRecovery ? 'Password পুনরুদ্ধার' : 'Office Control সুরক্ষিত'}</h2><p className="mt-1 text-sm text-slate-500">{showOfficePasswordRecovery ? 'User ID ও নিবন্ধিত mobile দিয়ে password reset করুন।' : 'Admin account-এর password দিন।'}</p></div></div>
              <button type="button" onClick={() => setIsOfficePasswordOpen(false)} disabled={isVerifyingOfficePassword} aria-label="Close password dialog" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </div>
            {showOfficePasswordRecovery ? (
              officeRecoveryStep === 'request' ? (
                <form onSubmit={requestOfficePasswordOtp} className="mt-5 space-y-3">
                  <label className="block text-sm font-semibold text-slate-700">User ID<input required autoComplete="username" value={officeRecoveryForm.user_id} onChange={(event) => setOfficeRecoveryForm({ ...officeRecoveryForm, user_id: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                  <label className="block text-sm font-semibold text-slate-700">নিবন্ধিত mobile number<input required type="tel" autoComplete="tel" value={officeRecoveryForm.phone} onChange={(event) => setOfficeRecoveryForm({ ...officeRecoveryForm, phone: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                  {officePasswordNotice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{officePasswordNotice}</p>}
                  {officePasswordError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{officePasswordError}</p>}
                  <button type="submit" disabled={isOfficeRecoveryBusy} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60">{isOfficeRecoveryBusy ? 'OTP পাঠানো হচ্ছে…' : 'মোবাইলে OTP পাঠান'}</button>
                  <button type="button" onClick={() => { setShowOfficePasswordRecovery(false); setOfficePasswordError(''); setOfficePasswordNotice(''); }} className="w-full py-2 text-sm font-semibold text-slate-600 hover:text-indigo-700">Login password-এ ফিরে যান</button>
                </form>
              ) : (
                <form onSubmit={resetOfficeControlPassword} className="mt-5 space-y-3">
                  <p className="text-sm text-slate-600">নিবন্ধিত mobile-এ আসা ৬ সংখ্যার OTP এবং নতুন password দিন।</p>
                  <label className="block text-sm font-semibold text-slate-700">OTP<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" value={officeRecoveryForm.otp} onChange={(event) => setOfficeRecoveryForm({ ...officeRecoveryForm, otp: event.target.value.replace(/\D/g, '').slice(0, 6) })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                  <label className="block text-sm font-semibold text-slate-700">নতুন password<input required minLength={8} type="password" autoComplete="new-password" value={officeRecoveryForm.password} onChange={(event) => setOfficeRecoveryForm({ ...officeRecoveryForm, password: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                  <label className="block text-sm font-semibold text-slate-700">নতুন password নিশ্চিত করুন<input required minLength={8} type="password" autoComplete="new-password" value={officeRecoveryForm.password_confirmation} onChange={(event) => setOfficeRecoveryForm({ ...officeRecoveryForm, password_confirmation: event.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                  {officePasswordError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{officePasswordError}</p>}
                  <button type="submit" disabled={isOfficeRecoveryBusy || officeRecoveryForm.otp.length !== 6} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60">{isOfficeRecoveryBusy ? 'Password সেট হচ্ছে…' : 'নতুন password সেট করুন'}</button>
                  <button type="button" onClick={() => { setOfficeRecoveryStep('request'); setOfficePasswordError(''); setOfficePasswordNotice(''); }} className="w-full py-2 text-sm font-semibold text-slate-600 hover:text-indigo-700">অন্য mobile/User ID দিন</button>
                </form>
              )
            ) : (
              <form onSubmit={verifyOfficeControlAccess} className="mt-5 space-y-3">
                <label className="block text-sm font-semibold text-slate-700">Password<input autoFocus required name="officeControlPassword" type="password" autoComplete="current-password" value={officePassword} onChange={(event) => setOfficePassword(event.target.value)} onInput={(event) => setOfficePassword(event.currentTarget.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100" /></label>
                {officePasswordNotice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{officePasswordNotice}</p>}
                {officePasswordError && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">{officePasswordError}</p>}
                <button type="submit" disabled={isVerifyingOfficePassword} className="w-full rounded-xl bg-indigo-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-indigo-800 disabled:cursor-wait disabled:opacity-60">{isVerifyingOfficePassword ? 'যাচাই হচ্ছে…' : 'Unlock Office Control'}</button>
                {officePasswordFailedAttempts >= 3 && <button type="button" onClick={() => { setShowOfficePasswordRecovery(true); setOfficeRecoveryStep('request'); setOfficePasswordError(''); setOfficePasswordNotice(''); }} className="w-full py-1 text-sm font-semibold text-indigo-700 hover:text-indigo-900">Forgot password?</button>}
              </form>
            )}
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};

export default React.memo(Sidebar);
