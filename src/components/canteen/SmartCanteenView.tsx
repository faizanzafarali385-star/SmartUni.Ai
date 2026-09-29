import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useApp } from '../../context/AppContext';
import { CanteenMenuItem } from '../../types';
import {
  Utensils,
  Clock,
  Flame,
  Plus,
  Minus,
  ShoppingBag,
  QrCode,
  CheckCircle2,
  ChefHat,
  CreditCard,
  ArrowRight,
  TrendingUp,
  SlidersHorizontal,
  Sparkles,
  AlertCircle,
  ShieldCheck,
  Check
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const SmartCanteenView: React.FC = () => {
  const {
    canteenMenu,
    canteenOrders,
    createCanteenOrder,
    updateOrderStatus,
    currentRole,
    currentUser
  } = useApp();

  const [orderHistoryTab, setOrderHistoryTab] = useState<'active' | 'history'>('active');
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [cart, setCart] = useState<{ [itemId: string]: number }>({});
  const [selectedPickupTime, setSelectedPickupTime] = useState<string>('11:15 AM (Morning Recess)');
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'UPI' | 'Card' | 'CampusWallet'>('UPI');
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [activeTokenModalOrder, setActiveTokenModalOrder] = useState<any>(null);
  const [verifiedBillId, setVerifiedBillId] = useState<string | null>(null);

  // Staff mode toggle (or automatically if role === 'canteen')
  const [staffMode, setStaffMode] = useState<boolean>(currentRole === 'canteen');

  const categories = ['All', 'Breakfast', 'Lunch & Meals', 'Snacks & Bites', 'Healthy Bowls', 'Beverages'];

  const filteredMenu = activeCategory === 'All'
    ? canteenMenu
    : canteenMenu.filter(m => m.category === activeCategory);

  const cartItemCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const cartTotalAmount = Object.entries(cart).reduce((total, [itemId, qty]) => {
    const item = canteenMenu.find(m => m.id === itemId);
    return total + (item ? item.price * qty : 0);
  }, 0);

  const addToCart = (itemId: string) => {
    setCart(prev => ({ ...prev, [itemId]: (prev[itemId] || 0) + 1 }));
  };

  const removeFromCart = (itemId: string) => {
    setCart(prev => {
      const next = { ...prev };
      if (next[itemId] > 1) {
        next[itemId] -= 1;
      } else {
        delete next[itemId];
      }
      return next;
    });
  };

  const handlePlaceOrder = () => {
    const items = Object.entries(cart).map(([itemId, qty]) => {
      const item = canteenMenu.find(m => m.id === itemId)!;
      return {
        itemId,
        name: item.name,
        price: item.price,
        quantity: qty,
      };
    });

    const newOrder = createCanteenOrder(items, selectedPickupTime, selectedPaymentMethod);
    setCart({});
    setIsCheckoutModalOpen(false);
    setActiveTokenModalOrder(newOrder);

    try {
      confetti({
        particleCount: 60,
        spread: 60,
        origin: { y: 0.6 },
        colors: ['#f59e0b', '#10b981', '#6366f1'],
      });
    } catch (e) {
      // ignore
    }
  };

  // Kitchen queue metrics
  const activeOrders = canteenOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled');
  const estimatedKitchenWaitMinutes = Math.min(25, Math.max(8, activeOrders.length * 4));

  return (
    <div className="max-w-7xl mx-auto space-y-6 p-2">
      {/* Top Banner & Live Queue Status */}
      <div className="bg-gradient-to-r from-amber-950/40 via-slate-900 to-indigo-950/40 border border-amber-500/20 rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 font-mono">
                Smart Canteen Pre-Order
              </span>
              <span className="text-xs text-slate-300 font-medium flex items-center gap-1">
                <ChefHat className="w-3.5 h-3.5 text-amber-400" />
                Central Food Court • Counter 1 & 2
              </span>
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold text-white tracking-tight">
              Pre-Order & Token-Based Pickup
            </h1>
            <p className="text-sm text-slate-300 mt-1">
              "Reduce the queue. Protect class time." Pre-order your meals before recess and skip the lines!
            </p>
          </div>

          {/* Live Kitchen Load Indicator & Staff Toggle */}
          <div className="flex items-center gap-3">
            <div className="bg-slate-900/90 border border-slate-700/80 rounded-2xl p-4 flex items-center gap-4">
              <div>
                <p className="text-[11px] text-slate-400 font-mono">Live Kitchen Queue</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                  <span className="text-base font-bold text-white">{activeOrders.length} Orders in Prep</span>
                </div>
                <p className="text-xs text-amber-300 mt-0.5 flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  Est. Wait: ~{estimatedKitchenWaitMinutes} mins
                </p>
              </div>
            </div>

            <button
              onClick={() => setStaffMode(!staffMode)}
              className={`px-3 py-3 rounded-2xl border text-xs font-bold transition-all flex items-center gap-1.5 ${
                staffMode
                  ? 'bg-amber-500/20 border-amber-500/40 text-amber-300 hover:bg-amber-500/30'
                  : 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <ChefHat className="w-4 h-4" />
              {staffMode ? 'Switch to Student Menu' : 'Staff Kitchen Board'}
            </button>
          </div>
        </div>
      </div>

      {/* STAFF KITCHEN KANBAN VIEW */}
      {staffMode ? (
        <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ChefHat className="w-5 h-5 text-amber-400" />
                Canteen Staff Kitchen Order Flow
              </h2>
              <p className="text-xs text-slate-400">
                Advance incoming orders through kitchen preparation to counter pickup.
              </p>
            </div>
            <span className="text-xs font-mono px-3 py-1 bg-amber-950/60 text-amber-300 rounded-full border border-amber-800/40">
              POS Terminal 01 (Central Canteen)
            </span>
          </div>

          {/* Kanban Columns */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-2">
            {[
              { id: 'new', title: 'New Orders', color: 'border-sky-500/30 bg-sky-950/20 text-sky-300' },
              { id: 'preparing', title: 'Preparing In Kitchen', color: 'border-amber-500/30 bg-amber-950/20 text-amber-300' },
              { id: 'ready', title: 'Ready for Pickup', color: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300' },
              { id: 'completed', title: 'Completed / Handed Over', color: 'border-slate-700 bg-slate-950/20 text-slate-400' },
            ].map(col => {
              const ordersInCol = canteenOrders.filter(o => o.status === col.id);
              return (
                <div key={col.id} className="bg-slate-950/60 border border-slate-800 rounded-2xl p-4 flex flex-col min-h-[420px]">
                  <div className={`flex items-center justify-between pb-3 mb-3 border-b ${col.color}`}>
                    <span className="text-xs font-bold tracking-wide uppercase">{col.title}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-900 border font-mono">
                      {ordersInCol.length}
                    </span>
                  </div>

                  <div className="space-y-3 flex-1 overflow-y-auto">
                    {ordersInCol.map(order => (
                      <div
                        key={order.id}
                        className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-xl p-3 shadow space-y-2 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-bold text-amber-400 font-mono">
                            TOKEN #{order.tokenNumber}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{order.orderTime}</span>
                        </div>

                        <div className="text-xs">
                          <p className="font-semibold text-white">{order.studentName}</p>
                          <p className="text-[11px] text-slate-400 mt-0.5">Pickup: {order.pickupTime}</p>
                        </div>

                        <div className="border-t border-slate-800 pt-1.5 space-y-1 text-xs">
                          {order.items.map((it, idx) => (
                            <div key={idx} className="flex justify-between text-slate-300">
                              <span>{it.quantity}x {it.name}</span>
                              <span className="text-slate-400 font-mono">₹{it.price * it.quantity}</span>
                            </div>
                          ))}
                        </div>

                        {/* Action buttons */}
                        <div className="pt-2 border-t border-slate-800">
                          {order.status === 'new' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'preparing')}
                              className="w-full py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors"
                            >
                              Accept & Start Prep →
                            </button>
                          )}
                          {order.status === 'preparing' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'ready')}
                              className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Ready & Alert Student
                            </button>
                          )}
                          {order.status === 'ready' && (
                            <button
                              onClick={() => updateOrderStatus(order.id, 'completed')}
                              className="w-full py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200 text-xs font-bold transition-colors flex items-center justify-center gap-1"
                            >
                              <QrCode className="w-3.5 h-3.5" />
                              Verify QR & Handover
                            </button>
                          )}
                          {order.status === 'completed' && (
                            <div className="text-[11px] text-center text-slate-500 font-mono">
                              ✓ Collected at Counter {order.counterNumber || 1}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {ordersInCol.length === 0 && (
                      <div className="text-center py-12 text-slate-600 text-xs">
                        No orders in this state
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* STUDENT PRE-ORDER MENU VIEW */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Menu Catalog (Left Column) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Category Filter Pills */}
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {categories.map(cat => (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    activeCategory === cat
                      ? 'bg-gradient-to-r from-amber-600 to-amber-500 text-white shadow-md shadow-amber-600/30'
                      : 'bg-slate-900 border border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {/* Menu Items Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredMenu.map(item => {
                const qty = cart[item.id] || 0;
                return (
                  <div
                    key={item.id}
                    className="bg-slate-900/80 border border-slate-800 hover:border-slate-700 rounded-2xl overflow-hidden shadow-lg transition-all flex flex-col"
                  >
                    <div className="relative h-36 w-full overflow-hidden bg-slate-950">
                      <img
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-2 left-2 flex items-center gap-1.5">
                        <span
                          className={`w-3 h-3 rounded-full border-2 ${
                            item.isVeg
                              ? 'bg-emerald-500 border-white'
                              : 'bg-rose-500 border-white'
                          }`}
                          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                        />
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-950/80 backdrop-blur text-slate-200 border border-slate-700">
                          {item.category}
                        </span>
                      </div>
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-950/80 backdrop-blur text-amber-300 border border-amber-500/30 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-amber-400" />
                        {item.calories} kcal
                      </div>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-white text-sm">{item.name}</h3>
                          <span className="text-base font-extrabold text-amber-400 font-mono">
                            ₹{item.price}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{item.description}</p>
                        <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-slate-400" />
                          Ready in ~{item.prepTimeMinutes} mins
                        </p>
                      </div>

                      {/* Add to Cart Control */}
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                        {qty > 0 ? (
                          <div className="flex items-center gap-3 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="w-6 h-6 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="text-sm font-bold text-white font-mono">{qty}</span>
                            <button
                              onClick={() => addToCart(item.id)}
                              className="w-6 h-6 rounded-lg bg-amber-600 hover:bg-amber-500 text-white flex items-center justify-center transition-colors"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => addToCart(item.id)}
                            className="w-full py-2 rounded-xl bg-slate-800 hover:bg-amber-600 text-slate-200 hover:text-white text-xs font-bold transition-all flex items-center justify-center gap-1.5"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            Add to Cart
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Cart & Active Orders (Right Column) */}
          <div className="lg:col-span-4 space-y-6">
            {/* Active Student Orders Tracker */}
            <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <h2 className="text-sm font-bold text-white flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-amber-400" />
                  Pickup Tokens
                </h2>
                <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-[11px] font-bold">
                  <button
                    onClick={() => setOrderHistoryTab('active')}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      orderHistoryTab === 'active'
                        ? 'bg-amber-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Active ({canteenOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length})
                  </button>
                  <button
                    onClick={() => setOrderHistoryTab('history')}
                    className={`px-2.5 py-1 rounded-lg transition-all ${
                      orderHistoryTab === 'history'
                        ? 'bg-slate-800 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    History ({canteenOrders.filter(o => o.status === 'completed').length})
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {orderHistoryTab === 'active' ? (
                  canteenOrders
                    .filter(o => o.status !== 'completed' && o.status !== 'cancelled')
                    .map(order => (
                      <div
                        key={order.id}
                        onClick={() => setActiveTokenModalOrder(order)}
                        className="cursor-pointer bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-700 rounded-2xl p-4 transition-all space-y-3 shadow-xs hover:shadow-md"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-sm font-mono border border-indigo-200 dark:border-indigo-800">
                              TOKEN #{order.tokenNumber}
                            </span>
                            <span className="text-xs text-slate-500">Counter {order.counterNumber || 2}</span>
                          </div>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase font-mono ${
                              order.status === 'ready'
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 animate-pulse'
                                : 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-800'
                            }`}
                          >
                            {order.status === 'ready' ? 'Ready for Pickup!' : order.status}
                          </span>
                        </div>

                        {/* Animated Horizontal Stepper with Moving Progress Indicator */}
                        <div className="space-y-1.5 pt-1">
                          <div className="relative h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                            <motion.div
                              className={`h-full rounded-full ${
                                order.status === 'ready'
                                  ? 'bg-emerald-500'
                                  : 'bg-indigo-600 dark:bg-indigo-500'
                              }`}
                              initial={{ width: 0 }}
                              animate={{
                                width:
                                  (order.status as string) === 'placed' || (order.status as string) === 'new'
                                    ? '25%'
                                    : order.status === 'preparing'
                                    ? '60%'
                                    : order.status === 'ready'
                                    ? '95%'
                                    : '100%',
                              }}
                              transition={{ duration: 0.5, ease: 'easeOut' }}
                            />
                          </div>
                          <div className="flex justify-between text-[10px] font-mono text-slate-400">
                            <span className={(order.status as string) === 'placed' || (order.status as string) === 'new' ? 'text-indigo-600 font-bold' : ''}>Placed</span>
                            <span className={order.status === 'preparing' ? 'text-indigo-600 font-bold' : ''}>Preparing</span>
                            <span className={order.status === 'ready' ? 'text-emerald-500 font-bold' : ''}>Ready</span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                          <span>Pickup Slot: <strong>{order.pickupTime}</strong></span>
                          <span className="text-slate-900 dark:text-white font-mono font-bold">₹{order.totalAmount}</span>
                        </div>

                        <div className="text-[11px] text-center font-medium text-indigo-600 dark:text-indigo-400 bg-indigo-50/70 dark:bg-indigo-950/40 py-1.5 rounded-xl border border-indigo-200/60 dark:border-indigo-800/40 flex items-center justify-center gap-1.5">
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Verify Order Bill & Transaction QR →</span>
                        </div>
                      </div>
                    ))
                ) : (
                  canteenOrders
                    .filter(o => o.status === 'completed')
                    .map(order => (
                      <div
                        key={order.id}
                        onClick={() => setActiveTokenModalOrder(order)}
                        className="cursor-pointer bg-slate-950/50 border border-slate-800 hover:border-slate-700 rounded-2xl p-3.5 transition-all space-y-2 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-mono font-bold text-slate-300">
                            TOKEN #{order.tokenNumber}
                          </span>
                          <span className="text-[10px] text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-900/40">
                            ✓ Collected
                          </span>
                        </div>
                        <div className="flex justify-between text-slate-400 text-[11px]">
                          <span>{order.items.length} item(s)</span>
                          <span className="font-mono text-slate-200">₹{order.totalAmount}</span>
                        </div>
                        <p className="text-[10px] text-slate-500">Ordered at {order.orderTime}</p>
                      </div>
                    ))
                )}

                {orderHistoryTab === 'active' && canteenOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled').length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">No active canteen orders</p>
                )}
                {orderHistoryTab === 'history' && canteenOrders.filter(o => o.status === 'completed').length === 0 && (
                  <p className="text-xs text-slate-500 text-center py-4">No completed orders yet</p>
                )}
              </div>
            </div>

            {/* Pre-Order Cart Summary */}
            <div className="bg-slate-900/80 backdrop-blur-xl border border-slate-800 rounded-3xl p-5 shadow-2xl space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-amber-400" />
                  Meal Tray ({cartItemCount})
                </h3>
                {cartItemCount > 0 && (
                  <button
                    onClick={() => setCart({})}
                    className="text-xs text-rose-400 hover:text-rose-300"
                  >
                    Clear Tray
                  </button>
                )}
              </div>

              {cartItemCount === 0 ? (
                <div className="text-center py-8 text-slate-500 text-xs space-y-2">
                  <Utensils className="w-8 h-8 mx-auto text-slate-600" />
                  <p>Your meal tray is empty.</p>
                  <p className="text-[11px] text-slate-600">Add food items from the menu to schedule a pickup.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Cart Items list */}
                  <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                    {Object.entries(cart).map(([itemId, qty]) => {
                      const item = canteenMenu.find(m => m.id === itemId)!;
                      return (
                        <div key={itemId} className="flex justify-between items-center text-xs py-1">
                          <span className="text-slate-200">
                            {qty}x {item.name}
                          </span>
                          <span className="text-amber-400 font-mono font-bold">
                            ₹{item.price * qty}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Scheduled Pickup Time Slot */}
                  <div className="pt-2 border-t border-slate-800 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-300 flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-amber-400" />
                      Select Scheduled Pickup Slot:
                    </label>
                    <select
                      value={selectedPickupTime}
                      onChange={e => setSelectedPickupTime(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-amber-500"
                    >
                      <option value="11:15 AM (Morning Recess)">11:15 AM (Morning Recess)</option>
                      <option value="01:30 PM (Lunch Break)">01:30 PM (Lunch Break)</option>
                      <option value="03:15 PM (Short Break)">03:15 PM (Short Break)</option>
                      <option value="04:45 PM (Post-Class Snack)">04:45 PM (Post-Class Snack)</option>
                    </select>
                  </div>

                  {/* Subtotal & Checkout Button */}
                  <div className="pt-2 border-t border-slate-800 space-y-3">
                    <div className="flex justify-between items-center text-sm font-bold">
                      <span className="text-slate-300">Total Amount:</span>
                      <span className="text-amber-400 font-mono text-lg">₹{cartTotalAmount}</span>
                    </div>

                    <button
                      onClick={() => setIsCheckoutModalOpen(true)}
                      className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold text-xs shadow-lg shadow-amber-600/30 transition-all flex items-center justify-center gap-2"
                    >
                      <CreditCard className="w-4 h-4" />
                      Proceed to Pre-Order & Pay
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {isCheckoutModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-400" />
                Confirm Canteen Pre-Order
              </h3>
              <button
                onClick={() => setIsCheckoutModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Student:</span>
                  <span className="text-slate-200 font-bold">{currentUser.name} ({currentUser.rollNumber})</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Pickup Slot:</span>
                  <span className="text-amber-300 font-bold">{selectedPickupTime}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Counter:</span>
                  <span className="text-slate-200">Central Food Court Counter #2</span>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div>
                <p className="font-semibold text-slate-300 mb-2">Select Payment Method:</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'UPI', label: 'UPI / QR' },
                    { id: 'CampusWallet', label: 'Student Wallet' },
                    { id: 'Card', label: 'Debit Card' },
                  ].map(m => (
                    <button
                      key={m.id}
                      onClick={() => setSelectedPaymentMethod(m.id as any)}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        selectedPaymentMethod === m.id
                          ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center text-sm font-bold pt-2 border-t border-slate-800">
                <span className="text-slate-300">Total Payable:</span>
                <span className="text-amber-400 font-mono text-lg">₹{cartTotalAmount}</span>
              </div>
            </div>

            <button
              onClick={handlePlaceOrder}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white font-bold text-xs shadow-lg shadow-emerald-600/30 transition-all flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              Pay & Generate Digital Pickup Token
            </button>
          </div>
        </div>
      )}

      {/* STUDENT ORDER BILL & TRANSACTION VERIFICATION MODAL */}
      <AnimatePresence>
        {activeTokenModalOrder && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: [0.25, 1, 0.5, 1] }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-md w-full shadow-2xl text-left space-y-4 max-h-[92vh] overflow-y-auto"
            >
              {/* Header */}
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                    <QrCode className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase font-mono tracking-wider">
                      Student Order Bill & Transaction
                    </h3>
                    <p className="text-[10px] text-slate-400 font-mono">
                      REF: {activeTokenModalOrder.id.toUpperCase()}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setActiveTokenModalOrder(null);
                    setVerifiedBillId(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>

              {/* Student & Transaction Information Card */}
              <div className="bg-slate-50 dark:bg-slate-950 p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <p className="text-slate-400 text-[10px]">Student Name:</p>
                  <p className="font-bold text-slate-900 dark:text-white truncate">{currentUser.name}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Student ID / Roll:</p>
                  <p className="font-bold text-slate-900 dark:text-white font-mono">{currentUser.rollNumber || '0827CS221045'}</p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Transaction ID:</p>
                  <p className="font-mono text-indigo-600 dark:text-indigo-400 text-[11px] font-bold">
                    TXN-{activeTokenModalOrder.id.replace('order-', 'CAN-').toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px]">Counter & Slot:</p>
                  <p className="font-semibold text-slate-800 dark:text-slate-200">
                    Counter #{activeTokenModalOrder.counterNumber || 2} • {activeTokenModalOrder.pickupTime}
                  </p>
                </div>
              </div>

              {/* Order Bill Itemized Summary */}
              <div className="space-y-1.5 border-y border-slate-100 dark:border-slate-800 py-3 text-xs">
                <p className="text-[11px] font-mono uppercase text-slate-400 font-bold mb-1">
                  Itemized Bill Breakdown
                </p>
                {activeTokenModalOrder.items && activeTokenModalOrder.items.length > 0 ? (
                  activeTokenModalOrder.items.map((it: any, idx: number) => (
                    <div key={idx} className="flex justify-between py-0.5 text-slate-700 dark:text-slate-300">
                      <span>{it.quantity}x {it.name}</span>
                      <span className="font-mono font-medium">₹{it.price * it.quantity}</span>
                    </div>
                  ))
                ) : (
                  <div className="flex justify-between py-0.5 text-slate-700 dark:text-slate-300">
                    <span>Recess Meal Token Order</span>
                    <span className="font-mono font-medium">₹{activeTokenModalOrder.totalAmount}</span>
                  </div>
                )}
                <div className="flex justify-between pt-2 border-t border-slate-100 dark:border-slate-800 font-bold text-slate-900 dark:text-white text-sm">
                  <span>Total Paid & Cleared:</span>
                  <span className="font-mono text-indigo-600 dark:text-indigo-400">
                    ₹{activeTokenModalOrder.totalAmount}
                  </span>
                </div>
              </div>

              {/* Digital QR Code & Verification State */}
              <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800/80 text-center space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-700 dark:text-slate-300 uppercase">
                    Token #{activeTokenModalOrder.tokenNumber}
                  </span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 font-bold border border-emerald-200 dark:border-emerald-800">
                    PAID & REALIZED
                  </span>
                </div>

                {/* High-Contrast QR Matrix Display */}
                <div className="w-40 h-40 bg-white p-3 rounded-2xl mx-auto flex flex-col items-center justify-center shadow-md border border-slate-200">
                  <div className="grid grid-cols-7 gap-1 w-full h-full p-1.5 bg-slate-950 rounded-xl">
                    {Array.from({ length: 49 }).map((_, i) => (
                      <div
                        key={i}
                        className={`rounded-xs ${
                          (i % 2 === 0 && i % 3 === 0) ||
                          i === 0 || i === 6 || i === 42 || i === 48 ||
                          i === 16 || i === 24 || i === 32
                            ? 'bg-indigo-400'
                            : (i % 5 === 0)
                            ? 'bg-white'
                            : 'bg-slate-900'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 font-mono truncate max-w-[280px] mx-auto">
                  {activeTokenModalOrder.qrCodeValue}
                </p>

                {/* Verification Confirmation Badge */}
                {verifiedBillId === activeTokenModalOrder.id ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ShieldCheck className="w-4 h-4 text-emerald-500" />
                    <span>Bill & Transaction Verified by Canteen Staff</span>
                  </motion.div>
                ) : (
                  <button
                    onClick={() => {
                      setVerifiedBillId(activeTokenModalOrder.id);
                      try {
                        confetti({
                          particleCount: 50,
                          spread: 50,
                          origin: { y: 0.6 },
                          colors: ['#6366f1', '#10b981'],
                        });
                      } catch (e) {
                        // ignore
                      }
                    }}
                    className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-xs"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verify Student Order Bill & Transaction QR</span>
                  </button>
                )}
              </div>

              {/* Close Button */}
              <button
                onClick={() => {
                  setActiveTokenModalOrder(null);
                  setVerifiedBillId(null);
                }}
                className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors"
              >
                Close Bill View
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
