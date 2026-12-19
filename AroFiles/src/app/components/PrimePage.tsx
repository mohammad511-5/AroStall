import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, CircleAlert, ImageOff, LoaderCircle, ShieldCheck, ZoomIn } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Link, useOutletContext } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import settingsImage from '../../imports/prime-settings.png';
import robuxImage from '../../imports/prime-robux.png';
import dailyLimitImage from '../../imports/prime-daily-limit.png';

const steps = [
  { title: 'Go to Roblox Settings', image: settingsImage, width: 349, height: 572, alt: 'The Settings option highlighted in the Roblox sidebar.' },
  { title: 'Go to the “Robux” option', image: robuxImage, width: 933, height: 512, alt: 'The Robux option highlighted on the Roblox Settings page.' },
  { title: 'Check the daily limit and write down the amount you see', image: dailyLimitImage, width: 827, height: 225, alt: 'Transfer limits with a daily limit of 5,000 and a separate monthly limit of 10,000.' },
];

function StepImage({ image, alt, title, width, height }: (typeof steps)[number]) {
  const [failed, setFailed] = useState(false);
  return failed
    ? <div className="flex items-center gap-2 rounded-xl bg-neutral-950 p-4 text-sm text-stone-300"><ImageOff aria-hidden="true" className="size-5 shrink-0" />{alt}</div>
    : <a href={image} target="_blank" rel="noopener noreferrer" className="group relative block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200" aria-label={`Open full-size screenshot: ${title} (opens in a new tab)`}>
        <img src={image} alt={alt} width={width} height={height} onError={() => setFailed(true)} className="mx-auto h-auto w-full rounded-xl bg-[#131316] object-contain" />
        <span aria-hidden="true" className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg border border-white/20 bg-neutral-950 text-amber-200 group-hover:bg-neutral-800"><ZoomIn className="size-4" /></span>
      </a>;
}

const action = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 text-sm font-bold text-neutral-950 hover:bg-amber-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-200 disabled:cursor-wait disabled:opacity-70';

