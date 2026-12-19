import { useState, useRef, useEffect } from 'react';
import { ShoppingCart, User, LogIn, ChevronDown, Coins, Gamepad2, Gem, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../../contexts/AuthContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import logoImg from '../../imports/ChatGPT_Image_Jul_2__2026__02_14_30_AM.png';
import type { Category } from '../App';
import { CategoryArtwork } from './CategoryArtwork';

const NAV_CATS = [
  { id: 'ROBUX' as Category, label: 'Robux', icon: Coins, activeStyle: 'border-amber-400/45 bg-[#332512] text-amber-100' },
  { id: 'INGAME CURRENCIES' as Category, label: 'In-game', icon: Gamepad2, activeStyle: 'border-red-400/45 bg-[#35171a] text-red-100' },
  { id: 'ACCOUNTS' as Category, label: 'Accounts', icon: User, activeStyle: 'border-emerald-400/45 bg-[#102b22] text-emerald-100' },
  { id: 'LIMITEDS' as Category, label: 'Limiteds', icon: Gem, activeStyle: 'border-purple-400/45 bg-[#2a1b39] text-purple-100' },
];

const controlSize = 'group/control relative inline-flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-xl border px-2 text-sm font-semibold leading-none focus-visible:outline-neutral-200 motion-safe:transition-[translate,scale,background-color,border-color,box-shadow] motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97] sm:px-3';
const neutralControl = 'border-neutral-700 bg-neutral-900 text-neutral-100 hover:border-neutral-400 hover:bg-neutral-800 hover:shadow-[0_4px_14px_#0008] focus-visible:bg-neutral-800 active:bg-neutral-950';
const accountControl = 'border-neutral-600 bg-gradient-to-b from-neutral-700 to-neutral-800 text-white hover:border-neutral-400 hover:from-neutral-600 hover:shadow-[0_4px_14px_#0008] active:from-neutral-800';
const loginControl = 'overflow-hidden border-amber-300/75 bg-gradient-to-br from-[#ffdf5f] via-[#ffb925] to-[#ef8a15] text-[#211407] inset-shadow-gold-button hover:from-[#ffe982] hover:to-[#ffa332] hover:shadow-[0_4px_15px_#ffac3455] active:brightness-95';
const iconSize = 'size-[18px] shrink-0';

interface HeaderProps {
  cartCount: number;
  onCartClick: () => void;
  onLoginClick: () => void;
  onDashboardClick: () => void;
  onLogoClick?: () => void;
  onAdminOpen?: () => void;
  showCategoryBar?: boolean;
  activeCategory?: Category;
  onCategoryChange?: (cat: Category) => void;
}

export function Header({
  cartCount, onCartClick, onLoginClick, onDashboardClick,
  onLogoClick, onAdminOpen, showCategoryBar, activeCategory, onCategoryChange,
}: HeaderProps) {
  const { user } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const [clickCount, setClickCount] = useState(0);
  const clickResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [logoFailed, setLogoFailed] = useState(false);
  const currencyRef = useRef<HTMLDivElement>(null);
  const currencyButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      if (currencyRef.current && !currencyRef.current.contains(e.target as Node))
        setCurrencyOpen(false);
    };
    document.addEventListener('pointerdown', handler);
    document.addEventListener('focusin', handler);
    return () => {
      document.removeEventListener('pointerdown', handler);
      document.removeEventListener('focusin', handler);
      if (clickResetRef.current) clearTimeout(clickResetRef.current);
    };
  }, []);

  const currencies = [
    { value: 'BDT' as const, sign: '৳', name: 'Bangladeshi Taka' },
    { value: 'USD' as const, sign: '$', name: 'US Dollar' },
  ];
  const selected = currencies.find(c => c.value === currency) ?? currencies[0];

  const ADMIN_EMAILS = ['huzip2@gmail.com', 'Ritoshi887@gmail.com'];
  const isAdmin = !!user && ADMIN_EMAILS.some(e => e.toLowerCase() === user.email?.toLowerCase());

  const handleLogoClick = () => {
    onLogoClick?.();
    if (!isAdmin) return;
    const next = clickCount + 1;
    setClickCount(next);
    if (next >= 3) { onAdminOpen?.(); setClickCount(0); if (clickResetRef.current) clearTimeout(clickResetRef.current); return; }
    if (clickResetRef.current) clearTimeout(clickResetRef.current);
    clickResetRef.current = setTimeout(() => setClickCount(0), 1500);
  };

  return (
    <div className="pointer-events-none sticky top-0 z-50">
      <header className="pointer-events-none mx-auto max-w-7xl px-4 pt-2 sm:px-6 sm:pt-3">
        <div className="pointer-events-auto grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 rounded-[1.4rem] border border-amber-200/15 bg-neutral-950/90 bg-[radial-gradient(ellipse_at_35%_0%,#fff5db12,transparent_70%)] px-2.5 pt-2 shadow-[0_10px_24px_-12px_#000c,0_9px_18px_-13px_#e7a65645] inset-shadow-[0_1px_0_#ffffff14] backdrop-blur-xl sm:gap-x-4 sm:px-4 min-[1120px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[1120px]:py-2.5 forced-colors:border-[CanvasText]">
            <button
              type="button"
              onClick={handleLogoClick}
              aria-label="AroStall home"
              className="group flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-xl hover:bg-amber-300/[0.07] focus-visible:bg-amber-300/[0.07] focus-visible:outline-neutral-200 active:bg-amber-300/10 motion-safe:transition-[translate,scale,background-color] motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.97] sm:justify-start sm:px-1.5"
            >
              <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg border border-amber-400/55 bg-neutral-950 font-bold text-amber-300 group-hover:border-amber-200 group-hover:shadow-[0_2px_14px_#ffb32b65] group-focus-visible:border-amber-200 motion-safe:transition-[rotate,scale,border-color,box-shadow] motion-safe:duration-300 motion-safe:group-hover:-rotate-6 motion-safe:group-hover:scale-110 motion-safe:group-active:rotate-0 motion-safe:group-active:scale-100">
                {logoFailed ? 'A' : <img src={logoImg} alt="" onError={() => setLogoFailed(true)} className="size-full object-cover brightness-110 -hue-rotate-[8deg] saturate-150" />}
                <span aria-hidden="true" className="pointer-events-none absolute -inset-y-2 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#fff4b9]/85 to-transparent opacity-0 motion-safe:group-hover:animate-brand-glint" />
              </span>
              <span className="relative hidden whitespace-nowrap text-base font-bold leading-none tracking-tight text-[#fff4dc] group-hover:text-white group-hover:drop-shadow-[0_0_6px_#ffb32b65] group-focus-visible:text-white motion-safe:transition-[color,filter] motion-safe:duration-200 min-[385px]:inline" style={{ fontFamily: "'Cinzel', serif" }}>
                <span className="bg-gradient-to-b from-[#ffe078] via-[#ffbf36] to-[#f59a13] bg-clip-text text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">Aro</span>Stall
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 -bottom-1.5 h-px origin-left scale-x-0 bg-gradient-to-r from-amber-500 via-yellow-200 to-amber-400/25 group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-safe:transition-transform motion-safe:duration-300" />
              </span>
            </button>

            <div className="col-start-2 row-start-1 flex items-center justify-end gap-1 sm:gap-2 min-[1120px]:col-start-3">
              <div ref={currencyRef} className="relative" onKeyDown={event => {
                if (event.key === 'Escape' && currencyOpen) {
                  event.stopPropagation();
                  setCurrencyOpen(false);
                  currencyButton.current?.focus();
                }
              }}>
                <button
                  type="button"
                  ref={currencyButton}
                  onClick={() => setCurrencyOpen(o => !o)}
                  aria-expanded={currencyOpen} aria-label={`Currency: ${selected.value}`}
                  className={`${controlSize} ${neutralControl} aria-expanded:border-neutral-400`}
                >
                  <span className="text-base font-bold text-neutral-100 motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/control:-translate-y-0.5">{selected.sign}</span>
                  <span className="hidden sm:inline">{selected.value}</span>
                  <ChevronDown aria-hidden="true" className={`hidden size-4 text-neutral-300 transition-transform sm:block ${currencyOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {currencyOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.96 }}
                      transition={{ duration: 0.14, type: 'spring', stiffness: 420, damping: 30 }}
                      className="absolute left-0 top-full z-20 mt-2 w-52 rounded-xl border border-neutral-700 bg-neutral-900 p-1.5 shadow-xl shadow-black/45 sm:left-auto sm:right-0"
                    >
                      {currencies.map(c => (
                        <button type="button" key={c.value}
                          onClick={() => { setCurrency(c.value); setCurrencyOpen(false); currencyButton.current?.focus(); }}
                          aria-pressed={currency === c.value}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 text-sm transition-colors focus-visible:outline-neutral-200 ${
                            currency === c.value
                              ? 'bg-neutral-700 text-white hover:bg-neutral-600 active:bg-neutral-800'
                              : 'text-neutral-200 hover:bg-neutral-800 active:bg-neutral-950'
                          }`}
                        >
                          <span className="w-5 shrink-0 text-center text-base font-bold text-neutral-100">{c.sign}</span>
                          <span className="flex-1 text-left text-sm font-medium">{c.name}</span>
                          {currency === c.value && (
                            <Check aria-hidden="true" className="size-4 shrink-0" />
                          )}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <button type="button" onClick={onCartClick} aria-label={`Cart (${cartCount})`}
                className={`${controlSize} ${neutralControl}`}
              >
                <ShoppingCart aria-hidden="true" className={`${iconSize} motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/control:translate-x-0.5 motion-safe:group-hover/control:-rotate-6`} />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && <span aria-hidden="true" className="absolute -right-1 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full border border-neutral-950 bg-neutral-200 px-1 text-xs font-bold tabular-nums text-neutral-950 sm:static sm:border-none">
                  {cartCount > 99 ? '99+' : cartCount}
                </span>}
              </button>

              <button type="button" onClick={user ? onDashboardClick : onLoginClick} aria-label={user ? 'Account Dashboard' : 'Login'}
                className={`${controlSize} ${user ? accountControl : loginControl}`}
              >
                {user ? (
                  <User aria-hidden="true" className={`${iconSize} motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/control:scale-110`} />
                ) : (
                  <>
                    <span aria-hidden="true" className="pointer-events-none absolute -inset-y-2 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#fff4b9]/60 to-transparent opacity-0 motion-safe:group-hover/control:animate-brand-glint" />
                    <LogIn aria-hidden="true" className={`${iconSize} relative motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover/control:translate-x-0.5`} />
                  </>
                )}
                <span className="relative hidden whitespace-nowrap sm:inline">{user ? 'Account' : 'Login'}</span>
              </button>
            </div>

            <nav aria-label="Shop categories" className="col-span-2 mt-2 grid min-w-0 grid-cols-4 gap-0.5 border-t border-neutral-800 py-1.5 sm:gap-1 min-[1120px]:col-span-1 min-[1120px]:col-start-2 min-[1120px]:row-start-1 min-[1120px]:mt-0 min-[1120px]:flex min-[1120px]:justify-center min-[1120px]:border-0 min-[1120px]:py-0">
              {NAV_CATS.map(({ id, icon: Icon, label, activeStyle }) => {
                const active = !!showCategoryBar && activeCategory === id;
                return (
                  <button type="button" key={id} onClick={() => onCategoryChange?.(id)} aria-pressed={active}
                    className={`group/category relative flex min-h-11 min-w-0 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border px-0.5 py-1.5 text-center text-sm font-semibold leading-tight hover:z-10 hover:shadow-[inset_0_0_0_1px_#ffffff24,0_5px_12px_#0008] focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-200 motion-safe:transition-[scale,translate,box-shadow] motion-safe:duration-250 motion-safe:ease-[cubic-bezier(0.2,0.8,0.2,1.12)] motion-safe:hover:-translate-y-0.5 motion-safe:hover:scale-105 motion-safe:active:translate-y-0 motion-safe:active:scale-[0.98] sm:flex-row sm:gap-2 sm:px-2 xl:px-3 ${
                      active ? activeStyle : 'border-transparent text-neutral-300'
                    }`}
                  >
                    <span className="grid size-4 shrink-0 place-items-center motion-safe:transition-transform motion-safe:duration-300 motion-safe:ease-[cubic-bezier(0.2,0.85,0.3,1.5)] motion-safe:group-hover/category:-translate-y-px motion-safe:group-hover/category:-rotate-8 motion-safe:group-hover/category:scale-125 motion-safe:group-active/category:translate-y-0 motion-safe:group-active/category:rotate-0 motion-safe:group-active/category:scale-100">
                      <CategoryArtwork
                        category={id}
                        className="size-4 object-contain"
                        fallback={<Icon aria-hidden="true" className="size-4" />}
                      />
                    </span>
                    <span className="min-w-0 [overflow-wrap:anywhere]">{label}</span>
                  </button>
                );
              })}
            </nav>
        </div>
      </header>
    </div>
  );
}
