import { useState, useEffect, useRef, type FormEvent } from 'react';
import { X, User, LogOut, Package, Clock, CheckCircle, Truck, ArrowRight, ShieldCheck, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { Link } from 'react-router';
import { useAuth } from '../../contexts/AuthContext';
import { storefrontCopy as t } from '../storefrontCopy';
import { supabase } from '../../lib/supabase';

interface Order {
  orderId: string;
  items: Array<{ name: string; price: number; quantity: number }>;
  total: number;
  paymentMethod: string;
  robloxUser: string;
  txId: string;
  status: 'pending' | 'delivered';
  createdAt: string;
  deliveredAt?: string;
}

interface UserDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export function UserDashboard({ isOpen, onClose }: UserDashboardProps) {
  const { user, logout, accessToken, primeVerified, addRobloxUsername } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const verifyLink = useRef<HTMLAnchorElement>(null);
  const [editingRoblox, setEditingRoblox] = useState(false);
  const [username, setUsername] = useState('');
  const [savingUsername, setSavingUsername] = useState(false);
  const [usernameError, setUsernameError] = useState('');

  useEffect(() => {
    if (!isOpen || (editingRoblox && user?.robloxUsername)) {
      if (isOpen) verifyLink.current?.focus();
      setEditingRoblox(false);
      setUsername('');
      setUsernameError('');
    }
  }, [isOpen, editingRoblox, user?.robloxUsername]);

  async function saveUsername(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingUsername) return;
    setSavingUsername(true);
    setUsernameError('');
    try {
      const result = await addRobloxUsername(username);
      if (!result.success) setUsernameError(result.error ?? 'Couldn’t save your Roblox username.');
    } finally {
      setSavingUsername(false);
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current;
    if (isOpen && dialog && !dialog.open) dialog.showModal();
    else if (!isOpen && dialog?.open) dialog.close();
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && accessToken) {
      fetchOrders();
    }
  }, [isOpen, accessToken]);

  async function fetchOrders() {
    if (!user) return;
    setLoading(true);
    setFailed(false);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setOrders((data ?? []).map(mapRow));
    } catch (e) {
      setFailed(true);
      console.error('Error fetching orders:', e);
    } finally {
      setLoading(false);
    }
  }

  function mapRow(r: any): Order {
    return {
      orderId: r.order_id,
      items: r.items ?? [],
      total: r.total,
      paymentMethod: r.payment_method,
      robloxUser: r.roblox_user,
      txId: r.tx_id,
      status: r.status,
      createdAt: r.created_at,
      deliveredAt: r.delivered_at,
    };
  }

  async function handleLogout() {
    await logout();
    onClose();
  }

  return (
    <dialog ref={dialogRef} aria-labelledby="dashboard-title" onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-full max-w-2xl overflow-hidden border-0 bg-transparent p-0 text-white backdrop:bg-black/70 backdrop:backdrop-blur-sm sm:rounded-l-3xl">
    {isOpen && (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.2 }}
        className="h-full overflow-y-auto overscroll-contain bg-[#111110] sm:rounded-l-3xl sm:border sm:border-r-0 sm:border-amber-200/20">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-amber-200/20 bg-[#1d1914] px-4 py-3 sm:px-6">
          <h2 id="dashboard-title" className="flex items-center gap-2 text-xl font-bold text-[#fff4dc]">
            <User aria-hidden="true" className="size-5 text-amber-300" />
            {t.accountDashboard}
          </h2>
          <button
            onClick={onClose}
            aria-label="Close account dashboard"
            className="grid size-11 shrink-0 place-items-center rounded-xl text-stone-300 hover:text-yellow-300"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="space-y-5 p-4 sm:p-6">
          {/* User Profile */}
          <div className="rounded-2xl border border-amber-200/20 bg-gradient-to-br from-[#292117] to-[#151411] p-4 sm:p-6">
            <p className="mb-2 text-sm font-semibold text-amber-200">{t.profileInfo}</p>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="break-all text-2xl font-bold text-[#fff4dc]">{user?.name}</h3>
              <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${primeVerified ? 'border-amber-200/40 bg-amber-300/10 text-amber-200' : 'border-white/15 bg-neutral-900 text-stone-200'}`}>
                <ShieldCheck aria-hidden="true" className="size-4" /> {primeVerified ? 'PRIME verified' : 'Not Prime verified'}
              </span>
            </div>
            <div className="grid gap-4 rounded-xl border border-white/10 bg-neutral-950/60 p-4 sm:grid-cols-2">
              <div>
                <p className="text-sm text-stone-300">Roblox username</p>
                <p role="status" className="break-all font-semibold text-white">{user?.robloxUsername ? `@${user.robloxUsername}` : 'Not set'}</p>
              </div>
              <div>
                <p className="text-sm text-stone-300">{ t.email }</p>
                <p className="break-all text-white">{user?.email}</p>
              </div>
              <div>
                <p className="text-sm text-stone-300">{t.memberSince}</p>
                <p className="text-white/80">
                  {user?.createdAt
                    ? new Date(user.createdAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })
                    : 'N/A'}
                </p>
              </div>
            </div>

            {user && !user.robloxUsername && editingRoblox && (
              <form onSubmit={saveUsername} className="mt-4 space-y-3 rounded-xl border border-amber-200/20 bg-neutral-950/60 p-4" aria-busy={savingUsername}>
                <label htmlFor="dashboard-roblox-username" className="block text-sm font-semibold text-stone-100">Roblox username</label>
                <p id="dashboard-roblox-help" className="text-sm text-stone-300">Enter your Roblox username, not your display name.</p>
                <input autoFocus id="dashboard-roblox-username" autoCapitalize="none" spellCheck={false} required maxLength={20}
                  aria-describedby={usernameError ? 'dashboard-roblox-help dashboard-roblox-error' : 'dashboard-roblox-help'}
                  aria-invalid={!!usernameError} value={username} onChange={event => { setUsername(event.target.value); setUsernameError(''); }}
                  className="min-h-12 w-full rounded-xl border border-white/25 bg-neutral-950 px-3 text-base text-white placeholder:text-stone-400" placeholder="e.g. CoolPlayer123" />
                {usernameError && <p id="dashboard-roblox-error" role="alert" className="text-sm text-red-200">{usernameError}</p>}
                <button type="submit" disabled={savingUsername} className="min-h-11 rounded-xl bg-amber-300 px-4 text-sm font-bold text-neutral-950 hover:bg-amber-200 disabled:cursor-wait disabled:bg-amber-200">{savingUsername ? 'Saving…' : 'Save Roblox username'}</button>
              </form>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-2">
            {user && !user.robloxUsername && !editingRoblox && <button type="button" onClick={() => setEditingRoblox(true)} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-300 px-4 text-sm font-bold text-neutral-950 hover:bg-amber-200">
              <UserPlus aria-hidden="true" className="size-4" /> Add Roblox username
            </button>}
            {!primeVerified && user?.robloxUsername && <Link ref={verifyLink} to="/prime" onClick={onClose} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-amber-300 px-4 text-sm font-bold text-neutral-950 hover:bg-amber-200">
              Verify account <ArrowRight aria-hidden="true" className="size-4" />
            </Link>}
            <button
              onClick={handleLogout}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-semibold text-stone-100 transition-colors hover:border-red-300/50 hover:text-red-200"
            >
              <LogOut className="w-5 h-5" />
              {t.logout}
            </button>
            </div>
          </div>

          {/* Order History */}
          <div className="rounded-2xl border border-white/15 bg-neutral-900 p-4 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-yellow-400 flex items-center gap-2">
                <Package className="w-6 h-6" />
                {t.transactionHistory}
              </h3>
              <button onClick={fetchOrders} className="min-h-11 rounded-lg px-2 text-sm font-medium text-stone-300 hover:text-yellow-200">
                ↻ Refresh
              </button>
            </div>

            {loading ? (
              <p role="status" className="py-8 text-center text-sm text-stone-300">Loading orders…</p>
            ) : failed ? (
              <p role="alert" className="py-8 text-center text-sm text-red-200">Couldn’t load orders. Try refreshing.</p>
            ) : orders.length === 0 ? (
              <div className="text-center py-8">
                <Package className="w-12 h-12 text-white/20 mx-auto mb-3" />
                <p className="text-white/40">{t.noTransactions}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => (
                  <motion.div
                    key={order.orderId}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`rounded-xl p-4 border transition-colors ${
                      order.status === 'delivered'
                        ? 'bg-green-500/5 border-green-500/30'
                        : 'bg-white/5 border-yellow-500/20'
                    }`}
                  >
                    {/* Order header */}
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <p className="text-yellow-400 font-black text-sm tracking-wider">{order.orderId}</p>
                        <p className="text-white/40 text-xs flex items-center gap-1 mt-0.5">
                          <Clock className="w-3 h-3" />
                          {new Date(order.createdAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>
                      {order.status === 'delivered' ? (
                        <div className="flex items-center gap-1.5 text-green-400 text-xs bg-green-500/10 border border-green-500/30 px-3 py-1.5 rounded-full font-semibold">
                          <CheckCircle className="w-3.5 h-3.5" />
                          Delivered
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-yellow-400 text-xs bg-yellow-500/10 border border-yellow-500/30 px-3 py-1.5 rounded-full font-semibold animate-pulse">
                          <Clock className="w-3.5 h-3.5" />
                          Pending
                        </div>
                      )}
                    </div>

                    {/* Items */}
                    <div className="space-y-1 mb-3">
                      {order.items.map((item, i) => (
                        <div key={i} className="flex items-center justify-between text-sm">
                          <span className="text-white/60">{item.name} ×{item.quantity}</span>
                          <span className="text-white/80 font-medium">{order.paymentMethod === 'bkash' || order.paymentMethod === 'nagad' ? '৳' : '$'}{(item.price * item.quantity).toLocaleString()}</span>
                        </div>
                      ))}
                    </div>

                    {/* Footer */}
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-xs text-white/30">
                        <Truck className="w-3.5 h-3.5" />
                        {order.paymentMethod === 'bkash' ? 'bKash' : order.paymentMethod === 'nagad' ? 'Nagad' : order.paymentMethod} • {order.robloxUser}
                      </div>
                      <span className="text-yellow-400 font-bold">{order.paymentMethod === 'bkash' || order.paymentMethod === 'nagad' ? '৳' : '$'}{order.total.toLocaleString()}</span>
                    </div>

                    {order.status === 'delivered' && order.deliveredAt && (
                      <p className="text-green-400/60 text-xs mt-2 flex items-center gap-1">
                        <CheckCircle className="w-3 h-3" />
                        Delivered on {new Date(order.deliveredAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}
                      </p>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    )}
    </dialog>
  );
}
