import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ImageOff, ShieldCheck } from 'lucide-react';
import { Link, useOutletContext } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import settingsImage from '../../imports/prime-settings.png';
import robuxImage from '../../imports/prime-robux.png';
import dailyLimitImage from '../../imports/prime-daily-limit.png';

const steps = [
  { title: 'Go to Roblox Settings', image: settingsImage, alt: 'The Settings option highlighted in the Roblox sidebar.' },
  { title: 'Go to the “Robux” option', image: robuxImage, alt: 'The Robux option highlighted on the Roblox Settings page.' },
  { title: 'Check the daily limit and write down the amount you see', image: dailyLimitImage, alt: 'Transfer limits with a daily limit of 5,000 and a separate monthly limit of 10,000.' },
];

function StepImage({ image, alt }: { image: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <div className="flex items-center gap-2 rounded-xl bg-neutral-950 p-4 text-sm text-stone-300"><ImageOff aria-hidden="true" className="size-5 shrink-0" />{alt}</div>
    : <img src={image} alt={alt} onError={() => setFailed(true)} className="max-h-80 w-full rounded-xl bg-[#131316] object-contain" />;
}

const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 text-sm font-bold text-neutral-950 hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70';

export function PrimePage() {
  const { onLogin, onRobux } = useOutletContext<{ onLogin: () => void; onRobux: () => void }>();
  const { user, loading, primeVerified, submitPrime } = useAuth();
  const main = useRef<HTMLElement>(null);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { main.current?.focus({ preventScroll: true }); }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending || !user?.robloxUsername) return;
    if (!/^\d{1,3}(,\d{3})+$|^\d+$/.test(amount.trim())) {
      setMessage('Enter your daily limit as a whole number, for example 10,000.');
      return;
    }
    const value = Number(amount.replace(/,/g, ''));
    if (value <= 5000 || value > 2147483647) {
      setMessage(value <= 5000 ? 'Prime not approved. Your daily limit must be more than 5,000 Robux.' : 'Enter a valid Robux daily limit.');
      return;
    }
    setSending(true);
    setMessage('');
    try {
      const result = await submitPrime(value);
      if (!result.success) setMessage(result.error ?? 'Couldn’t save your Prime status.');
    } catch {
      setMessage('Couldn’t save your Prime status. Please try again.');
    } finally {
      setSending(false);
    }
  }

  return (
    <main ref={main} tabIndex={-1} className="mx-auto max-w-7xl px-4 pb-16 pt-7 outline-none sm:px-6">
      <Link to="/" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-stone-200 hover:text-amber-200"><ArrowLeft aria-hidden="true" className="size-4" /> Back to marketplace</Link>
      <header className="rounded-3xl border border-amber-200/25 bg-gradient-to-br from-[#2c2113] via-[#1a1611] to-neutral-950 p-6 sm:p-9">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-200"><ShieldCheck aria-hidden="true" className="size-5" /> AroStall Prime</div>
        <h1 className="text-3xl font-bold text-[#fff4dc] sm:text-4xl">Prime verification</h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-200">Unlock Robux orders above 500, up to 5,000. Prime eligibility is based on the daily transfer limit you report, not a verification by Roblox.</p>
      </header>
      <ol className="mt-6 grid items-start gap-4 lg:grid-cols-3">
        {steps.map((step, index) => (
          <li key={step.title} className="rounded-2xl border border-white/15 bg-neutral-900 p-4">
            <h2 className="mb-4 flex items-start gap-3 text-base font-semibold text-stone-100"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-amber-300 text-sm text-neutral-950">{index + 1}</span>{step.title}</h2>
            <StepImage image={step.image} alt={step.alt} />
          </li>
        ))}
      </ol>
      <div className="mt-6 max-w-xl rounded-2xl border border-amber-200/25 bg-[#1b1712] p-5 sm:p-6">
        {primeVerified ? (
          <div className="space-y-3">
            <p role="status" className="flex items-center gap-2 font-bold text-amber-200"><ShieldCheck aria-hidden="true" className="size-5" /> PRIME verified</p>
            <p className="text-sm text-stone-200">This badge applies to @{user?.robloxUsername}. Robux options up to 5,000 are unlocked.</p>
            <button type="button" onClick={onRobux} className={action}>Shop Robux</button>
          </div>
        ) : loading ? <p role="status" className="text-sm text-stone-200">Checking sign-in…</p>
          : !user?.robloxUsername ? (
            <div className="space-y-3">
              <p className="text-sm text-stone-200">Sign in with your Roblox username to submit your daily limit.</p>
              <button type="button" className={action} onClick={onLogin}>Log in to verify</button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <label htmlFor="prime-daily-limit" className="block text-sm font-bold text-stone-100">Daily Robux transfer limit for @{user.robloxUsername}</label>
              <p id="prime-limit-help" className="text-sm text-stone-300">Enter the daily limit, not the monthly limit. It must be more than 5,000.</p>
              <input id="prime-daily-limit" aria-describedby="prime-limit-help" inputMode="numeric" required maxLength={14} value={amount}
                onChange={event => { setAmount(event.target.value); setMessage(''); }} placeholder="e.g. 10,000"
                className="min-h-12 w-full rounded-xl border border-white/20 bg-neutral-950 px-4 text-base text-white placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-amber-200" />
              {message && <p role="alert" className="text-sm text-red-200">{message}</p>}
              <button type="submit" disabled={sending} className={action}>{sending ? 'Checking…' : 'Check Prime eligibility'}</button>
            </form>
          )}
      </div>
    </main>
  );
}
