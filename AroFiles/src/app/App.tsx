import { useState, useEffect, useMemo, type CSSProperties } from 'react';
import { supabase } from '../lib/supabase';
import logoImg from '../imports/ChatGPT_Image_Jul_2__2026__02_14_30_AM.png';
import ogImg from '../imports/ChatGPT_Image_Jul_3__2026__12_30_52_AM.png';
import marketplaceImage from '../imports/roblox-marketplace-silver.png';
import { AuthProvider } from '../contexts/AuthContext';
import { CurrencyProvider } from '../contexts/CurrencyContext';
import { SettingsProvider, useSettings } from '../contexts/SettingsContext';
import { Header } from './components/Header';
import { CategoryArtwork } from './components/CategoryArtwork';
import { DiscordLogo } from './components/DiscordLogo';
import { ProductGrid } from './components/ProductGrid';
import { Cart } from './components/Cart';
import { RobuxSelector } from './components/RobuxSelector';
import type { RobuxDelivery } from './robuxDelivery';
import { PrimePage } from './components/PrimePage';
import { AuthModal } from './components/AuthModal';
import { UserDashboard } from './components/UserDashboard';
import { AdminPanel } from './components/AdminPanel';
import { ArrowRight, Users, Search, X, SlidersHorizontal, ArrowUpDown, Check, Coins, Gem, Gamepad2, Package } from 'lucide-react';
import { ChatWidget } from './components/ChatWidget';
import { Footer, ReviewsPage } from './components/Footer';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { createBrowserRouter, Outlet, RouterProvider, ScrollRestoration, useMatch, useNavigate } from 'react-router';

export type Category = 'ROBUX' | 'INGAME CURRENCIES' | 'ACCOUNTS' | 'LIMITEDS';

const catalogColors = {
  ROBUX: { accent: '#ffd05a', edge: '#ad792e' },
  'INGAME CURRENCIES': { accent: '#ff8189', edge: '#b34e59' },
  ACCOUNTS: { accent: '#63e6a5', edge: '#338d65' },
  LIMITEDS: { accent: '#cb9bff', edge: '#8959c2' },
} satisfies Record<Category, { accent: string; edge: string }>;

const catalogSelected = 'border-[color:var(--catalog-edge)] bg-neutral-800 text-[color:var(--catalog-accent)]';
const catalogUnselected = 'border-white/15 bg-white/[0.04] text-neutral-300 hover:border-[color:var(--catalog-edge)] hover:text-white';

export const LIMITED_SUBCATEGORIES = ['All', 'Hats', 'Faces', 'Hair', 'Neck', 'Shoulder', 'Back'] as const;
export type LimitedSubcategory = typeof LIMITED_SUBCATEGORIES[number];

export const INGAME_SUBCATEGORIES = ['All', 'Fisch', 'Murder Mystery 2', 'Blade Ball', 'Adopt Me', 'Steal a Brainrot', 'Blox Fruit', 'Grow A Garden'] as const;
export type IngameSubcategory = typeof INGAME_SUBCATEGORIES[number];

export const INGAME_TYPES = ['All', 'Items', 'Currency', 'Gamepass'] as const;
export type IngameType = typeof INGAME_TYPES[number];

export type SortOption = 'default' | 'price-asc' | 'price-desc' | 'name-asc';

export interface Product {
  id: string;
  name: string;
  price: number;
  priceUsd?: number;
  description: string;
  category: Category;
  image: string;
  stock?: number;
  stockLabel?: string;
  subcategory?: string;
  productType?: string;
}

export interface CartItem extends Product {
  quantity: number;
}

