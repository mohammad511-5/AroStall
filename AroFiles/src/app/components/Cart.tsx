import { useEffect, useId, useRef, useState } from 'react';
import { X, Minus, Plus, Trash2, ShoppingBag, CreditCard, CheckCircle, AlertCircle, Copy, Check, ArrowLeft, Package, Gift, User } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { useCurrency } from '../../contexts/CurrencyContext';
import { storefrontCopy as t } from '../storefrontCopy';
import { useSettings } from '../../contexts/SettingsContext';
import { supabase } from '../../lib/supabase';
import type { CartItem } from '../App';
import { robuxCap, type RobuxDelivery } from '../robuxDelivery';

type PaymentMethod = 'bkash' | 'nagad';
type Step = 'cart' | 'method' | 'payment' | 'done';

function generateOrderId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let id = 'ARO-';
  for (let i = 0; i < 8; i++) id += chars[Math.floor(Math.random() * chars.length)];
  return id;
}

interface CartProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
  items: CartItem[];
  robuxDelivery: RobuxDelivery;
  onUpdateQuantity: (productId: string, quantity: number) => void;
  onRemoveItem: (productId: string) => void;
  total: number;
  onCheckoutComplete: () => void;
}

const inputCls = "w-full rounded-xl border border-white/20 bg-neutral-950 px-4 py-3 text-sm text-white placeholder:text-stone-400";
const primaryButton = 'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-200/65 bg-gradient-to-br from-[#ffe284] via-[#ffc94e] to-[#efa733] px-4 py-3 text-sm font-bold text-[#211506] inset-shadow-gold-button enabled:hover:shadow-[0_8px_20px_-10px_#ffca56a8] motion-safe:transition-[translate,scale,box-shadow] motion-safe:duration-200 motion-safe:enabled:hover:-translate-y-px motion-safe:enabled:active:scale-[.98] disabled:cursor-not-allowed disabled:border-white/15 disabled:bg-none disabled:bg-neutral-800 disabled:text-stone-300 disabled:inset-shadow-none';
const recipientPanel = 'rounded-2xl border border-amber-200/20 bg-gradient-to-br from-[#251d13] to-neutral-900 p-3.5 text-sm text-stone-200';
const quantityControl = 'grid size-11 shrink-0 place-items-center rounded-lg text-stone-200 hover:bg-white/10 hover:text-white';
const checkoutSteps = [
  { id: 'cart', label: 'Cart' },
  { id: 'method', label: 'Method' },
  { id: 'payment', label: 'Payment' },
] as const;

function CartThumbnail({ src }: { src: string }) {
  const [failed, setFailed] = useState<string>();
  return (
    <div className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-xl border border-white/10 bg-neutral-950 sm:size-16">
      {src && src !== failed
        ? <img src={src} alt="" onError={() => setFailed(src)} className="size-full object-contain p-1.5" />
        : <Package aria-hidden="true" className="size-6 text-stone-400" />}
    </div>
  );
}

