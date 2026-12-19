import { useState, useRef } from 'react';
import { ShoppingCart, Coins, X, AlertTriangle, Lock, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router';
import { motion, AnimatePresence } from 'motion/react';
import { storefrontCopy as t } from '../storefrontCopy';
import { useCurrency } from '../../contexts/CurrencyContext';
import { useSettings } from '../../contexts/SettingsContext';
import robuxIcon from '../../imports/ea98f8c6c438d2d8136a6751282a153c6b28b892.png';
import type { Product } from '../App';
import { CategoryArtwork } from './CategoryArtwork';
import { useAuth } from '../../contexts/AuthContext';

interface RobuxSelectorProps {
  onAddToCart: (product: Product) => void;
}

export function RobuxSelector({ onAddToCart }: RobuxSelectorProps) {
  const { primeVerified } = useAuth();
  const maxAmount = primeVerified ? 5000 : 500;
  const [selectedAmount, setRobuxAmount] = useState(500);
  const robuxAmount = Math.min(selectedAmount, maxAmount);
  const [customInput, setCustomInput] = useState<string>();
  const [limitMessage, setLimitMessage] = useState('');
  const [showWarning, setShowWarning] = useState(false);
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

  const handleAddToCart = () => {
    if (robuxAmount > 500) {
      setShowWarning(true);
    } else {
      addToCart();
    }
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
    setShowWarning(false);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, type: "spring", stiffness: 100 }}
        className="max-w-3xl mx-auto"
      >
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 p-4 shadow-lg shadow-black/25 sm:p-8 forced-colors:border-[CanvasText]">
          <div className="text-center mb-8">
            <div className="mb-4 inline-flex size-14 items-center justify-center rounded-2xl border border-white/15 bg-neutral-800">
              <CategoryArtwork
                category="ROBUX"
                className="size-9 object-contain"
                fallback={<Coins aria-hidden="true" className="size-7 text-amber-300" />}
              />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">{t.selectRobux}</h1>
            <p className="text-stone-300">{t.selectRobuxSub}</p>
          </div>

          <div className="space-y-8">
            {/* Display Section */}
            <div className="rounded-2xl border border-white/10 bg-neutral-950 p-4 sm:p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-white/60 text-sm mb-1">{t.robuxAmount}</p>
                  <AnimatePresence mode="popLayout">
                    <motion.p
                      key={robuxAmount}
                      initial={{ y: -12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 12, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="text-4xl font-bold text-white"
                    >
                      {robuxAmount.toLocaleString()}
                    </motion.p>
                  </AnimatePresence>
                </div>
                <div className="text-right">
                  <p className="text-white/60 text-sm mb-1">{t.price}</p>
                  <AnimatePresence mode="popLayout">
                    <motion.p
                      key={price}
                      initial={{ y: -12, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: 12, opacity: 0 }}
                      transition={{ type: "spring", stiffness: 300, damping: 22 }}
                      className="text-4xl font-bold text-yellow-400"
                    >
                      {currency === 'USD' ? `$${price.toFixed(2)}` : `৳${price.toLocaleString()}`}
                    </motion.p>
                  </AnimatePresence>
                </div>
              </div>
              <div className="rounded-lg border border-white/10 bg-neutral-900 px-4 py-2">
                <p className="text-yellow-300 text-sm text-center">{currency === 'USD' ? `Rate: $${rateUsd} per 1,000 Robux` : `Rate: ৳${rateBdt} per 1,000 Robux`}</p>
              </div>
            </div>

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
                  setLimitMessage(value > maxAmount ? primeVerified ? 'The maximum per order is 5,000 Robux.' : 'Verify your account to buy more than 500 Robux.' : '');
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
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[500, 1000, 2500, 5000].map((amount) => (
                <button
                  key={amount}
                  aria-pressed={amount <= maxAmount && robuxAmount === amount}
                  aria-label={amount > maxAmount ? `${amount.toLocaleString()} Robux, requires Prime verification` : `${amount.toLocaleString()} Robux`}
                  onClick={() => {
                    if (amount > maxAmount) { setLimitMessage('Verify your account to buy more than 500 Robux.'); return; }
                    setRobuxAmount(amount); setLimitMessage('');
                  }}
                  className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border text-sm font-semibold transition-colors ${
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
            {!primeVerified && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/25 bg-[#211a12] p-3">
                <p className="text-sm text-stone-200">Prime is required for orders over 500 Robux.</p>
                <Link to="/prime" className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-300 px-3 text-sm font-bold text-neutral-950 hover:bg-amber-200"><ShieldCheck aria-hidden="true" className="size-4" /> Verify account</Link>
              </div>
            )}

            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleAddToCart}
              disabled={Boolean(limitMessage) || (customInput !== undefined && (!Number.isInteger(Number(customInput)) || Number(customInput) < 100))}
              className="flex w-full items-center justify-center gap-3 rounded-xl border border-white/15 bg-neutral-800 py-4 text-lg font-bold text-white transition-colors hover:border-amber-400/55 hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-65"
            >
              <ShoppingCart className="size-6 text-amber-300" />
              {t.addToCart} — {currency === 'USD' ? `$${price.toFixed(2)}` : `৳${price.toLocaleString()}`}
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Warning Modal */}
      <AnimatePresence>
        {showWarning && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
              onClick={() => setShowWarning(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 20 }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-lg z-50 px-4"
            >
              <div className="bg-zinc-950 border border-yellow-500/40 rounded-2xl shadow-2xl shadow-yellow-500/10 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-yellow-500/20 bg-yellow-500/5">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-yellow-400" />
                    <span className="text-yellow-400 font-bold text-lg">📢 Robux+ Send Requirement</span>
                  </div>
                  <button onClick={() => setShowWarning(false)} className="text-white/40 hover:text-white transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Body */}
                <div className="px-6 py-5 space-y-4 max-h-[60vh] overflow-y-auto text-sm leading-relaxed">
                  <p className="text-white/80">
                    If you wish to purchase more than <span className="text-yellow-400 font-semibold">500 Robux</span> through the Robux+ Send method, you must enable either <span className="text-yellow-400 font-semibold">Two-Step Verification (2FA)</span> or <span className="text-yellow-400 font-semibold">Enhanced Protection</span> on your Roblox account before the transfer.
                  </p>
                  <p className="text-white/60">
                    This is a Roblox security requirement. Accounts without one of these security features enabled are subject to lower Robux transfer limits and may not be eligible to receive larger Robux+ Send transfers.
                  </p>
                  <p className="text-white/80 font-medium">Before placing your order, please ensure you have:</p>
                  <div className="space-y-2">
                    <div className="flex items-start gap-2 bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-2">
                      <span className="text-green-400 mt-0.5">✅</span>
                      <span className="text-white/80">Two-Step Verification (2FA) enabled  <span className="text-white/40">or</span></span>
                    </div>
                    <div className="flex items-start gap-2 bg-green-500/10 border border-green-500/20 rounded-lg px-4 py-2">
                      <span className="text-green-400 mt-0.5">✅</span>
                      <span className="text-white/80">Enhanced Protection enabled</span>
                    </div>
                  </div>
                  <p className="text-white/50 text-xs">
                    Failure to enable one of these features may delay your order or prevent us from completing the transfer. Thank you for your understanding!
                  </p>
                </div>

                {/* Actions */}
                <div className="px-6 py-5 border-t border-yellow-500/20 flex gap-3">
                  <button
                    onClick={() => setShowWarning(false)}
                    className="flex-1 bg-white/5 hover:bg-white/10 text-white/70 border border-white/10 py-3 px-4 rounded-xl font-semibold transition-colors"
                  >
                    Cancel
                  </button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={addToCart}
                    className="flex-1 bg-gradient-to-r from-yellow-400 to-yellow-600 hover:from-yellow-300 hover:to-yellow-500 text-black font-bold py-3 px-4 rounded-xl transition-colors shadow-lg shadow-yellow-500/20 text-sm leading-snug"
                  >
                    I understand,<br />Add to Cart
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
