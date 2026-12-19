import { useEffect, useId, useState, useRef } from 'react';
import { X, Lock, Mail, User, AlertCircle, ArrowLeft, KeyRound, ShieldCheck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { storefrontCopy as t } from '../storefrontCopy';
import { SecurityBadge } from './SecurityBadge';
import { InputOTP, InputOTPGroup, InputOTPSlot } from './ui/input-otp';

type Screen = 'login' | 'signup' | 'verify-signup' | 'forgot-email' | 'forgot-otp' | 'forgot-newpass' | 'reset-done';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const inputBaseCls = "min-h-12 w-full rounded-xl border border-white/20 bg-white/5 py-3 text-white placeholder:text-zinc-400 transition-colors focus:border-yellow-400";
const inputCls = `${inputBaseCls} pl-11 pr-4 text-sm`;

function RobloxUsernameField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id} className="block text-sm font-medium text-stone-200">Roblox username</label>
      <input id={id} value={value} onChange={event => onChange(event.target.value)} required
        pattern="[A-Za-z0-9_]{3,20}" minLength={3} maxLength={20} autoCapitalize="none" spellCheck={false}
        className={`${inputBaseCls} block min-w-0 px-4 text-base`} placeholder="e.g. CoolPlayer123" />
    </div>
  );
}
const btnPrimary = "w-full min-h-12 bg-gradient-to-r from-yellow-300 to-amber-500 hover:from-yellow-200 hover:to-amber-400 text-black text-sm font-bold py-3 rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const textButton = 'inline-flex min-h-11 items-center text-sm font-semibold text-yellow-300 hover:text-yellow-100';
const OTP_LENGTH = 6;
const OTP_PATTERN = `[0-9]{${OTP_LENGTH}}`;
const validOtp = (value: string) => new RegExp(`^${OTP_PATTERN}$`).test(value);

function OtpInput({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled: boolean }) {
  const id = useId();
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-zinc-200">6-digit email code</label>
      <InputOTP
        id={id}
        maxLength={OTP_LENGTH}
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]*"
        value={value}
        onChange={onChange}
        disabled={disabled}
        autoFocus
        pushPasswordManagerStrategy="none"
        containerClassName="w-full"
      >
        <InputOTPGroup aria-hidden="true" className="grid w-full grid-cols-6 gap-1.5 sm:gap-2">
          {Array.from({ length: OTP_LENGTH }, (_, index) => (
            <InputOTPSlot
              key={index}
              index={index}
              className="h-12 w-full min-w-0 rounded-lg border border-white/25 bg-white/5 font-mono text-lg font-semibold text-white first:rounded-lg last:rounded-lg dark:bg-white/5 data-[active=true]:border-yellow-300 data-[active=true]:ring-2 data-[active=true]:ring-yellow-300 motion-reduce:transition-none [&_*]:motion-reduce:animate-none"
            />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </div>
  );
}

function ErrorBox({ msg }: { msg: string }) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-red-500/10 border border-red-500/40 rounded-lg p-3 flex items-start gap-2"
    >
      <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
      <p className="text-red-300 text-sm">{msg}</p>
    </motion.div>
  );
}