const mockProducts: Product[] = [
  { id: '5', name: 'Adopt Me Bucks (10K)', price: 1799, description: '10,000 Adopt Me Bucks', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1425082661705-1834bfd09dca?w=400&h=300&fit=crop', stock: 75, subcategory: 'Adopt Me', productType: 'Currency' },
  { id: '5b', name: 'Adopt Me Pet (Neon)', price: 4499, description: 'Neon legendary pet', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=400&h=300&fit=crop', stock: 8, subcategory: 'Adopt Me', productType: 'Items' },
  { id: '6', name: 'Blox Fruit Money (1M)', price: 2999, description: '1,000,000 Blox Fruit Money', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1621570074981-ef8cf0d90d72?w=400&h=300&fit=crop', stock: 60, subcategory: 'Blox Fruit', productType: 'Currency' },
  { id: '6b', name: 'Blox Fruit 2x Mastery Pass', price: 1299, description: '2x Mastery gamepass', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1535223289429-72aad6dd3f1a?w=400&h=300&fit=crop', stock: 30, subcategory: 'Blox Fruit', productType: 'Gamepass' },
  { id: '7', name: 'Fish Bucks (500)', price: 2399, description: '500 Fisch Bucks', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1511207538754-e8555f2bc187?w=400&h=300&fit=crop', stock: 80, subcategory: 'Fisch', productType: 'Currency' },
  { id: '7b', name: 'Fisch Rod (Legendary)', price: 3799, description: 'Legendary fishing rod item', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1500045788903-f8a1e408c880?w=400&h=300&fit=crop', stock: 5, subcategory: 'Fisch', productType: 'Items' },
  { id: '8', name: 'MM2 Diamonds (100)', price: 1559, description: '100 Murder Mystery 2 Diamonds', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=400&h=300&fit=crop', stock: 90, subcategory: 'Murder Mystery 2', productType: 'Currency' },
  { id: '8b', name: 'MM2 Godly Knife (Chroma)', price: 5999, description: 'Rare chroma godly weapon', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=400&h=300&fit=crop', stock: 3, subcategory: 'Murder Mystery 2', productType: 'Items' },
  { id: '13', name: 'Garden Seeds Pack (50)', price: 1299, description: '50 premium seeds for Grow A Garden', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?w=400&h=300&fit=crop', stock: 40, subcategory: 'Grow A Garden', productType: 'Items' },
  { id: '13b', name: 'Garden VIP Gamepass', price: 899, description: 'VIP access for Grow A Garden', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1466692476868-aef1dfb1e735?w=400&h=300&fit=crop', stock: 50, subcategory: 'Grow A Garden', productType: 'Gamepass' },
  { id: '14', name: 'Blade Ball Coins (5K)', price: 899, description: '5,000 Blade Ball Coins', category: 'INGAME CURRENCIES', image: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=400&h=300&fit=crop', stock: 120, subcategory: 'Blade Ball', productType: 'Currency' },
  { id: '9', name: 'Starter Account', price: 3599, description: 'Level 50+ account with rare items', category: 'ACCOUNTS', image: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=400&h=300&fit=crop', stock: 10 },
  { id: '10', name: 'Premium Account', price: 9599, description: 'Level 100+ with rare limited items', category: 'ACCOUNTS', image: 'https://images.unsplash.com/photo-1614294148960-9aa740632a87?w=400&h=300&fit=crop', stock: 5 },
  { id: '11', name: 'Pro Account', price: 17999, description: 'Level 200+ with limiteds included', category: 'ACCOUNTS', image: 'https://images.unsplash.com/photo-1556438064-2d7646166914?w=400&h=300&fit=crop', stock: 3 },
  { id: '12', name: 'Elite Account', price: 35999, description: 'Max level with exclusive items', category: 'ACCOUNTS', image: 'https://images.unsplash.com/photo-1579547621309-3e0f203d9aba?w=400&h=300&fit=crop', stock: 2 },
  { id: 'LMTD-1', name: '8-bit Royal Crown (8BRC)', price: 45000, priceUsd: 385, description: 'Rare limited crown item', category: 'LIMITEDS', image: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=300&fit=crop', stockLabel: '5 in Stock', subcategory: 'Hats' },
  { id: 'LMTD-2', name: 'Gold Clockwork Headphones (GCWHP)', price: 38000, priceUsd: 325, description: 'Limited edition gold headphones', category: 'LIMITEDS', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&h=300&fit=crop', stockLabel: '2 in Stock', subcategory: 'Neck' },
  { id: 'LMTD-3', name: 'Perfectly Legitimate Business Hat (Legit)', price: 28000, priceUsd: 239, description: 'Classic Roblox limited item', category: 'LIMITEDS', image: 'https://images.unsplash.com/photo-1521369909029-2afed882baee?w=400&h=300&fit=crop', stockLabel: 'Out of Stock', subcategory: 'Hats' },
  { id: 'LMTD-4', name: 'Silver King of the Night (SKOTN)', price: 52000, priceUsd: 445, description: 'Ultra rare limited item', category: 'LIMITEDS', image: 'https://images.unsplash.com/photo-1589571894960-20bbe2828d0a?w=400&h=300&fit=crop', stockLabel: '1 in Stock', subcategory: 'Back' },
];


function MarketArtwork() {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div aria-hidden="true" className="relative mx-auto grid aspect-[24/17] w-full max-w-[480px] place-items-center bg-[radial-gradient(ellipse_at_center,#ffc64236,transparent_68%)]">
      <div className="absolute inset-0 grid place-items-center motion-safe:animate-market-float">
        <svg viewBox="0 0 480 340" className="pointer-events-none absolute inset-0 size-full">
          <g fill="none" stroke="#b98b3d" strokeOpacity=".38">
            <ellipse cx="240" cy="169" rx="205" ry="100" transform="rotate(-21 240 169)" />
            <ellipse cx="240" cy="169" rx="203" ry="71" transform="rotate(27 240 169)" />
            <circle cx="240" cy="169" r="136" strokeDasharray="2 7" />
            <path d="M24 169h432M240 22v293" strokeOpacity=".22" />
          </g>
          <g fill="#f3ce76">
            <path d="m391 61 3 11 11 3-11 3-3 11-3-11-11-3 11-3zM99 232l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" />
            <circle cx="417" cy="197" r="3" /><circle cx="74" cy="105" r="3" /><circle cx="356" cy="278" r="2" />
          </g>
        </svg>
        <div className="relative grid aspect-square w-[59%] place-items-center">
          {imageFailed ? (
            <Package className="size-1/2 text-amber-200" />
          ) : (
            <img src={marketplaceImage} alt="" width={512} height={512} onError={() => setImageFailed(true)} className="size-full object-contain [filter:brightness(.88)_sepia(1)_saturate(3.2)_drop-shadow(0_16px_22px_#180e06a8)]" />
          )}
        </div>
      </div>
    </div>
  );
}

function AppContent() {
  const { settings } = useSettings();
  const navigate = useNavigate();
  const isReviewsPage = Boolean(useMatch('/reviews'));
  const isPrimePage = Boolean(useMatch('/prime'));
  const isStandalonePage = isReviewsPage || isPrimePage;

  const [products, setProducts] = useState<Product[]>(mockProducts);
  const [activeCategory, setActiveCategory] = useState<Category>('ROBUX');
  const catalog = catalogColors[activeCategory];
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [robuxDelivery, setRobuxDelivery] = useState<RobuxDelivery>('self');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [showShop, setShowShop] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [limitedSubcat, setLimitedSubcat] = useState<string>('All');
  const [ingameSubcat, setIngameSubcat] = useState<string>('All');
  const [ingameType, setIngameType] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  useEffect(() => {
    supabase.from('products').select('*').eq('active', true).then(({ data }) => {
      if (data && data.length > 0) {
        setProducts(data.map((r: any) => ({
          id: r.id,
          name: r.name,
          price: r.price_bdt,
          priceUsd: r.price_usd,
          description: r.description,
          category: r.category as Category,
          image: r.image,
          stockLabel: r.stock_label,
          stock: r.stock ?? undefined,
          subcategory: r.subcategory,
          productType: r.product_type ?? undefined,
        })));
      }
    });
  }, []);

  useEffect(() => {
    document.title = isPrimePage ? 'Prime verification | AroStall' : isReviewsPage ? 'Player reviews | AroStall' : 'AroStall | One-stop Roblox Market';
  }, [isReviewsPage, isPrimePage]);

  useEffect(() => {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
    link.href = logoImg;
    const setMeta = (prop: string, content: string, attr = 'property') => {
      let el = document.querySelector<HTMLMetaElement>(`meta[${attr}="${prop}"]`);
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, prop); document.head.appendChild(el); }
      el.setAttribute('content', content);
    };
    setMeta('og:title', 'AroStall — All-in-One Roblox Shop');
    setMeta('og:description', 'Browse Robux, Limiteds, Accounts and in-game items on AroStall.');
    setMeta('og:image', ogImg);
    setMeta('og:url', 'https://arostall.xyz');
    setMeta('twitter:card', 'summary_large_image', 'name');
    setMeta('twitter:title', 'AroStall — All-in-One Roblox Shop', 'name');
    setMeta('twitter:image', ogImg, 'name');
  }, []);

  const filteredProducts = useMemo(() => {
    let list = products.filter(p => {
      if (p.category !== activeCategory) return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !p.description.toLowerCase().includes(q)) return false;
      }
      if (activeCategory === 'LIMITEDS' && limitedSubcat !== 'All' && p.subcategory !== limitedSubcat) return false;
      if (activeCategory === 'INGAME CURRENCIES' && ingameSubcat !== 'All' && p.subcategory !== ingameSubcat) return false;
      if (activeCategory === 'INGAME CURRENCIES' && ingameType !== 'All' && p.productType !== ingameType) return false;
      if (inStockOnly) {
        const hasStock = p.stock != null ? p.stock > 0 : !p.stockLabel?.toLowerCase().includes('out');
        if (!hasStock) return false;
      }
      return true;
    });
    if (sortBy === 'price-asc') list = [...list].sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') list = [...list].sort((a, b) => b.price - a.price);
    else if (sortBy === 'name-asc') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [products, activeCategory, searchQuery, limitedSubcat, ingameSubcat, ingameType, sortBy, inStockOnly]);

  const addToCart = (product: Product) => {
    setCartItems(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (productId: string) => setCartItems(prev => prev.filter(item => item.id !== productId));

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) { removeFromCart(productId); return; }
    setCartItems(prev => prev.map(item => item.id === productId ? { ...item, quantity } : item));
  };

  const cartTotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleCategoryChange = (cat: Category) => {
    if (isStandalonePage) void navigate('/');
    setShowShop(true);
    setActiveCategory(cat);
    setSearchQuery('');
    setLimitedSubcat('All');
    setIngameSubcat('All');
    setIngameType('All');
    setSortBy('default');
    setInStockOnly(false);
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  };

  // Dynamic categories from admin settings
  const dynamicIngameGames = useMemo(() => {
    try {
      const parsed = JSON.parse(settings.ingame_games_json || '[]');
      return Array.isArray(parsed)
        ? parsed.map((g: any) => (typeof g === 'string' ? { name: g, icon: '' } : g))
        : [];
    } catch { return []; }
  }, [settings.ingame_games_json]);

  const ingameGameNames = useMemo(() => ['All', ...dynamicIngameGames.map((g: any) => g.name)], [dynamicIngameGames]);

  const ingameGameIconMap = useMemo(() => {
    const map: Record<string, string> = {};
    dynamicIngameGames.forEach((g: any) => { if (g.name && g.icon) map[g.name] = g.icon; });
    return map;
  }, [dynamicIngameGames]);

  const dynamicLimitedSubcats = useMemo(() => {
    try {
      const parsed = JSON.parse(settings.limited_subcats_json || '[]');
      return Array.isArray(parsed) ? ['All', ...parsed] : ['All', 'Hats', 'Faces', 'Hair', 'Neck', 'Shoulder', 'Back'];
    } catch { return ['All', 'Hats', 'Faces', 'Hair', 'Neck', 'Shoulder', 'Back']; }
  }, [settings.limited_subcats_json]);

  const cardFloats = useMemo(() => {
    try {
      const parsed = JSON.parse(settings.card_floats_json || '{}');
      return typeof parsed === 'object' && parsed !== null ? parsed as Record<string, string[]> : {};
    } catch { return {} as Record<string, string[]>; }
  }, [settings.card_floats_json]);


  return (
    <div lang="en" className="relative isolate min-h-screen bg-[#090909] bg-[radial-gradient(ellipse_75%_36rem_at_76%_0%,#1b1b1b,transparent),radial-gradient(ellipse_60%_35rem_at_8%_29rem,#151515,transparent)] text-stone-100" style={{ fontFamily: "'Poppins', sans-serif" }}>
      {!showShop && !isStandalonePage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[40rem]"
          style={{
            backgroundImage: 'radial-gradient(circle, rgb(255 255 255 / 0.045) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
            maskImage: 'radial-gradient(ellipse 75% 90% at 50% 0%, black, transparent)',
          }}
        />
      )}
      <Header
        cartCount={cartCount}
        onCartClick={() => setIsCartOpen(true)}
        onLoginClick={() => setIsAuthModalOpen(true)}
        onDashboardClick={() => setIsDashboardOpen(true)}
        onLogoClick={() => { if (isStandalonePage) void navigate('/'); setShowShop(false); setSearchQuery(''); setLimitedSubcat('All'); setIngameSubcat('All'); setIngameType('All'); setSortBy('default'); setInStockOnly(false); }}
        onAdminOpen={() => setIsAdminOpen(true)}
        showCategoryBar={showShop && !isStandalonePage}
        activeCategory={activeCategory}
        onCategoryChange={handleCategoryChange}
      />

      {/* Announcement banner */}
      {settings.announcement_enabled === 'true' && settings.announcement_text && (
        <motion.div
          initial={{ y: -32, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-yellow-500/12 border-b border-yellow-500/20 px-4 py-2.5 text-center"
        >
          <span className="text-yellow-400 text-sm font-semibold">📢 {settings.announcement_text}</span>
        </motion.div>
      )}

      {isStandalonePage ? <Outlet context={{ onLogin: () => setIsAuthModalOpen(true), onRobux: () => handleCategoryChange('ROBUX') }} /> : <AnimatePresence initial={false} mode="wait">
        {!showShop ? (
          <motion.main
            key="hero"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.35 }}
            className="relative overflow-hidden"
          >
            {/* ── Hero headline block ── */}
            <div className="relative mx-auto max-w-7xl px-4 pb-4 pt-5 sm:px-6 sm:pt-8">
            <div className="relative isolate grid items-center gap-x-6 overflow-hidden rounded-2xl border border-transparent [background:radial-gradient(ellipse_at_75%_88%,#9b5d1780,transparent_58%)_padding-box,linear-gradient(135deg,#17120c_18%,#2b1d0d_63%,#513011_100%)_padding-box,var(--gold-frame-gradient)_border-box] px-4 pt-6 shadow-[0_18px_60px_-32px_#a9622b70] inset-shadow-gold-edge sm:rounded-[1.75rem] sm:px-8 sm:pt-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:[background:radial-gradient(ellipse_at_84%_44%,#9b5d1790,transparent_58%)_padding-box,linear-gradient(112deg,#15110d_22%,#25180c_56%,#422a12_100%)_padding-box,var(--gold-frame-gradient)_border-box] md:py-12 lg:gap-x-8 lg:px-12 lg:py-14 xl:px-16 xl:py-16 forced-colors:border-[CanvasText]">
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]">
                <div className="absolute -inset-y-8 -left-1/3 w-1/3 bg-gradient-to-r from-transparent via-[#fff1b9]/15 to-transparent opacity-0 motion-safe:animate-market-sheen" />
              </div>
              <div className="relative z-10 min-w-0">

              {/* Verified pill */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05, duration: 0.5 }}
                className="mb-5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-yellow-200"
              >
                <span className="h-px w-6 bg-yellow-300" />
                The Aro Marketplace
              </motion.div>

              {/* Main headline */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.12, duration: 0.7, type: 'spring', stiffness: 80 }}
              >
                <h1
                  className="text-balance text-[clamp(2rem,4.45vw,4.35rem)] font-bold leading-[1.06] tracking-[-0.035em] text-[#fff4dc]"
                  style={{ fontFamily: "'Cinzel', serif" }}
                >
                  Every item.{' '}
                  <span className="block w-fit bg-gradient-to-br from-[#fff3ae] via-[#ffda62] to-[#f4ad32] bg-clip-text pb-[0.08em] text-transparent forced-colors:bg-none forced-colors:text-[CanvasText]">One stall.</span>
                </h1>
              </motion.div>

              {/* Subtext */}
              <motion.p
                initial={false}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.38, duration: 0.6 }}
                className="mt-5 max-w-md text-sm leading-relaxed text-stone-300 sm:text-base"
              >
                Top up your Robux, discover limited collectibles, and find items for the games you play most.
              </motion.p>

              {/* CTA buttons */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.52, duration: 0.5 }}
                className="mt-6 flex flex-wrap items-center gap-2.5 sm:mt-8"
              >
                <motion.button
                  whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}
                  onClick={() => setShowShop(true)}
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-xl border border-yellow-200/60 bg-[#f7c64f] bg-gradient-to-br from-[#fff1aa] via-[#ffd767] to-[#eda72e] px-5 text-sm font-bold text-[#161007] shadow-[0_7px_22px_-8px_#ffbf46a8] hover:from-[#fff6c7] hover:to-[#ffc248] sm:px-6"
                >
                  Explore Shop
                  <ArrowRight className="w-4 h-4" />
                </motion.button>
                <motion.a
                  whileHover={{ scale: 1.04, y: -2 }} whileTap={{ scale: 0.97 }}
                  href={settings.discord_url || 'https://discord.gg/c5wrvVcKem'}
                  target="_blank" rel="noopener noreferrer"
                  className="inline-flex min-h-12 items-center gap-2.5 rounded-xl border border-white/20 bg-black/20 px-4 text-sm font-semibold text-stone-100 hover:border-yellow-200/50 hover:bg-white/5 sm:px-5"
                >
                  <DiscordLogo />
                  Join Discord
                </motion.a>
              </motion.div>
              </div>
              <div className="mx-auto w-full max-w-[230px] md:max-w-none"><MarketArtwork /></div>
            </div>
            </div>

            {/* ── Category bento grid ── */}
            <div className="relative mx-auto max-w-7xl px-4 pb-14 pt-9 sm:px-6 sm:pb-16 sm:pt-12">
              <style>{`
                @keyframes bento-float-a { 0%,100%{transform:translateY(0) rotate(0deg);opacity:.35} 50%{transform:translateY(-14px) rotate(10deg);opacity:.7} }
                @keyframes bento-float-b { 0%,100%{transform:translateY(0) rotate(0deg);opacity:.2} 50%{transform:translateY(-10px) rotate(-8deg);opacity:.5} }
                @keyframes bento-float-c { 0%,100%{transform:translateY(0) rotate(0deg);opacity:.15} 50%{transform:translateY(-18px) rotate(14deg);opacity:.4} }
                @keyframes bento-pulse-ring { 0%{transform:scale(1);opacity:.5} 100%{transform:scale(2.6);opacity:0} }
                @keyframes bento-shimmer { 0%{transform:translateX(-120%) skewX(-18deg)} 100%{transform:translateX(320%) skewX(-18deg)} }
                @keyframes bento-spin-slow { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
                @keyframes bento-counter { 0%,100%{opacity:.18;transform:translateY(0)} 50%{opacity:.5;transform:translateY(-4px)} }
              `}</style>

              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-yellow-200">The shop</p>
              <h2 className="mb-6 text-2xl font-semibold tracking-tight text-[#fff4dc] sm:mb-8 sm:text-3xl">Browse by category</h2>

              <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 sm:gap-y-7 lg:grid-cols-4">
                {([
                  {
                    id: 'ROBUX' as Category,
                    label: 'Robux',
                    desc: 'Top-up instantly',
                    icon: Coins,
                    gradient: 'from-yellow-400/25 to-amber-600/10',
                    border: 'border-yellow-400/35 hover:border-yellow-400/65',
                    glow: 'hover:shadow-yellow-500/15',
                    iconBg: 'bg-yellow-500/15',
                    iconColor: 'text-yellow-400',
                    ringColor: 'rgba(234,179,8,0.25)',
                    glowHex: '#eab308',
                    tag: 'Instant',
                    tagColor: 'bg-yellow-500/15 text-yellow-400',
                    orb1: 'bg-yellow-400/10',
                    orb2: 'bg-amber-500/8',
                    orb3: 'bg-yellow-300/6',
                  },
                  {
                    id: 'LIMITEDS' as Category,
                    label: 'Limiteds',
                    desc: 'Rare collectibles',
                    icon: Gem,
                    gradient: 'from-purple-500/15 to-indigo-600/10',
                    border: 'border-purple-500/20 hover:border-purple-400/45',
                    glow: 'hover:shadow-purple-500/15',
                    iconBg: 'bg-purple-500/15',
                    iconColor: 'text-purple-400',
                    ringColor: 'rgba(168,85,247,0.25)',
                    glowHex: '#a855f7',
                    tag: 'Exclusive',
                    tagColor: 'bg-purple-500/15 text-purple-400',
                    orb1: 'bg-purple-400/10',
                    orb2: 'bg-indigo-500/8',
                    orb3: 'bg-purple-300/6',
                  },
                  {
                    id: 'INGAME CURRENCIES' as Category,
                    label: 'In-Game',
                    desc: 'Coins, items & passes',
                    icon: Gamepad2,
                    gradient: 'from-[#401818] to-[#1f1012]',
                    border: 'border-red-400/35 hover:border-red-300/65',
                    glow: 'hover:shadow-red-500/15',
                    iconBg: 'bg-red-400/15',
                    iconColor: 'text-red-200',
                    ringColor: 'rgba(248,113,113,0.35)',
                    glowHex: '#f87171',
                    tag: 'All Games',
                    tagColor: 'bg-red-950 text-red-200',
                    orb1: 'bg-red-400/15',
                    orb2: 'bg-rose-500/10',
                    orb3: 'bg-red-300/8',
                  },
                  {
                    id: 'ACCOUNTS' as Category,
                    label: 'Accounts',
                    desc: 'Ready-to-play',
                    icon: Users,
                    gradient: 'from-emerald-500/15 to-green-600/10',
                    border: 'border-emerald-500/20 hover:border-emerald-400/45',
                    glow: 'hover:shadow-emerald-500/15',
                    iconBg: 'bg-emerald-500/15',
                    iconColor: 'text-emerald-400',
                    ringColor: 'rgba(16,185,129,0.25)',
                    glowHex: '#10b981',
                    tag: 'Verified',
                    tagColor: 'bg-emerald-500/15 text-emerald-400',
                    orb1: 'bg-emerald-400/10',
                    orb2: 'bg-green-500/8',
                    orb3: 'bg-emerald-300/6',
                  },
                ] as const).map(cat => {
                  const CatIcon = cat.icon;
                  return (
                  <motion.div
                    key={cat.id}
                  >
                  <motion.button
                    whileHover={{ y: -6, scale: 1.03 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 22 }}
                    onClick={() => handleCategoryChange(cat.id)}
                  className={`group relative h-full min-h-44 w-full overflow-hidden rounded-2xl border bg-gradient-to-br ${cat.gradient} ${cat.border} p-3.5 text-left shadow-gold-lift inset-shadow-gold-edge active:inset-shadow-gold-recess sm:p-5 flex flex-col gap-3`}
                  >
                    {/* ── Floating background orbs ── */}
                    <div className={`absolute -top-8 -right-8 w-28 h-28 ${cat.orb1} rounded-full blur-3xl group-hover:scale-125 transition-transform duration-200`} />
                    <div className={`absolute -bottom-6 -left-6 w-20 h-20 ${cat.orb2} rounded-full blur-2xl group-hover:scale-110 transition-transform duration-200`} />
                    <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 ${cat.orb3} rounded-full blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-150`} />

                    {/* ── Shimmer sweep on hover ── */}
                    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
                      <div
                        className="absolute top-0 bottom-0 w-[40%] opacity-0 motion-safe:group-hover:opacity-100 transition-opacity duration-150"
                        style={{
                          background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.055), transparent)',
                          animation: 'bento-shimmer 1.6s ease-in-out infinite',
                        }}
                      />
                    </div>

                    {/* ── Subtle dot grid ── */}
                    <div className="absolute inset-0 pointer-events-none opacity-[0.03] group-hover:opacity-[0.06] transition-opacity duration-150" style={{
                      backgroundImage: `radial-gradient(circle, ${cat.glowHex} 1px, transparent 1px)`,
                      backgroundSize: '20px 20px',
                    }} />

                    {/* ── Floating images (set via admin panel) ── */}
                    {(cardFloats[cat.id] || []).map((url, pi) => url ? (
                      <img
                        key={pi}
                        src={url}
                        alt=""
                        className="absolute pointer-events-none select-none rounded-xl object-cover shadow-lg motion-reduce:![animation:none]"
                        onError={e => { e.currentTarget.hidden = true; }}
                        style={{
                          width: '28px',
                          height: '28px',
                          top: `${[14, 52, 70, 33][pi % 4]}%`,
                          right: `${[10, 5, 22, 30][pi % 4]}%`,
                          animation: `${['bento-float-a','bento-float-b','bento-float-c','bento-float-a'][pi % 4]} ${[3.2, 4.1, 3.7, 5.0][pi % 4]}s ease-in-out infinite`,
                          animationDelay: `${pi * 0.75}s`,
                          filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.5))',
                        }}
                      />
                    ) : null)}

                    {/* ── Pulse rings behind icon ── */}
                    <div className="relative">
                      <div className="flex items-start justify-between">
                        <div className="relative flex-none">
                          {/* Ring 1 */}
                          <div
                            className="absolute inset-0 rounded-xl sm:rounded-2xl hidden motion-safe:group-hover:block"
                            style={{
                              boxShadow: `0 0 0 2px ${cat.ringColor}`,
                              animation: 'bento-pulse-ring 2.4s ease-out infinite',
                            }}
                          />
                          {/* Ring 2 */}
                          <div
                            className="absolute inset-0 rounded-xl sm:rounded-2xl hidden motion-safe:group-hover:block"
                            style={{
                              boxShadow: `0 0 0 2px ${cat.ringColor}`,
                              animation: 'bento-pulse-ring 2.4s ease-out infinite',
                              animationDelay: '1.2s',
                            }}
                          />
                          {/* Icon box */}
                          <div className={`w-9 h-9 sm:w-12 sm:h-12 ${cat.iconBg} rounded-xl sm:rounded-2xl flex items-center justify-center`}
                            style={{ boxShadow: `0 0 20px ${cat.ringColor}` }}>
                            <CategoryArtwork
                              category={cat.id}
                              className="size-6 object-contain transition-transform duration-300 motion-safe:group-hover:scale-110 sm:size-8"
                              fallback={<CatIcon aria-hidden="true" className={`w-4 h-4 sm:w-6 sm:h-6 ${cat.iconColor} group-hover:scale-110 transition-transform duration-300`} />}
                            />
                          </div>
                        </div>

                        <span className={`hidden sm:inline-block text-xs font-bold px-2 py-1 rounded-full ${cat.tagColor} border border-current/20`}>
                          {cat.tag}
                        </span>
                      </div>
                    </div>

                    <div className="relative">
                      <p className="text-white font-bold text-sm sm:text-lg leading-tight tracking-tight">{cat.label}</p>
                      <p className="text-stone-300 text-sm mt-1">{cat.desc}</p>
                    </div>

                    <div className={`relative mt-auto flex items-center gap-1 text-sm font-bold ${cat.iconColor}`}>
                      <span>Shop now</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform duration-200" />
                    </div>
                  </motion.button>
                  </motion.div>
                  );
                })}
              </div>
            </div>
          </motion.main>
        ) : (
          <motion.main
            key="shop"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className={`mx-auto max-w-7xl px-4 sm:px-6 ${
              activeCategory === 'ROBUX'
                ? 'flex min-h-[calc(100svh-4rem)] flex-col justify-center pb-14 pt-9 sm:pb-16 sm:pt-12 lg:pb-[clamp(4rem,8svh,7rem)] lg:pt-[clamp(3.5rem,7svh,6rem)]'
                : 'pb-14 pt-6 sm:pb-16 sm:pt-9'
            }`}
            style={{
              '--catalog-accent': catalog.accent,
              '--catalog-edge': catalog.edge,
            } as CSSProperties}
          >
            {activeCategory !== 'ROBUX' && (
              <h1 className="sr-only">
                {{ 'INGAME CURRENCIES': 'In-game currencies & items', ACCOUNTS: 'Accounts', LIMITEDS: 'Limited collectibles' }[activeCategory]}
              </h1>
            )}

            {/* Layout: sidebar + content */}
            <div className="flex items-start gap-4 lg:gap-6">

              {/* Left sidebar — subcategories + filters — DESKTOP ONLY */}
                {(activeCategory === 'LIMITEDS' || activeCategory === 'INGAME CURRENCIES') && (
                  <motion.aside
                    key="subcategory-sidebar"
                    initial={{ x: -8 }}
                    animate={{ x: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                    className="hidden lg:flex flex-none w-44 xl:w-48"
                  >
                    <div className="w-full space-y-1 rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 p-2">

                      {/* Game / Type subcategory section */}
                      <div>
                        <p className="px-2 pb-2 pt-1 text-sm font-semibold text-neutral-200">
                          {activeCategory === 'LIMITEDS' ? 'Type' : 'Game'}
                        </p>
                        <div className="flex flex-col gap-0.5">
                          {(activeCategory === 'LIMITEDS' ? dynamicLimitedSubcats : ingameGameNames).map(sub => {
                            const isActive = activeCategory === 'LIMITEDS' ? limitedSubcat === sub : ingameSubcat === sub;
                            return (
                              <button
                                key={sub}
                                onClick={() => { if (activeCategory === 'LIMITEDS') { setLimitedSubcat(sub); } else { setIngameSubcat(sub); setIngameType('All'); } }}
                                aria-pressed={isActive}
                                className={`relative isolate flex min-h-11 w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left text-sm font-semibold transition-colors ${
                                  isActive ? 'text-[color:var(--catalog-accent)]' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                                }`}
                              >
                                {isActive && (
                                  <motion.div
                                    aria-hidden="true"
                                    layoutId={`subcat-pill-${activeCategory}`}
                                    className={`pointer-events-none absolute inset-0 z-0 rounded-xl border ${catalogSelected}`}
                                    transition={{ layout: { type: 'spring', stiffness: 420, damping: 38 } }}
                                  />
                                )}
                                {sub !== 'All' && activeCategory === 'INGAME CURRENCIES' && (
                                  ingameGameIconMap[sub]
                                    ? <img src={ingameGameIconMap[sub]} className="relative z-10 size-5 flex-none rounded-md object-cover" alt="" />
                                    : <span className="relative z-10 size-5 flex-none rounded-md border border-white/10 bg-zinc-800" />
                                )}
                                <span className="relative z-10 min-w-0 [overflow-wrap:anywhere]">{sub}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Ingame Type filter section */}
                      {activeCategory === 'INGAME CURRENCIES' && (
                        <>
                          <div className="h-px bg-white/[0.06] mx-2" />
                          <div>
                            <p className="px-2 py-2 text-sm font-semibold text-neutral-200">
                              Type
                            </p>
                            <div className="flex flex-col gap-0.5">
                              {INGAME_TYPES.map(type => {
                                const isActive = ingameType === type;
                                return (
                                  <button
                                    key={type}
                                    onClick={() => setIngameType(type)}
                                    aria-pressed={isActive}
                                    className={`relative isolate min-h-11 w-full rounded-xl px-3 py-1.5 text-left text-sm font-semibold transition-colors ${
                                      isActive ? 'text-[color:var(--catalog-accent)]' : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                                    }`}
                                  >
                                    {isActive && (
                                      <motion.div
                                        aria-hidden="true"
                                        layoutId="ingame-type-pill"
                                        className={`pointer-events-none absolute inset-0 z-0 rounded-xl border ${catalogSelected}`}
                                        transition={{ layout: { type: 'spring', stiffness: 420, damping: 38 } }}
                                      />
                                    )}
                                    <span className="relative z-10">{type}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}

                      {/* Filters section */}
                      <div className="h-px bg-white/[0.06] mx-2" />
                      <div>
                        <p className="flex items-center gap-1.5 px-2 py-2 text-sm font-semibold text-neutral-200">
                          <SlidersHorizontal className="w-2.5 h-2.5" />
                          Filters
                        </p>

                        {/* Sort */}
                        <div className="px-2 mb-2">
                          <p className="mb-1.5 flex items-center gap-1 text-sm text-neutral-300">
                            <ArrowUpDown className="w-2.5 h-2.5" /> Sort by
                          </p>
                          <div className="flex flex-col gap-0.5">
                            {([
                              { val: 'default', label: 'Featured' },
                              { val: 'price-asc', label: 'Price: Low → High' },
                              { val: 'price-desc', label: 'Price: High → Low' },
                              { val: 'name-asc', label: 'Name A → Z' },
                            ] as { val: SortOption; label: string }[]).map(({ val, label }) => (
                              <button
                                key={val}
                                onClick={() => setSortBy(val)}
                                aria-pressed={sortBy === val}
                                className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1 text-left text-sm font-medium transition-colors ${
                                  sortBy === val ? 'text-[color:var(--catalog-accent)]' : 'text-neutral-300 hover:text-white'
                                }`}
                              >
                                <span className={`flex size-3 flex-none items-center justify-center rounded-full border ${sortBy === val ? catalogSelected : 'border-white/20'}`}>
                                  {sortBy === val && <Check className="size-2" />}
                                </span>
                                {label}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* In-stock toggle */}
                        <button
                          onClick={() => setInStockOnly(v => !v)}
                          aria-pressed={inStockOnly}
                          className={`flex min-h-11 w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
                            inStockOnly ? 'text-[color:var(--catalog-accent)]' : 'text-neutral-300 hover:text-white'
                          }`}
                        >
                          <span className={`flex size-4 flex-none items-center justify-center rounded border ${inStockOnly ? catalogSelected : 'border-white/20'}`}>
                            {inStockOnly && <Check className="size-2.5" />}
                          </span>
                          In Stock Only
                        </button>
                      </div>

                    </div>
                  </motion.aside>
                )}

              {/* Main content area */}
              <div className="flex-1 min-w-0">
                {/* Search bar (non-ROBUX) */}
                {activeCategory !== 'ROBUX' && (() => {
                  const mobileFilterCount = [
                    ingameSubcat !== 'All',
                    ingameType !== 'All',
                    limitedSubcat !== 'All',
                    sortBy !== 'default',
                    inStockOnly,
                  ].filter(Boolean).length;
                  return (
                    <div className="mb-6 flex items-stretch gap-2 sm:mb-8">
                      <div className="relative min-w-0 flex-1">
                        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-[color:var(--catalog-accent)]" />
                        <input
                          type="text"
                          aria-label="Search the current category"
                          value={searchQuery}
                          onChange={e => setSearchQuery(e.target.value)}
                          placeholder={
                            activeCategory === 'INGAME CURRENCIES'
                              ? ingameSubcat !== 'All' ? `Search in ${ingameSubcat}…` : 'Search in-game currencies…'
                              : `Search ${activeCategory.toLowerCase()}…`
                          }
                          className="h-12 w-full rounded-xl border border-white/15 bg-gradient-to-b from-neutral-900 to-neutral-950 pl-11 pr-12 text-sm text-white placeholder:text-neutral-400 transition-colors hover:border-[color:var(--catalog-edge)] focus-visible:outline-[color:var(--catalog-accent)]"
                          style={{ backdropFilter: 'blur(8px)' }}
                        />
                        {searchQuery && (
                          <button
                            aria-label="Clear search"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-0.5 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-xl text-stone-300 hover:text-white"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      {/* Mobile filter button — 3-line icon, hidden on desktop */}
                      <button
                        className={`relative flex size-12 flex-none items-center justify-center rounded-xl border transition-colors lg:hidden ${
                          mobileFilterCount > 0
                            ? catalogSelected
                            : catalogUnselected
                        }`}
                        onClick={() => setShowMobileFilters(true)}
                        aria-label="Filters"
                        aria-expanded={showMobileFilters}
                      >
                        <SlidersHorizontal className="w-4 h-4" />
                        {mobileFilterCount > 0 && (
                          <span className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-[color:var(--catalog-accent)] text-xs font-bold text-neutral-950">
                            {mobileFilterCount}
                          </span>
                        )}
                      </button>
                    </div>
                  );
                })()}

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeCategory}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                  >
                    {activeCategory === 'ROBUX' ? (
                      <RobuxSelector onAddToCart={addToCart} delivery={robuxDelivery} onDeliveryChange={setRobuxDelivery} />
                    ) : (
                      <ProductGrid
                        products={filteredProducts}
                        onAddToCart={addToCart}
                        searchQuery={searchQuery}
                        hasFilters={!!(searchQuery || limitedSubcat !== 'All' || ingameSubcat !== 'All' || ingameType !== 'All' || inStockOnly)}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
            {/* ── Mobile filter bottom sheet ── */}
            <AnimatePresence>
              {showMobileFilters && (
                <>
                  {/* Backdrop */}
                  <motion.div
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 z-[55] lg:hidden"
                    onClick={() => setShowMobileFilters(false)}
                  />
                  {/* Sheet */}
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                    className="fixed inset-x-0 bottom-0 z-[56] mx-auto max-h-[85dvh] max-w-xl overflow-y-auto rounded-t-3xl border border-white/15 bg-gradient-to-b from-neutral-900 to-neutral-950 lg:hidden"
                    style={{ backdropFilter: 'blur(20px)' }}
                  >
                    {/* Handle bar */}
                    <div className="flex justify-center pt-3 pb-1">
                      <div className="w-10 h-1 bg-white/20 rounded-full" />
                    </div>

                    <div className="px-5 pb-8 pt-2 space-y-5">
                      {/* Header */}
                      <div className="flex items-center justify-between">
                        <p className="text-white font-bold text-base">Filters</p>
                        <button
                          onClick={() => { setIngameSubcat('All'); setIngameType('All'); setLimitedSubcat('All'); setSortBy('default'); setInStockOnly(false); }}
                          className="min-h-11 rounded-lg px-2 text-sm font-semibold text-[color:var(--catalog-accent)] hover:text-white"
                        >
                          Reset all
                        </button>
                      </div>

                      {/* Games — INGAME only */}
                      {activeCategory === 'INGAME CURRENCIES' && (
                        <div>
                          <p className="mb-2.5 text-sm font-semibold text-neutral-200">Game</p>
                          <div className="flex flex-wrap gap-2">
                            {ingameGameNames.map(sub => (
                              <button key={sub}
                                onClick={() => { setIngameSubcat(sub); setIngameType('All'); }}
                                aria-pressed={ingameSubcat === sub}
                                className={`flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${ingameSubcat === sub ? catalogSelected : catalogUnselected}`}
                              >
                                {sub !== 'All' && ingameGameIconMap[sub] && (
                                  <img src={ingameGameIconMap[sub]} className="w-4 h-4 rounded object-cover flex-none" alt="" />
                                )}
                                {sub}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Item Type — INGAME or LIMITED */}
                      {(activeCategory === 'INGAME CURRENCIES' || activeCategory === 'LIMITEDS') && (
                        <div>
                          <p className="mb-2.5 text-sm font-semibold text-neutral-200">
                            {activeCategory === 'LIMITEDS' ? 'Item Type' : 'Type'}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            {(activeCategory === 'LIMITEDS' ? dynamicLimitedSubcats : INGAME_TYPES).map(sub => {
                              const active = activeCategory === 'LIMITEDS' ? limitedSubcat === sub : ingameType === sub;
                              return (
                                <button key={sub}
                                  onClick={() => activeCategory === 'LIMITEDS' ? setLimitedSubcat(sub) : setIngameType(sub)}
                                  aria-pressed={active}
                                  className={`min-h-11 rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${active ? catalogSelected : catalogUnselected}`}
                                >{sub}</button>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Sort */}
                      <div>
                        <p className="mb-2.5 text-sm font-semibold text-neutral-200">Sort by</p>
                        <div className="grid grid-cols-2 gap-2">
                          {([
                            { val: 'default', label: 'Featured' },
                            { val: 'price-asc', label: 'Price: Low → High' },
                            { val: 'price-desc', label: 'Price: High → Low' },
                            { val: 'name-asc', label: 'Name A → Z' },
                          ] as { val: SortOption; label: string }[]).map(({ val, label }) => (
                            <button key={val} onClick={() => setSortBy(val)}
                              aria-pressed={sortBy === val}
                              className={`flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition-colors ${sortBy === val ? catalogSelected : catalogUnselected}`}
                            >
                              <span className={`flex size-3.5 flex-none items-center justify-center rounded-full border ${sortBy === val ? catalogSelected : 'border-white/20'}`}>
                                {sortBy === val && <Check className="size-2" />}
                              </span>
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* In Stock */}
                      <button
                        onClick={() => setInStockOnly(v => !v)}
                        aria-pressed={inStockOnly}
                        className={`flex min-h-11 w-full items-center justify-between rounded-2xl border px-4 py-3.5 transition-colors ${inStockOnly ? catalogSelected : catalogUnselected}`}
                      >
                        <span className="text-sm font-semibold">In Stock Only</span>
                        <span className={`flex size-5 flex-none items-center justify-center rounded border ${inStockOnly ? catalogSelected : 'border-white/20'}`}>
                          {inStockOnly && <Check className="size-3" />}
                        </span>
                      </button>

                      {/* Done button */}
                      <motion.button
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setShowMobileFilters(false)}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-neutral-800 py-4 text-sm font-bold text-neutral-50 hover:bg-neutral-700"
                      >
                        Show Results
                        <ArrowRight aria-hidden="true" className="size-4 text-[color:var(--catalog-accent)]" />
                      </motion.button>
                    </div>
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </motion.main>
        )}
      </AnimatePresence>}

      <Footer showReviewPreview={!isStandalonePage} onNavigate={(section) => handleCategoryChange(section as Category)} onLogin={() => setIsAuthModalOpen(true)} />
      <ScrollRestoration />

      <Cart
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        onLogin={() => setIsAuthModalOpen(true)}
        items={cartItems}
        robuxDelivery={robuxDelivery}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeFromCart}
        total={cartTotal}
        onCheckoutComplete={() => { setCartItems([]); setRobuxDelivery('self'); }}
      />
      <AuthModal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} />
      <UserDashboard isOpen={isDashboardOpen} onClose={() => setIsDashboardOpen(false)} />
      <AdminPanel isOpen={isAdminOpen} onClose={() => setIsAdminOpen(false)} />
      <ChatWidget isCartOpen={isCartOpen} />
    </div>
  );
}

const router = createBrowserRouter([{
  path: '/',
  Component: AppContent,
  children: [
    { index: true, element: null },
    { path: 'reviews', Component: ReviewsPage },
    { path: 'prime', Component: PrimePage },
  ],
}]);

export default function App() {
  return (
    <SettingsProvider>
      <CurrencyProvider>
        <AuthProvider>
          <MotionConfig reducedMotion="user"><RouterProvider router={router} /></MotionConfig>
        </AuthProvider>
      </CurrencyProvider>
    </SettingsProvider>
  );
}
