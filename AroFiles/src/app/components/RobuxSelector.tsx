import { useState, useRef } from 'react';
import { ShoppingCart, Coins, Gift, AlertTriangle, Lock, LockOpen, ShieldCheck, User, Check } from 'lucide-react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { storefrontCopy as t } from '../storefrontCopy';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useSettings } from '../../contexts/SettingsContext';
import robuxIcon from '../../imports/ea98f8c6c438d2d8136a6751282a153c6b28b892.png';
import type { Product } from '../App';
import { CategoryArtwork } from './CategoryArtwork';
import { useAuth } from '../../contexts/AuthContext';
import { robuxCap, type RobuxDelivery } from '../robuxDelivery';

interface RobuxSelectorProps {
  onAddToCart: (product: Product) => void;
  delivery: RobuxDelivery;
  onDeliveryChange: (delivery: RobuxDelivery) => void;
}

const giftAction = 'group flex min-h-12 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold motion-safe:transition-[translate,scale,background-color,border-color,box-shadow] motion-safe:duration-200 motion-safe:hover:-translate-y-px motion-safe:active:translate-y-0 motion-safe:active:scale-[.97]';

export function RobuxSelector({ onAddToCart, delivery, onDeliveryChange }: RobuxSelectorProps) {
  const { primeVerified } = useAuth();
  const maxAmount = robuxCap(delivery, primeVerified);
  const giftDialog = useRef<HTMLDialogElement>(null);
  const capMessage = maxAmount === 5000 ? 'The maximum per order is 5,000 Robux.' : delivery === 'self'
    ? 'Verify your account to buy more than 500 Robux.' : 'This gift is limited to 500 Robux unless the recipient can receive 5,000 at once.';
  const [selectedAmount, setRobuxAmount] = useState(500);
  const robuxAmount = Math.min(selectedAmount, maxAmount);
  const [customInput, setCustomInput] = useState<string>();
  const [limitMessage, setLimitMessage] = useState('');
  const { currency } = useCurrency();
  const { settings } = useSettings();
  const rateBdt = Number(settings.robux_rate_bdt) || 850;
  const rateUsd = Number(settings.robux_rate_usd) || 6.89;
  const fillRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);

  const getFillPct = (val: number) => ((val - 100) / (maxAmount - 100)) * 100;

  const handleSlider = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    const pct = getFillPct(val);
    if (fillRef.current) fillRef.current.style.width = `${pct}%`;
    if (glowRef.current) glowRef.current.style.left = `calc(${pct}% - 10px)`;
    if (shimmerRef.current) {
      shimmerRef.current.style.opacity = '1';
      clearTimeout((shimmerRef.current as any)._t);
      (shimmerRef.current as any)._t = setTimeout(() => {
        if (shimmerRef.current) shimmerRef.current.style.opacity = '0';
      }, 600);
    }
    setRobuxAmount(val);
    setLimitMessage('');
  };

  const price = currency === 'USD'
    ? Math.round((robuxAmount / 1000) * rateUsd * 100) / 100
    : Math.round((robuxAmount / 1000) * rateBdt);

  const selectDelivery = (next: RobuxDelivery) => {
    onDeliveryChange(next);
    setRobuxAmount(amount => Math.min(amount, robuxCap(next, primeVerified)));
    setCustomInput(undefined);
    setLimitMessage('');
    giftDialog.current?.close();
  };

  const addToCart = () => {
    if (robuxAmount > maxAmount) return;
    const bdtPrice = Math.round((robuxAmount / 1000) * rateBdt);
    const usdPrice = Math.round((robuxAmount / 1000) * rateUsd * 100) / 100;
    const product: Product = {
      id: `robux-${robuxAmount}-${Date.now()}`,
      name: `${robuxAmount.toLocaleString()} Robux`,
      price: bdtPrice,
      priceUsd: usdPrice,
      description: `Get ${robuxAmount.toLocaleString()} Robux instantly`,
      category: 'ROBUX',
      image: robuxIcon,
    };
    onAddToCart(product);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        className="mx-auto max-w-3xl lg:max-w-6xl"
      >
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 p-4 shadow-lg shadow-black/25 sm:p-8 lg:p-9 forced-colors:border-[CanvasText]">
          <div className="mb-9 text-center lg:mb-7 lg:flex lg:items-center lg:gap-4 lg:border-b lg:border-white/10 lg:pb-6 lg:text-left">
            <div className="mb-4 inline-flex size-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-neutral-800 lg:mb-0">
              <CategoryArtwork
                category="ROBUX"
                className="size-9 object-contain"
                fallback={<Coins aria-hidden="true" className="size-7 text-amber-300" />}
              />
            </div>
            <div>
              <h1 className="mb-2 text-3xl font-bold text-white lg:mb-1">{t.selectRobux}</h1>
              <p className="text-stone-300">{t.selectRobuxSub}</p>
            </div>
          </div>

          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:grid-rows-[auto_1fr] lg:items-start lg:gap-x-9 lg:gap-y-5">
            <fieldset className="min-w-0">
              <legend className="mb-3.5 text-sm font-semibold text-stone-100">Who is this Robux order for?</legend>
              <div className="grid grid-cols-2 gap-3 sm:gap-4">
                {([{ label: 'For myself', detail: 'Use my Roblox account', icon: User, selected: delivery === 'self', opensDialog: false, action: () => selectDelivery('self') },
                  { label: 'Someone else', detail: 'Send Robux as a gift', icon: Gift, selected: delivery !== 'self', opensDialog: true, action: () => giftDialog.current?.showModal() }]).map(({ label, detail, icon: Icon, selected, opensDialog, action }) => (
                  <button key={label} type="button" aria-pressed={selected} aria-haspopup={opensDialog ? 'dialog' : undefined} onClick={action} className={`group relative flex min-h-28 min-w-0 flex-col items-start gap-2 rounded-2xl border p-3 text-left motion-safe:transition-[translate,scale,border-color,box-shadow,background-color] motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[.98] sm:flex-row sm:items-center sm:gap-3 sm:p-4 ${selected ? 'border-amber-300/65 bg-[#292014] shadow-[inset_0_1px_0_#ffda6533] hover:border-amber-200' : 'border-white/15 bg-neutral-950 hover:border-stone-400 hover:bg-neutral-900'}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl border motion-safe:transition-transform motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110 ${selected ? 'border-amber-300/40 bg-amber-300/10 text-amber-200' : 'border-white/15 bg-neutral-900 text-stone-200'}`}><Icon aria-hidden="true" className="size-4" /></span>
                    <span className="min-w-0 space-y-1">
                      <span className={`block text-sm font-bold ${selected ? 'text-amber-100' : 'text-stone-100'}`}>{label}</span>
                      <span className="block text-sm leading-tight text-stone-300">{detail}</span>
                    </span>
                    <span aria-hidden="true" className={`absolute right-2 top-2 grid size-5 place-items-center rounded-full border sm:right-3 sm:top-3 ${selected ? 'border-amber-300 bg-amber-300 text-neutral-950' : 'border-white/25'}`}>
                      {selected && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                  </button>
                ))}
              </div>
              <div role="status">
                <AnimatePresence initial={false} mode="popLayout">
                  {delivery !== 'self' && <motion.p key={delivery} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2 }} className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200/20 bg-[#211b13] p-3 text-sm text-stone-200">
                    {delivery === 'gift-eligible' ? <LockOpen aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-200" /> : <Lock aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-amber-200" />}
                    <span><strong className="text-amber-100">Gift limit: {maxAmount.toLocaleString()} Robux per order.</strong> Enter the recipient’s username at checkout.</span>
                  </motion.p>}
                </AnimatePresence>
              </div>
            </fieldset>
            {/* Display Section */}
            <div className="overflow-hidden rounded-2xl border border-amber-200/20 bg-neutral-950 shadow-gold-lift">
              <div className="grid grid-cols-2 divide-x divide-white/10 bg-gradient-to-br from-neutral-800/65 via-neutral-900 to-[#211a11]">
                <div className="min-w-0 p-3 sm:p-5">
                  <div className="mb-2 flex min-h-11 flex-wrap items-center content-center gap-x-2 gap-y-1 sm:min-h-7">
                    <CategoryArtwork category="ROBUX" className="size-5 shrink-0 object-contain" fallback={<Coins aria-hidden="true" className="size-5 shrink-0 text-amber-200" />} />
                    <p className="text-sm font-semibold text-stone-200">{t.robuxAmount}</p>
                  </div>
                  <div className="relative overflow-hidden py-0.5">
                  <AnimatePresence mode="popLayout">
                    <motion.p
                      key={robuxAmount}
                      initial={{ y: -12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 12, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="break-words text-[clamp(1.5rem,4.5vw,2.5rem)] font-bold leading-tight tracking-tight text-[#fff4dc] tabular-nums"
                    >
                      {robuxAmount.toLocaleString()}
                    </motion.p>
                  </AnimatePresence>
                  </div>
                </div>
                <div className="min-w-0 p-3 text-right sm:p-5">
                  <div className="mb-2 flex min-h-11 flex-wrap items-center content-center justify-end gap-x-2 gap-y-1 sm:min-h-7">
                    <p className="text-sm font-semibold text-stone-200">{t.price}</p>
                    <span className="rounded-md border border-amber-200/25 bg-amber-300/10 px-1.5 py-0.5 text-xs font-semibold leading-tight text-amber-100">{currency}</span>
                  </div>
                  <div className="relative overflow-hidden py-0.5">
                  <AnimatePresence mode="popLayout">
                    <motion.p
                      key={price}
                      initial={{ y: -12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 12, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="break-words text-[clamp(1.5rem,4.5vw,2.5rem)] font-bold leading-tight tracking-tight text-amber-200 tabular-nums"
                    >
                      {currency === 'USD' ? `$${price.toFixed(2)}` : `৳${price.toLocaleString()}`}
                    </motion.p>
                  </AnimatePresence>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-amber-200/15 bg-neutral-950 px-3 py-3 text-sm sm:px-5">
                <span className="font-semibold text-stone-200">Rate</span>
                <span className="text-stone-300"><strong className="font-semibold text-amber-100 tabular-nums">{currency === 'USD' ? `$${rateUsd}` : `৳${rateBdt}`}</strong> per 1,000 Robux</span>
              </div>
            </div>

            <div className="min-w-0 space-y-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:border-l lg:border-white/10 lg:pl-8">
            {/* Slider */}
            <div>
              <div className="flex justify-between mb-4">
                <span className="text-white/50 text-sm">100 R$</span>
                <span className="text-stone-300 text-sm">{maxAmount.toLocaleString()} R$</span>
              </div>
              <div className="relative py-3">
                {/* Track background */}
                <div className="h-2 bg-white/10 rounded-full overflow-visible relative">
                  {/* Animated fill */}
                  <div
                    ref={fillRef}
                    className="absolute inset-y-0 left-0 rounded-full"
                    style={{
                      width: `${getFillPct(robuxAmount)}%`,
                      background: 'linear-gradient(90deg, #facc15, #ca8a04)',
                      boxShadow: '0 0 8px rgba(250,204,21,0.6)',
                    }}
                  />
                  {/* Shimmer flash on drag */}
                  <div
                    ref={shimmerRef}
                    className="absolute inset-0 rounded-full pointer-events-none"
                    style={{
                      opacity: 0,
                      transition: 'opacity 0.3s',
                      background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.35) 50%, transparent 100%)',
                      backgroundSize: '200% 100%',
                      animation: 'shimmerSlide 0.6s ease forwards',
                    }}
                  />
                </div>

                {/* Glow orb at thumb */}
                <div
                  ref={glowRef}
                  className="absolute top-1/2 pointer-events-none"
                  style={{
                    left: `calc(${getFillPct(robuxAmount)}% - 10px)`,
                    transform: 'translateY(-50%)',
                    width: 20,
                    height: 20,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(250,204,21,0.8) 0%, rgba(250,204,21,0) 70%)',
                    filter: 'blur(4px)',
                  }}
                />

                {/* Native input — invisible but interactive */}
                <input
                  type="range"
                  min={100}
                  max={maxAmount}
                  step={100}
                  aria-label="Robux amount"
                  value={robuxAmount}
                  onChange={handleSlider}
                  className="absolute inset-0 w-full opacity-0 cursor-pointer"
                  style={{ height: '100%' }}
                />

                {/* Custom thumb */}
                <div
                  className="absolute top-1/2 pointer-events-none"
                  style={{
                    left: `calc(${getFillPct(robuxAmount)}% - 10px)`,
                    transform: 'translateY(-50%)',
                  }}
                >
                  {/* Pulse ring */}
                  <div
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'rgba(250,204,21,0.3)',
                      animation: 'thumbPulse 1.8s ease-in-out infinite',
                      borderRadius: '50%',
                      width: 20,
                      height: 20,
                    }}
                  />
                  {/* Thumb dot */}
                  <div
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #fde68a, #d97706)',
                      border: '2px solid #fff',
                      boxShadow: '0 0 10px rgba(250,204,21,0.9), 0 2px 6px rgba(0,0,0,0.5)',
                    }}
                  />
                </div>
              </div>

              {/* Keyframes injected once */}
              <style>{`
                @keyframes thumbPulse {
                  0%, 100% { transform: scale(1); opacity: 0.4; }
                  50% { transform: scale(1.9); opacity: 0; }
                }
                @keyframes shimmerSlide {
                  0% { background-position: -200% 0; }
                  100% { background-position: 200% 0; }
                }
              `}</style>
            </div>

            {/* Custom Input */}
            <div>
              <label htmlFor="custom-robux-amount" className="text-stone-300 text-sm mb-2 block">{t.customAmount}</label>
              <input
                id="custom-robux-amount"
                type="number"
                value={customInput ?? robuxAmount}
                onChange={(e) => {
                  const value = Number(e.target.value);
                  setCustomInput(e.target.value);
                  setLimitMessage(value > maxAmount ? capMessage : '');
                  if (Number.isInteger(value) && value >= 100 && value <= maxAmount) setRobuxAmount(value);
                }}
                onBlur={() => setCustomInput(undefined)}
                className="w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 text-lg text-white transition-colors focus:border-amber-400/65"
                min={100}
                max={maxAmount}
                placeholder="Enter Robux amount"
              />
            </div>

            {/* Quick Select */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[500, 1000, 2500, 5000].map((amount) => (
                <button
                  key={amount}
                  aria-pressed={amount <= maxAmount && robuxAmount === amount}
                  aria-label={`${amount.toLocaleString()} Robux${amount > maxAmount ? ', locked' : ''}`}
                  onClick={() => {
                    if (amount > maxAmount) { setLimitMessage(capMessage); return; }
                    setRobuxAmount(amount); setLimitMessage('');
                  }}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold motion-safe:transition-[scale,translate,background-color,border-color,color] motion-safe:duration-200 motion-safe:hover:-translate-y-px motion-safe:active:scale-95 ${
                    amount <= maxAmount && robuxAmount === amount
                      ? 'border-amber-400/55 bg-neutral-800 text-amber-200'
                      : 'bg-white/5 text-white/70 border-white/10 hover:border-yellow-500/50 hover:text-yellow-400'
                  }`}
                >
                  {amount >= 1000 ? `${amount / 1000}K` : amount}
                  {amount > maxAmount && <Lock aria-hidden="true" className="size-4 text-stone-300" />}
                </button>
              ))}
            </div>
            {limitMessage && <p role="status" className="text-sm text-amber-200">{limitMessage}</p>}
            {delivery === 'self' && !primeVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/25 bg-[#211a12] p-3">
                <p className="text-sm text-stone-200">Prime is required for orders over 500 Robux.</p>
                <Link to="/prime" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-300 px-3 text-sm font-bold text-neutral-950 hover:bg-amber-200"><ShieldCheck aria-hidden="true" className="size-4" /> Verify account</Link>
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={addToCart}
              disabled={customInput !== undefined && (!Number.isInteger(Number(customInput)) || Number(customInput) < 100 || Number(customInput) > maxAmount)}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-amber-200/65 bg-gradient-to-br from-[#ffe284] via-[#ffc94e] to-[#efa733] px-3 py-4 text-base font-bold text-[#211506] inset-shadow-gold-button hover:shadow-[0_8px_20px_-10px_#ffca56a8] motion-safe:transition-shadow disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-none disabled:bg-neutral-800 disabled:text-stone-300"
            >
              <ShoppingCart aria-hidden="true" className="size-5 shrink-0" />
              {t.addToCart} — {currency === 'USD' ? `$${price.toFixed(2)}` : `৳${price.toLocaleString()}`}
            </motion.button>
            </div>
          </div>
        </div>
      </motion.div>

      <dialog ref={giftDialog} aria-labelledby="robux-gift-title" aria-describedby="robux-gift-help" className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-amber-300/35 bg-neutral-950 bg-[radial-gradient(ellipse_at_top_left,#342516,transparent_70%)] p-5 text-stone-100 shadow-2xl backdrop:bg-black/75 backdrop:backdrop-blur-sm motion-safe:open:animate-gift-dialog sm:p-6">
        <span className="mb-4 grid size-12 place-items-center rounded-xl border border-amber-200/30 bg-[#2d2115]"><AlertTriangle aria-hidden="true" className="size-5 text-amber-200" /></span>
        <h2 id="robux-gift-title" className="text-xl font-bold">Can they receive 5,000 Robux at once?</h2>
        <p id="robux-gift-help" className="mt-3 text-sm leading-relaxed text-stone-300">Confirm with the recipient before choosing Yes. If they can’t receive 5,000 Robux at once, or you aren’t sure, choose No to keep the gift limit at 500 Robux.</p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <button autoFocus type="button" onClick={() => selectDelivery('gift-limited')} className={`${giftAction} border-white/20 bg-neutral-900 text-stone-100 hover:border-stone-400 hover:bg-neutral-800`}><Lock aria-hidden="true" className="size-4 shrink-0 text-stone-300" /> No — keep it locked</button>
          <button type="button" onClick={() => selectDelivery('gift-eligible')} className={`${giftAction} border-amber-200/60 bg-gradient-to-br from-[#ffe284] to-[#efa733] text-[#211506] inset-shadow-gold-button hover:shadow-[0_8px_20px_-10px_#ffca56a8]`}><LockOpen aria-hidden="true" className="size-4 shrink-0" /> Yes — unlock</button>
        </div>
      </dialog>
    </>
  );
}