const slideVariants = {
  enter: (dir: number) => ({ x: dir > 0 ? 60 : -60, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (dir: number) => ({ x: dir > 0 ? -60 : 60, opacity: 0 }),
};

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
  const [screen, setScreen] = useState<Screen>('login');
  const [dir, setDir] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [robloxUsername, setRobloxUsername] = useState('');
  const [otp, setOtp] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [recoveryUserId, setRecoveryUserId] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (isOpen && el && !el.open) el.showModal();
    else if (!isOpen && el?.open) el.close();
  }, [isOpen]);

  const { login, signup, verifyOtp, sendForgotOtp, updatePassword } = useAuth();

  const go = (s: Screen, d = 1) => { setDir(d); setError(''); setOtp(''); setScreen(s); };

  const reset = () => {
    setScreen('login'); setDir(1);
    setEmail(''); setPassword(''); setName(''); setRobloxUsername('');
    setOtp(''); setNewPass(''); setConfirmPass(''); setError(''); setRecoveryUserId('');
  };

  const handleClose = () => { if (!loading) close(); };
  const close = () => { reset(); onClose(); };

  const wrap = async (fn: () => Promise<void>) => {
    setError(''); setLoading(true);
    try { await fn(); } catch { setError('An unexpected error occurred'); }
    finally { setLoading(false); }
  };

  // ── Login ──
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    wrap(async () => {
      const r = await login(email, password, robloxUsername);
      if (r.success) close();
      else setError(r.error || 'Login failed');
    });
  };

  // ── Signup ──
  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Name is required'); return; }
    wrap(async () => {
      const r = await signup(email, password, name, robloxUsername);
      if (r.success) r.needsConfirmation ? go('verify-signup') : close();
      else setError(r.error || 'Signup failed');
    });
  };

  // ── Verify signup OTP ──
  const handleVerifySignup = async () => {
    if (!validOtp(otp)) { setError('Enter the 6-digit code from your email.'); return; }
    wrap(async () => {
      const r = await verifyOtp(email.trim(), otp, 'signup');
      if (r.success) close();
      else setError(r.error || 'Invalid code');
    });
  };

  // ── Forgot — send OTP ──
  const handleForgotSend = async (e: React.FormEvent) => {
    e.preventDefault();
    wrap(async () => {
      const r = await sendForgotOtp(email);
      if (r.success) go('forgot-otp');
      else setError(r.error || 'Failed to send code');
    });
  };

  // ── Forgot — verify OTP ──
  const handleForgotOtp = async () => {
    if (!validOtp(otp)) { setError('Enter the 6-digit code from your email.'); return; }
    wrap(async () => {
      const r = await verifyOtp(email.trim(), otp, 'recovery');
      if (r.success && r.userId) {
        setRecoveryUserId(r.userId);
        go('forgot-newpass');
      }
      else setError(r.error || 'Invalid code');
    });
  };

  // ── Forgot — set new password ──
  const handleNewPass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPass.length < 6) { setError('Password must be at least 6 characters'); return; }
    if (newPass !== confirmPass) { setError('Passwords do not match'); return; }
    wrap(async () => {
      const r = await updatePassword(newPass, recoveryUserId);
      if (r.success) {
        setNewPass(''); setConfirmPass(''); setRecoveryUserId('');
        go('reset-done');
      }
      else setError(r.error || 'Failed to update password');
    });
  };

  const screenTitle: Record<Screen, string> = {
    login: t.login ?? 'Login',
    signup: t.signUp ?? 'Sign Up',
    'verify-signup': 'Verify Email',
    'forgot-email': 'Forgot Password',
    'forgot-otp': 'Enter Code',
    'forgot-newpass': 'New Password',
    'reset-done': 'Password updated',
  };

  const canGoBack: Partial<Record<Screen, Screen>> = {
    signup: 'login',
    'forgot-email': 'login',
    'forgot-otp': 'forgot-email',
  };

  return (
    <dialog ref={dialog} aria-labelledby="auth-title" onCancel={e => { e.preventDefault(); handleClose(); }}
      onClick={e => { if (e.target === e.currentTarget) handleClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl bg-transparent p-0 text-white shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm">
      <div className="rounded-3xl border border-transparent [background:linear-gradient(#2c2014,#141311_48%,#101010)_padding-box,var(--gold-frame-gradient)_border-box] inset-shadow-gold-edge forced-colors:border-[CanvasText]">
              {/* Top bar */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4">
                <div className="flex items-center gap-2">
                  {canGoBack[screen] && (
                    <button type="button" aria-label="Go back" disabled={loading} onClick={() => go(canGoBack[screen]!, -1)} className="grid size-11 place-items-center rounded-xl text-zinc-300 hover:text-yellow-300">
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                  )}
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-yellow-300">AroStall account</p>
                    <h2 id="auth-title" className="text-2xl font-bold text-white">{screenTitle[screen]}</h2>
                  </div>
                </div>
                <button type="button" aria-label="Close account dialog" disabled={loading} onClick={handleClose} className="grid size-11 shrink-0 place-items-center rounded-xl text-zinc-300 hover:text-yellow-300">
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Screens */}
              <div className="px-6 pb-6 overflow-hidden">
                <AnimatePresence mode="wait" custom={dir}>
                  <motion.div
                    key={screen}
                    custom={dir}
                    variants={slideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{ type: 'spring', stiffness: 300, damping: 28 }}
                  >

                    {/* ── LOGIN ── */}
                    {screen === 'login' && (
                      <form onSubmit={handleLogin} className="space-y-4">
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="email" aria-label="Email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
                            className={inputCls} placeholder="your@email.com" required />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="password" aria-label="Password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)}
                            className={inputCls} placeholder="••••••••" required minLength={6} />
                        </div>
                        <RobloxUsernameField value={robloxUsername} onChange={setRobloxUsername} />
                        <div className="text-right -mt-1">
                          <button type="button" onClick={() => go('forgot-email')}
                            className={textButton}>
                            Forgot password?
                          </button>
                        </div>
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Logging in...' : 'Login'}
                        </button>
                        <p className="text-center text-sm text-zinc-300 pt-1">
                          {t.dontHaveAccount.split('?')[0] ?? "Don't have an account"}?{' '}
                          <button type="button" onClick={() => go('signup')} className={textButton}>
                            Sign up
                          </button>
                        </p>
                        <SecurityBadge />
                      </form>
                    )}

                    {/* ── SIGNUP ── */}
                    {screen === 'signup' && (
                      <form onSubmit={handleSignup} className="space-y-4">
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="text" aria-label="Name" autoComplete="name" value={name} onChange={e => setName(e.target.value)}
                            className={inputCls} placeholder="Your name" required />
                        </div>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="email" aria-label="Email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
                            className={inputCls} placeholder="your@email.com" required />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="password" aria-label="New password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)}
                            className={inputCls} placeholder="••••••••" required minLength={6} />
                        </div>
                        <RobloxUsernameField value={robloxUsername} onChange={setRobloxUsername} />
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Creating account...' : 'Sign Up'}
                        </button>
                        <p className="text-center text-sm text-zinc-300 pt-1">
                          {t.haveAccount.split('?')[0] ?? 'Have an account'}?{' '}
                          <button type="button" onClick={() => go('login', -1)} className={textButton}>
                            Login
                          </button>
                        </p>
                        <SecurityBadge />
                      </form>
                    )}

                    {/* ── VERIFY SIGNUP OTP ── */}
                    {screen === 'verify-signup' && (
                      <form className="space-y-5" onSubmit={e => { e.preventDefault(); void handleVerifySignup(); }}>
                        <div className="text-center">
                          <div className="w-14 h-14 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                            <ShieldCheck className="w-7 h-7 text-yellow-400" />
                          </div>
                          <p className="text-zinc-300 text-sm">Enter the confirmation code sent to</p>
                          <p className="break-all text-yellow-300 font-semibold">{email}</p>
                        </div>
                        <OtpInput value={otp} onChange={setOtp} disabled={loading} />
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Verifying...' : 'Verify & Create Account'}
                        </button>
                        <p className="text-center text-sm text-zinc-300">
                          Didn't receive it?{' '}
                          <button type="button" onClick={() => go('signup', -1)} className={textButton}>
                            Go back
                          </button>
                        </p>
                      </form>
                    )}

                    {/* ── FORGOT — ENTER EMAIL ── */}
                    {screen === 'forgot-email' && (
                      <form onSubmit={handleForgotSend} className="space-y-4">
                        <p className="text-zinc-300 text-sm pb-1">Enter the email address associated with your AroStall account.</p>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="email" aria-label="Account email address" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)}
                            className={inputCls} placeholder="your@email.com" required />
                        </div>
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Sending code...' : 'Send Reset Code'}
                        </button>
                      </form>
                    )}

                    {/* ── FORGOT — ENTER OTP ── */}
                    {screen === 'forgot-otp' && (
                      <form className="space-y-5" onSubmit={e => { e.preventDefault(); void handleForgotOtp(); }}>
                        <div className="text-center">
                          <div className="w-14 h-14 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-3">
                            <KeyRound className="w-7 h-7 text-yellow-400" />
                          </div>
                          <p className="text-zinc-300 text-sm">If an account exists, look for a password reset code sent to</p>
                          <p className="break-all text-yellow-300 font-semibold">{email}</p>
                        </div>
                        <OtpInput value={otp} onChange={setOtp} disabled={loading} />
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Verifying...' : 'Verify Code'}
                        </button>
                        <p className="text-center text-sm text-zinc-300">
                          Didn't receive it?{' '}
                          <button type="button" onClick={() => go('forgot-email', -1)} className={textButton}>
                            Request another code
                          </button>
                        </p>
                      </form>
                    )}

                    {/* ── FORGOT — NEW PASSWORD ── */}
                    {screen === 'forgot-newpass' && (
                      <form onSubmit={handleNewPass} className="space-y-4">
                        <p className="text-zinc-300 text-sm pb-1">Choose a new password for your account.</p>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="password" aria-label="New password" autoComplete="new-password" value={newPass} onChange={e => setNewPass(e.target.value)}
                            className={inputCls} placeholder="New password" required minLength={6} />
                        </div>
                        <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-yellow-500/60" />
                          <input type="password" aria-label="Confirm new password" autoComplete="new-password" value={confirmPass} onChange={e => setConfirmPass(e.target.value)}
                            className={inputCls} placeholder="Confirm password" required minLength={6} />
                        </div>
                        {error && <ErrorBox msg={error} />}
                        <button type="submit" disabled={loading} className={btnPrimary}>
                          {loading ? 'Saving...' : 'Set New Password'}
                        </button>
                      </form>
                    )}
                    {screen === 'reset-done' && (
                      <div className="space-y-4">
                        <p role="status" className="text-sm text-zinc-300">Your new password is saved. Use it the next time you sign in.</p>
                        <button type="button" onClick={handleClose} className={btnPrimary}>Done</button>
                      </div>
                    )}

                  </motion.div>
                </AnimatePresence>
              </div>
      </div>
    </dialog>
  );
}
