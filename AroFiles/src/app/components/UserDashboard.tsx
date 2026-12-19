import { useState, useEffect } from 'react';
import { X, User, LogOut, Package, Clock, CheckCircle, Truck } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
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
  const { user, logout, accessToken } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen && accessToken) {
      fetchOrders();
    }
  }, [isOpen, accessToken]);

  async function fetchOrders() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (!error) setOrders((data ?? []).map(mapRow));
    } catch (e) {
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
    <AnimatePresence>
    {isOpen && (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50"
        onClick={onClose}
      />

      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed right-0 top-0 z-50 h-dvh w-full max-w-2xl overflow-y-auto border-l border-frame-edge bg-[#12110f] shadow-gold-lift inset-shadow-gold-edge sm:rounded-l-3xl">
        <div className="sticky top-0 flex items-center justify-between border-b border-frame-edge bg-gradient-to-r from-[#422c1a] to-[#21170f] px-5 py-4 inset-shadow-gold-edge">
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <User className="w-6 h-6 text-yellow-400" />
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

        <div className="p-6 space-y-6">
          {/* User Profile */}
          <div className="bg-[#1b1711] rounded-2xl p-5 sm:p-6 border border-amber-200/15">
            <h3 className="text-xl font-semibold text-yellow-400 mb-4">{t.profileInfo}</h3>
            <div className="space-y-3">
              <div>
                <p className="text-white/50 text-sm">{ t.name }</p>
                <p className="text-white text-lg font-medium">{user?.name}</p>
              </div>
              <div>
                <p className="text-white/50 text-sm">{ t.email }</p>
                <p className="break-all text-white text-lg">{user?.email}</p>
              </div>
              <div>
                <p className="text-white/50 text-sm">{t.memberSince}</p>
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

            <button
              onClick={handleLogout}
              className="mt-6 w-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/40 text-red-400 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              {t.logout}
            </button>
          </div>

          {/* Order History */}
          <div className="bg-white/5 rounded-xl p-6 border border-yellow-500/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-semibold text-yellow-400 flex items-center gap-2">
                <Package className="w-6 h-6" />
                {t.transactionHistory}
              </h3>
              <button onClick={fetchOrders} className="text-white/30 hover:text-yellow-400 text-xs transition-colors">
                ↻ Refresh
              </button>
            </div>

            {loading ? (
              <p className="text-white/40 text-center py-8">Loading orders...</p>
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
    </>
    )}
    </AnimatePresence>
  );
}