export function PrimePage() {
  const { onLogin, onRobux, onProfile } = useOutletContext<{ onLogin: () => void; onRobux: () => void; onProfile: () => void }>();
  const { user, loading, primeVerified, submitPrime } = useAuth();
  const reducedMotion = useReducedMotion();
  const main = useRef<HTMLElement>(null);
  const success = useRef<HTMLHeadingElement>(null);
  const submitted = useRef(false);
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  useEffect(() => { main.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => {
    if (primeVerified && submitted.current) success.current?.focus();
  }, [primeVerified]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (sending || !user?.robloxUsername) return;
    if (!/^\d{1,3}(,\d{3})+$|^\d+$/.test(amount.trim())) {
      setMessage('Enter your daily limit as a whole number, for example 10,000.');
      return;
    }
    const value = Number(amount.replace(/,/g, ''));
    if (value < 5000 || value > 2147483647) {
      setMessage(value < 5000 ? 'Prime not approved. Your daily limit must be at least 5,000 Robux.' : 'Enter a valid Robux daily limit.');
      return;
    }
    setSending(true);
    submitted.current = true;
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
    <motion.main ref={main} tabIndex={-1} initial={reducedMotion ? false : { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.38, ease: 'easeOut' }} className="mx-auto max-w-7xl px-4 pb-16 pt-7 outline-none sm:px-6">
      <Link to="/" className="mb-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-stone-200 hover:text-amber-200 focus-visible:outline-2 focus-visible:outline-amber-200"><ArrowLeft aria-hidden="true" className="size-4" /> Back to marketplace</Link>
      <header className="relative isolate overflow-hidden rounded-[1.75rem] border border-amber-200/25 bg-neutral-950 bg-[radial-gradient(ellipse_at_top_right,#513918,transparent_72%)] p-[clamp(1rem,4vw,2.5rem)]">
        <motion.div aria-hidden="true" initial={reducedMotion ? false : { opacity: 0, scale: 0.8, rotate: -16 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.55, ease: 'easeOut' }} className="pointer-events-none absolute inset-y-0 right-6 -z-10 hidden items-center text-amber-200/15 sm:flex lg:right-16">
          <ShieldCheck className="size-44" strokeWidth={1} />
        </motion.div>
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200/25 bg-[#241b11] px-3 py-1.5 text-sm font-semibold text-amber-200"><ShieldCheck aria-hidden="true" className="size-4" /> AroStall Prime</div>
        <h1 className="text-3xl font-bold tracking-tight text-[#fff4dc] sm:text-5xl">Prime verification</h1>
        <p className="mt-4 max-w-lg text-sm leading-relaxed text-stone-200 sm:text-base">Unlock Robux orders above 500, up to 5,000. Prime eligibility is based on the daily transfer limit you report, not a verification by Roblox.</p>
      </header>
      <div className="mt-8 grid gap-6">
      <section aria-labelledby="prime-guide">
      <h2 id="prime-guide" className="mb-4 text-xl font-bold text-[#fff4dc]">Find your daily limit</h2>
      <ol className="grid items-start gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)_minmax(0,1.15fr)]">
        {steps.map((step, index) => (
          <li key={step.title} className={`min-w-0 rounded-2xl border border-white/15 bg-neutral-900 p-3 sm:p-4 ${index === 0 ? 'md:row-span-2 lg:row-span-1' : ''}`}>
            <h3 className="mb-4 flex items-center gap-3 text-base font-semibold text-stone-100 lg:min-h-12"><span className="grid size-8 shrink-0 place-items-center rounded-lg border border-amber-200/35 bg-[#302416] text-sm text-amber-200">{String(index + 1).padStart(2, '0')}</span>{step.title}</h3>
            <div className={index === 0 ? 'mx-auto max-w-sm' : undefined}><StepImage {...step} /></div>
          </li>
        ))}
      </ol>
      </section>
      <section aria-label="Prime eligibility" className="w-full max-w-xl justify-self-center rounded-2xl border border-amber-200/25 bg-[#1b1712] p-5 sm:p-6">
        {primeVerified ? (
          <motion.div initial={reducedMotion ? false : { opacity: 0, y: 8, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 280, damping: 22 }} className="space-y-3">
            <div className="grid size-12 place-items-center rounded-xl border border-amber-200/35 bg-[#352713] text-amber-200"><ShieldCheck aria-hidden="true" className="size-6" /></div>
            <h2 ref={success} tabIndex={-1} className="text-xl font-bold text-amber-200">PRIME verified</h2>
            <p className="text-sm text-stone-200">This badge applies to @{user?.robloxUsername}. Robux options up to 5,000 are unlocked.</p>
            <button type="button" onClick={onRobux} className={`${action} w-full`}>Shop Robux <ArrowRight aria-hidden="true" className="size-4" /></button>
          </motion.div>
        ) : loading ? <p role="status" className="text-sm text-stone-200">Checking sign-in…</p>
          : !user ? (
            <div className="space-y-3">
              <p className="text-sm text-stone-200">Log in to submit your daily limit.</p>
              <button type="button" className={action} onClick={onLogin}>Log in to verify</button>
            </div>
          ) : !user.robloxUsername ? (
            <div className="space-y-3">
              <h2 className="text-xl font-bold text-[#fff4dc]">Add your Roblox username</h2>
              <p className="text-sm text-stone-200">You need to add a Roblox username to your profile before you can check Prime eligibility.</p>
              <button type="button" className={action} onClick={onProfile}>Add Roblox username in profile <ArrowRight aria-hidden="true" className="size-4 shrink-0" /></button>
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3" aria-busy={sending}>
              <h2 className="text-xl font-bold text-[#fff4dc]">Check your eligibility</h2>
              <label htmlFor="prime-daily-limit" className="block text-sm font-semibold text-stone-100 [overflow-wrap:anywhere]">Daily Robux transfer limit for @{user.robloxUsername}</label>
              <p id="prime-limit-help" className="text-sm text-stone-300">Enter the daily limit, not the monthly limit. A limit of 5,000 Robux or higher qualifies.</p>
              <input id="prime-daily-limit" aria-describedby="prime-limit-help" inputMode="numeric" required maxLength={14} value={amount}
                onChange={event => { setAmount(event.target.value); setMessage(''); }} placeholder="e.g. 5,000"
                className="min-h-12 w-full rounded-xl border border-white/20 bg-neutral-950 px-4 text-base text-white placeholder:text-stone-400 focus-visible:outline-2 focus-visible:outline-amber-200" />
              <AnimatePresence initial={false}>
                {message && <motion.p role="alert" initial={reducedMotion ? false : { opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-start gap-2 rounded-xl border border-red-300/25 bg-[#301b1a] p-3 text-sm text-red-100"><CircleAlert aria-hidden="true" className="size-4 shrink-0" />{message}</motion.p>}
              </AnimatePresence>
              <button type="submit" disabled={sending} className={`${action} w-full`}>
                {sending ? <><LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> Checking…</> : <>Check Prime eligibility <ArrowRight aria-hidden="true" className="size-4" /></>}
              </button>
            </form>
          )}
      </section>
      </div>
    </motion.main>
  );
}