export function Cart({ isOpen, onClose, onLogin, items, robuxDelivery, onUpdateQuantity, onRemoveItem, total, onCheckoutComplete }: CartProps) {
  const { user, primeVerified } = useAuth();
  const navigate = useNavigate();
  const { currency } = useCurrency();
  const { settings } = useSettings();

  const CRYPTO_WALLETS = [
    { id: 'usdt_bep20', name: 'USDT (BEP20)', symbol: 'USDT', address: settings.wallet_usdt_bep20, color: 'bg-green-500' },
    { id: 'usdt_erc20', name: 'USDT (ERC20)', symbol: 'USDT', address: settings.wallet_usdt_erc20, color: 'bg-blue-500' },
    { id: 'usdt_trc20', name: 'USDT (TRC20)', symbol: 'USDT', address: settings.wallet_usdt_trc20, color: 'bg-red-500' },
    { id: 'btc', name: 'Bitcoin (BTC)', symbol: 'BTC', address: settings.wallet_btc, color: 'bg-orange-500' },
    { id: 'ltc', name: 'Litecoin (LTC)', symbol: 'LTC', address: settings.wallet_ltc, color: 'bg-gray-400' },
    { id: 'eth_erc20', name: 'Ethereum (ETH)', symbol: 'ETH', address: settings.wallet_eth, color: 'bg-purple-500' },
  ];

  const nagadEnabled = settings.nagad_enabled === 'true';
  const [step, setStep] = useState<Step>('cart');
  const [method, setMethod] = useState<PaymentMethod | null>(null);
  const [cryptoWallet, setCryptoWallet] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedCrypto, setCopiedCrypto] = useState(false);
  const [txId, setTxId] = useState('');
  const [phone, setPhone] = useState('');
  const [robloxUser, setRobloxUser] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [orderId, setOrderId] = useState(() => generateOrderId());
  const [showUsernameConfirm, setShowUsernameConfirm] = useState(false);
  const [submittedRecipient, setSubmittedRecipient] = useState('');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const fieldId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
    if (!isOpen && dialog?.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: 0 });
  }, [step]);

  const robuxItems = items.filter(item => item.category === 'ROBUX');
  const robuxTotal = robuxItems.reduce((sum, item) => {
    const amount = Number(item.name.replace(/,/g, '').trim().match(/^\d+/)?.[0]);
    return sum + (Number.isFinite(amount) ? amount * item.quantity : 0);
  }, 0);
  const selfDelivery = robuxItems.length > 0 && robuxDelivery === 'self';
  const gift = robuxItems.length > 0 && !selfDelivery;
  const recipient = (selfDelivery ? user?.robloxUsername ?? '' : robloxUser ?? (gift ? '' : user?.robloxUsername ?? '')).trim();
  const validRecipient = gift || selfDelivery ? /^[a-z0-9_]{3,20}$/i.test(recipient) : !!recipient;
  const giftToSelf = gift && !!recipient && recipient.toLowerCase() === user?.robloxUsername?.toLowerCase();
  const capBlocked = robuxTotal > robuxCap(robuxDelivery, primeVerified);
  const primeBlocked = capBlocked && selfDelivery;
  const aboveMaximum = robuxTotal > 5000;
  const itemCount = items.reduce((count, item) => count + item.quantity, 0);
  const stepIndex = checkoutSteps.findIndex(({ id }) => id === step);

  const paymentNumber = method === 'nagad' ? (settings.nagad_number ?? settings.bkash_number) : settings.bkash_number;
  const selectedWallet = CRYPTO_WALLETS.find(w => w.id === cryptoWallet);
  const totalUsd = currency === 'USD'
    ? items.reduce((sum, item) => sum + ((item.priceUsd ?? item.price / 116) * item.quantity), 0)
    : total;
  const displayTotal = currency === 'USD' ? `$${totalUsd.toFixed(2)}` : `৳${total.toLocaleString()}`;

  const handleClose = () => {
    if (sending) return;
    onClose();
    setStep('cart'); setMethod(null); setCryptoWallet(null); setCopied(false); setCopiedCrypto(false);
    setTxId(''); setPhone(''); setRobloxUser(null); setError(''); setShowUsernameConfirm(false);
    setSubmittedRecipient(''); setOrderId(generateOrderId());
  };

  const copyNumber = () => {
    navigator.clipboard.writeText(paymentNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const copyCryptoAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    setCopiedCrypto(true);
    setTimeout(() => setCopiedCrypto(false), 2000);
  };

  const canPay = () => {
    if (!user || !items.length) { setStep('cart'); return false; }
    if (capBlocked || (selfDelivery && !validRecipient)) { setStep('cart'); return false; }
    return true;
  };

  const openPayment = () => {
    if (!canPay()) return false;
    setError('');
    setStep('payment');
    return true;
  };

  const selectMethod = (m: PaymentMethod) => {
    if (openPayment()) setMethod(m);
  };

  const handleSubmit = async () => {
    if (sending || !canPay() || !user) return;
    if (currency === 'USD' ? !selectedWallet?.address : !method || (method === 'nagad' && !nagadEnabled)) {
      setError('Choose an available payment method.');
      setStep('method');
      return;
    }
    if (!txId.trim()) { setError('Transaction ID is required'); return; }
    if (!phone.trim()) { setError('Phone/contact is required'); return; }
    if (!validRecipient) { setError('Enter a valid Roblox username.'); return; }
    if (giftToSelf) { setError('To buy for your own Roblox account, choose For myself in the Robux picker.'); return; }

    setSending(true);
    setError('');

    try {
      const { error: dbError } = await supabase.from('orders').insert({
        order_id: orderId,
        user_id: user.id,
        user_email: user.email,
        user_name: user.name,
        items,
        total,
        payment_method: currency === 'USD' ? (selectedWallet?.name ?? 'crypto') : method,
        tx_id: txId,
        phone,
        roblox_user: recipient,
        robux_delivery: robuxItems.length ? robuxDelivery : 'self',
        status: 'pending',
      });

      if (dbError) {
        setError('Failed to submit order: ' + dbError.message);
      } else {
        setSubmittedRecipient(recipient);
        setStep('done');
        onCheckoutComplete();
      }
    } catch (e: any) {
      setError('Unexpected error: ' + (e?.message ?? 'Please try again.'));
    } finally {
      setSending(false);
    }
  };

  return (
    <dialog ref={dialogRef} aria-labelledby="cart-title"
      onCancel={event => { event.preventDefault(); handleClose(); }}
      onClick={event => { if (event.target === event.currentTarget) handleClose(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-md overflow-visible border-0 bg-transparent p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      {isOpen && (
          <motion.div
            initial={{ x: '100%' }} animate={{ x: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="flex h-full w-full flex-col overflow-hidden bg-[#111110] sm:rounded-l-3xl sm:border sm:border-r-0 sm:border-amber-200/20"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-br from-[#292119] via-[#1a1917] to-[#151514] px-4 py-4 sm:px-5">
              <div className="flex items-center gap-2">
                {step !== 'cart' && step !== 'done' && (
                  <button aria-label="Go back one checkout step" disabled={sending} onClick={() => {
                    setError(''); setShowUsernameConfirm(false);
                    if (step === 'method') setStep('cart');
                    else if (step === 'payment') setStep('method');
                  }} className="grid size-11 shrink-0 place-items-center rounded-xl text-stone-300 hover:text-yellow-300">
                    <ArrowLeft className="w-5 h-5" />
                  </button>
                )}
                <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-amber-200/20 bg-amber-300/10">
                  <ShoppingBag aria-hidden="true" className="size-5 text-yellow-300" />
                </span>
                <h2 id="cart-title" className="text-lg font-bold text-white sm:text-xl">
                  {step === 'cart' && t.shoppingCart}
                  {step === 'method' && 'Select Payment'}
                  {step === 'payment' && (currency === 'USD'
                    ? `Pay with ${selectedWallet?.name ?? 'Crypto'}`
                    : method === 'bkash' ? 'Pay via bKash' : 'Pay via Nagad')}
                  {step === 'done' && 'Order Placed!'}
                </h2>
              </div>
              <button aria-label="Close cart" disabled={sending} onClick={handleClose} className="grid size-11 shrink-0 place-items-center rounded-xl text-stone-300 hover:bg-white/10 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {step !== 'done' && (
              <ol aria-label="Checkout progress" className="grid shrink-0 grid-cols-3 gap-2 border-b border-white/10 px-4 py-3 sm:px-5">
                {checkoutSteps.map(({ id, label }, index) => (
                  <li key={id} aria-current={step === id ? 'step' : undefined}
                    className={`border-b-2 pb-2 text-center text-sm font-semibold ${step === id ? 'border-amber-300 text-amber-200' : index < stepIndex ? 'border-amber-300/40 text-stone-200' : 'border-white/10 text-stone-400'}`}>
                    {label}
                  </li>
                ))}
              </ol>
            )}

            {/* Body */}
            <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <AnimatePresence mode="wait">

                {/* ── CART ── */}
                {step === 'cart' && (
                  <motion.div key="cart" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="p-5 space-y-4">
                    {robuxItems.length > 0 && <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, delay: 0.05 }} className={`${recipientPanel} flex items-start gap-3`}>
                      {gift ? <Gift aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-200" /> : <User aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-200" />}
                      <div><p className="font-bold text-amber-100">{gift ? 'Gift order' : 'For myself'}</p><p className="mt-0.5">{gift ? 'Enter the recipient’s Roblox username at payment.' : 'Robux will go to the username on your AroStall account.'}</p></div>
                    </motion.div>}
                    {items.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-white/20 px-5 py-12 text-center sm:py-16">
                        <ShoppingBag aria-hidden="true" className="mx-auto mb-4 size-10 text-amber-200" />
                        <h3 className="text-lg font-semibold">Your cart is empty</h3>
                        <p className="mt-2 text-sm text-stone-300">Add something from the marketplace to get started.</p>
                        <button onClick={handleClose} className="mt-4 min-h-11 rounded-xl border border-white/20 px-4 text-sm font-semibold hover:bg-white/10">Continue shopping</button>
                      </div>
                    ) : (
                      <ul aria-label="Items in your cart" className="space-y-3">
                        {items.map(item => (
                          <li key={item.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-2xl border border-white/10 bg-neutral-900 p-3">
                            <CartThumbnail src={item.image} />
                            <div className="min-w-0">
                              <h3 className="break-words text-sm font-semibold text-white">{item.name}</h3>
                              <p className="mt-1 break-words text-sm font-semibold tabular-nums text-yellow-200">
                                {currency === 'USD'
                                  ? `$${((item.priceUsd ?? item.price / 116) * item.quantity).toFixed(2)}`
                                  : `৳${(item.price * item.quantity).toLocaleString()}`}
                              </p>
                            </div>
                            <div className="col-span-2 flex items-center justify-end gap-2 border-t border-white/10 pt-1">
                              {item.category !== 'ROBUX' && (
                                <div className="mr-auto flex items-center rounded-xl bg-neutral-950">
                                  <button aria-label={`Decrease quantity of ${item.name}`} onClick={() => onUpdateQuantity(item.id, item.quantity - 1)} className={quantityControl}><Minus aria-hidden="true" className="size-4" /></button>
                                  <span className="min-w-7 text-center text-sm tabular-nums" aria-label={`Quantity: ${item.quantity}`}>{item.quantity}</span>
                                  <button aria-label={`Increase quantity of ${item.name}`} onClick={() => onUpdateQuantity(item.id, item.quantity + 1)} className={quantityControl}><Plus aria-hidden="true" className="size-4" /></button>
                                </div>
                              )}
                              <button aria-label={`Remove ${item.name}`} onClick={() => onRemoveItem(item.id)} className={`${quantityControl} text-red-300 hover:text-red-200`}>
                                <Trash2 aria-hidden="true" className="size-4" />
                              </button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}

                {/* ── METHOD SELECT ── */}
                {step === 'method' && (
                  <motion.div key="method" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="p-5 space-y-4">
                    <p className="mb-2 text-sm text-stone-300">Choose your payment method.</p>
                    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                    {currency === 'USD' ? (
                      CRYPTO_WALLETS.map(wallet => (
                        <motion.button
                          key={wallet.id}
                          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                          onClick={() => { if (openPayment()) setCryptoWallet(wallet.id); }}
                          className="w-full bg-white/5 hover:bg-white/10 border border-yellow-500/20 hover:border-yellow-500/50 rounded-xl p-5 flex items-center gap-4 transition-all"
                        >
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-sm text-white ${wallet.color}`}>
                            {wallet.symbol}
                          </div>
                          <div className="text-left min-w-0">
                            <p className="text-white font-bold">{wallet.name}</p>
                            <p className="text-white/30 text-xs truncate">{wallet.address.slice(0, 20)}...</p>
                          </div>
                          <div className="ml-auto text-yellow-400/50 flex-shrink-0">→</div>
                        </motion.button>
                      ))
                    ) : (
                      <>
                        <motion.button
                          key="bkash"
                          whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                          onClick={() => selectMethod('bkash')}
                          className="w-full bg-white/5 hover:bg-white/10 border border-yellow-500/20 hover:border-yellow-500/50 rounded-xl p-5 flex items-center gap-4 transition-all"
                        >
                          <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg bg-pink-600 text-white">bK</div>
                          <div className="text-left">
                            <p className="text-white font-bold">bKash</p>
                            <p className="text-white/40 text-xs">Send to: {settings.bkash_number}</p>
                          </div>
                          <div className="ml-auto text-yellow-400/50">→</div>
                        </motion.button>
                        <div className="relative">
                          <motion.button
                            key="nagad"
                            whileHover={nagadEnabled ? { scale: 1.02 } : {}}
                            whileTap={nagadEnabled ? { scale: 0.98 } : {}}
                            onClick={() => nagadEnabled ? selectMethod('nagad') : undefined}
                            className={`w-full bg-white/5 border border-yellow-500/20 rounded-xl p-5 flex items-center gap-4 transition-all ${nagadEnabled ? 'hover:bg-white/10 hover:border-yellow-500/50 cursor-pointer' : 'opacity-50 cursor-not-allowed'}`}
                          >
                            <div className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg bg-orange-500 text-white">N</div>
                            <div className="text-left">
                              <p className="text-white font-bold">Nagad</p>
                              <p className="text-white/40 text-xs">{nagadEnabled ? `Send to: ${settings.nagad_number ?? settings.bkash_number}` : 'Coming soon'}</p>
                            </div>
                            {nagadEnabled && <div className="ml-auto text-yellow-400/50">→</div>}
                          </motion.button>
                          {!nagadEnabled && <div className="absolute top-2 right-2 bg-yellow-500 text-black text-xs font-black px-2 py-0.5 rounded-full">COMING SOON</div>}
                        </div>
                      </>
                    )}
                  </motion.div>
                )}

                {/* ── PAYMENT FORM ── */}
                {step === 'payment' && (currency === 'USD' ? !!selectedWallet : !!method) && (
                  <motion.div key="payment" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.25 }} className="p-5 space-y-5">
                    {/* Amount & address/number */}
                    <div className="space-y-4 rounded-2xl border border-amber-200/25 bg-[#211b13] p-4 sm:p-5">
                      <div className="text-center">
                        <p className="mb-1 text-sm font-semibold text-stone-300">Send exactly</p>
                        <p className="break-all text-3xl font-bold tabular-nums text-yellow-200">{displayTotal}</p>
                      </div>
                      <div className="h-px bg-yellow-500/20" />
                      {currency === 'USD' && selectedWallet ? (
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wider mb-2">{selectedWallet.name} Address</p>
                          <div className="flex items-center gap-3 bg-white/5 rounded-lg px-4 py-3 border border-yellow-500/20">
                            <span className="text-white font-mono text-xs flex-1 break-all">{selectedWallet.address}</span>
                            <motion.button
                              whileTap={{ scale: 0.9 }}
                              onClick={() => copyCryptoAddress(selectedWallet.address)}
                              className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg transition-all flex-shrink-0 ${copiedCrypto ? 'bg-green-500/20 text-green-400 border border-green-500/40' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 hover:bg-yellow-500/30'}`}
                            >
                              {copiedCrypto ? <><Check className="w-3.5 h-3.5" />Copied!</> : <><Copy className="w-3.5 h-3.5" />Copy</>}
                            </motion.button>
                          </div>
                        </div>
                      ) : (
                        <div>
                          <p className="text-white/50 text-xs uppercase tracking-wider mb-2">
                            {method === 'bkash' ? 'bKash' : 'Nagad'} Number
                          </p>
                          <div className="flex items-center gap-3 bg-white/5 rounded-lg px-4 py-3 border border-yellow-500/20">
                            <span className="text-white font-bold text-lg flex-1 tracking-wider">{paymentNumber}</span>
                            <motion.button
                              whileTap={{ scale: 0.9 }}
                              onClick={copyNumber}
                              className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-lg transition-all ${copied ? 'bg-green-500/20 text-green-400 border border-green-500/40' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 hover:bg-yellow-500/30'}`}
                            >
                              {copied ? <><Check className="w-3.5 h-3.5" />Copied!</> : <><Copy className="w-3.5 h-3.5" />Copy</>}
                            </motion.button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Instructions */}
                    <div className="space-y-1 rounded-2xl border border-white/10 bg-neutral-900 p-4 text-sm leading-relaxed text-stone-300">
                      {currency === 'USD' && selectedWallet ? (
                        <>
                          <p>1. Open your crypto wallet</p>
                          <p>2. Send exactly <span className="text-yellow-400 font-semibold">${totalUsd.toFixed(2)}</span> to the wallet address above</p>
                          <p>3. Copy your <span className="text-white/80">Transaction Hash/ID</span> from the confirmation</p>
                          <p>4. Fill in the details below and submit</p>
                        </>
                      ) : (
                        <>
                          <p>1. Open {method === 'bkash' ? 'bKash' : 'Nagad'} app → Send Money</p>
                          <p>2. Enter the number above and send <span className="text-yellow-400 font-semibold">৳{total.toLocaleString()}</span></p>
                          <p>3. Copy your <span className="text-white/80">Transaction ID</span> from the confirmation</p>
                          <p>4. Fill in the details below and submit</p>
                        </>
                      )}
                    </div>

                    {/* Fields */}
                    <div className="space-y-3">
                      <div>
                        <label htmlFor={`${fieldId}-tx`} className="mb-1.5 block text-sm font-semibold text-stone-200">
                          {currency === 'USD' ? 'Transaction Hash/ID' : 'Transaction ID'}
                        </label>
                        <input id={`${fieldId}-tx`} value={txId} onChange={e => setTxId(e.target.value)} className={inputCls} placeholder={currency === 'USD' ? 'e.g. 0xabc123…' : 'e.g. 8N7A2KQX1P'} />
                      </div>
                      <div>
                        <label htmlFor={`${fieldId}-contact`} className="mb-1.5 block text-sm font-semibold text-stone-200">
                          {currency === 'USD' ? 'Your Email or Contact' : 'Phone Number (sent from)'}
                        </label>
                        <input id={`${fieldId}-contact`} inputMode={currency === 'USD' ? 'text' : 'tel'} value={phone} onChange={e => setPhone(e.target.value)} className={inputCls} placeholder={currency === 'USD' ? 'e.g. user@email.com' : 'e.g. 01712345678'} />
                      </div>
                      {selfDelivery ? (
                        <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`${recipientPanel} flex items-start gap-3`}>
                          <User aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-amber-200" />
                          <span>Deliver to your Roblox account: <strong className="block break-all text-amber-200">@{recipient}</strong></span>
                        </motion.p>
                      ) : (
                        <motion.div initial={gift ? { opacity: 0, y: 6 } : false} animate={{ opacity: 1, y: 0 }} className={gift ? recipientPanel : undefined}>
                          <label htmlFor={`${fieldId}-username`} className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-stone-200">{gift && <Gift aria-hidden="true" className="size-4 shrink-0 text-amber-200" />}{gift ? 'Recipient’s Roblox username' : 'Your Roblox username'}</label>
                          <input id={`${fieldId}-username`} autoCapitalize="none" spellCheck={false} maxLength={20} value={robloxUser ?? (gift ? '' : user?.robloxUsername ?? '')} onChange={e => { setRobloxUser(e.target.value); setShowUsernameConfirm(false); setError(''); }} className={inputCls} placeholder="e.g. CoolPlayer123" />
                        </motion.div>
                      )}
                    </div>

                    {error && (
                      <motion.div role="alert" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="bg-red-500/10 border border-red-500/40 rounded-lg p-3 flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
                        <p className="text-red-300 text-sm">{error}</p>
                      </motion.div>
                    )}

                    <motion.button
                      whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => {
                        if (!canPay()) return;
                        if (!txId.trim()) { setError('Transaction ID is required'); return; }
                        if (!phone.trim()) { setError('Phone/contact is required'); return; }
                        if (!validRecipient) { setError('Enter a valid Roblox username.'); return; }
                        if (giftToSelf) { setError('To buy for your own Roblox account, choose For myself in the Robux picker.'); return; }
                        setError('');
                        if (selfDelivery) void handleSubmit();
                        else setShowUsernameConfirm(true);
                      }}
                      disabled={sending || showUsernameConfirm}
                      className={primaryButton}
                    >
                      {sending ? 'Submitting…' : 'I’ve sent the payment'}
                    </motion.button>

                    {/* Inline delivery confirmation */}
                    <AnimatePresence>
                      {showUsernameConfirm && (
                          <motion.div
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            role="group"
                            aria-labelledby="cart-username-confirm"
                          >
                            <div className="bg-zinc-950 border border-yellow-500/40 rounded-2xl overflow-hidden shadow-2xl shadow-yellow-500/10">
                              <div className="px-6 pt-6 pb-4 text-center">
                                <div className="w-12 h-12 bg-yellow-500/10 border border-yellow-500/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                  <span className="text-2xl">⚠️</span>
                                </div>
                                <h3 id="cart-username-confirm" className="text-white font-bold text-lg mb-2">Confirm Username</h3>
                                <p className="text-white/60 text-sm leading-relaxed">
                                  Check that this is the Roblox account you want us to deliver to.
                                </p>
                                <p className="text-yellow-400 font-black text-xl my-2 tracking-wide break-all">
                                  @{recipient}
                                </p>
                              </div>
                              <div className="px-6 pb-6 flex gap-3">
                                <button
                                  autoFocus
                                  onClick={() => setShowUsernameConfirm(false)}
                                  className="flex-1 bg-white/5 hover:bg-white/10 text-white/70 border border-white/10 py-3 rounded-xl font-semibold transition-colors"
                                >
                                  Go Back
                                </button>
                                <motion.button
                                  whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                  onClick={() => { setShowUsernameConfirm(false); handleSubmit(); }}
                                  disabled={sending}
                                  className="flex-1 bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-black py-3 rounded-xl transition-all shadow-lg shadow-yellow-500/20"
                                >
                                  Yes, Confirm
                                </motion.button>
                              </div>
                            </div>
                          </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                )}

                {/* ── DONE ── */}
                {step === 'done' && (
                  <motion.div key="done" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 text-center flex flex-col items-center justify-center h-full">
                    <motion.div
                      initial={{ scale: 0 }} animate={{ scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
                      className="w-20 h-20 bg-green-500/10 border border-green-500/30 rounded-full flex items-center justify-center mb-6"
                    >
                      <CheckCircle className="w-10 h-10 text-green-400" />
                    </motion.div>
                    <h3 className="text-2xl font-bold text-white mb-2">Order Submitted!</h3>
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl px-5 py-3 mb-4">
                      <p className="text-white/40 text-xs uppercase tracking-wider mb-1">Your Order ID</p>
                      <p className="text-yellow-400 font-black text-xl tracking-widest">{orderId}</p>
                    </div>
                    <p className="text-white/50 text-sm mb-2">Your payment details have been sent to us.</p>
                    <p className="mb-8 text-sm text-stone-300">We'll deliver to <span className="break-all text-yellow-300">@{submittedRecipient}</span>. Track the order in your dashboard.</p>
                    <motion.button
                      whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                      onClick={handleClose}
                      className="bg-gradient-to-r from-yellow-400 to-yellow-600 text-black font-bold px-8 py-3 rounded-xl shadow-lg shadow-yellow-500/20"
                    >
                      Close
                    </motion.button>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

            {/* Footer — only on cart step */}
            {step === 'cart' && items.length > 0 && (
              <div className="shrink-0 border-t border-amber-200/20 bg-[#1c1915] px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-white">Order total</p>
                    <p className="mt-1 text-sm text-stone-300">{itemCount} {itemCount === 1 ? 'item' : 'items'}</p>
                  </div>
                  <p className="break-all text-2xl font-bold tabular-nums text-yellow-200">{displayTotal}</p>
                </div>
                {capBlocked && <p role="status" className="mb-3 text-sm text-amber-200">{aboveMaximum ? 'The maximum per order is 5,000 Robux. Remove a Robux item to continue.' : gift ? 'This gift is capped at 500 Robux. Remove a Robux item or confirm eligibility in the Robux picker.' : 'Verify your account with Prime to buy more than 500 Robux.'}</p>}
                {user && selfDelivery && !validRecipient && <p className="mb-3 text-sm text-amber-200">Log in with your Roblox username before checking out.</p>}
                <button
                  disabled={aboveMaximum || (gift && capBlocked)}
                  onClick={() => {
                    if (primeBlocked) { handleClose(); void navigate('/prime'); return; }
                    if (!user || (selfDelivery && !validRecipient)) { handleClose(); onLogin(); return; }
                    setError(''); setStep('method');
                  }}
                  className={primaryButton}
                >
                  <CreditCard className="w-5 h-5" />
                  {primeBlocked && !aboveMaximum ? 'Verify account' : user && (!selfDelivery || validRecipient) ? t.checkout : t.loginToCheckout}
                </button>
              </div>
            )}
          </motion.div>
      )}
    </dialog>
  );
}
