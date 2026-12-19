import { useState, useEffect, useRef } from 'react';
import { Star, Send, ChevronDown, ChevronUp, MessageSquarePlus, ShoppingBag, Zap, Package, Tag, ArrowLeft, ArrowRight, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useOutletContext } from 'react-router';
import { supabase } from '../../lib/supabase';
import { useSettings } from '../../contexts/SettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import logoImg from '../../imports/ChatGPT_Image_Jul_2__2026__02_14_30_AM.png';
import { DiscordLogo } from './DiscordLogo';

interface Review {
  id: string;
  name: string;
  rating: number;
  content: string;
  created_at: string;
}

const RATINGS = [1, 2, 3, 4, 5];
const REVIEW_PAGE_SIZE = 10;
const reviewControl = 'inline-flex min-h-11 items-center justify-center rounded-xl border border-white/15 bg-neutral-900 px-3 text-sm font-semibold text-stone-100 hover:border-amber-200/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow-200 disabled:cursor-not-allowed disabled:opacity-60';

function StarRating({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
  const [hovered, setHovered] = useState(0);
  if (!onChange) {
    return <span className="inline-flex items-center gap-1 text-sm font-semibold text-yellow-200" aria-label={`${value} out of 5 stars`}><Star aria-hidden="true" className="size-4 fill-current" /> {value}/5</span>;
  }
  return (
    <div className="flex gap-1">
      {RATINGS.map(n => (
        <button
          key={n}
          type="button"
          aria-label={`Rate ${n} out of 5 stars`}
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          onMouseEnter={() => setHovered(n)}
          onMouseLeave={() => setHovered(0)}
          className="grid size-11 place-items-center rounded-lg hover:bg-white/10"
        >
          <Star
            className={`w-4 h-4 transition-colors ${
              n <= (hovered || value) ? 'text-yellow-400 fill-yellow-400' : 'text-white/20'
            }`}
          />
        </button>
      ))}
    </div>
  );
}

function ReviewCard({ review }: { review: Review }) {
  const date = new Date(review.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return (
    <article className="flex min-w-0 flex-col gap-3 rounded-2xl border border-frame-edge bg-gradient-to-b from-[#2e2114] to-[#15120e] p-4 inset-shadow-gold-edge">
      <div className="flex items-center gap-3">
        <div className="min-w-0">
          <p className="text-white text-sm font-semibold truncate">{review.name}</p>
          <p className="text-stone-300 text-sm">{date}</p>
        </div>
        <div className="ml-auto flex-none">
          <StarRating value={review.rating} />
        </div>
      </div>
      <p className="text-stone-300 text-sm leading-relaxed [overflow-wrap:anywhere]">{review.content}</p>
    </article>
  );
}

const GUIDES = [
  {
    id: 'sell',
    label: 'How to Sell',
    icon: Tag,
    color: 'text-green-400',
    steps: [
      <span><DiscordLogo className="mr-1 inline-block size-4 align-text-bottom" />Join our Discord server using the "Sell Your Items" button.</span>,
      'Open a ticket in the #sell-items channel.',
      'Provide your item name, screenshots, and asking price.',
      'Our team will verify and list your item on the marketplace.',
      'Once sold, you receive payment via bKash, Nagad, or crypto.',
    ],
  },
  {
    id: 'limiteds',
    label: 'Buy Limiteds',
    icon: Package,
    color: 'text-yellow-400',
    steps: [
      'Browse the Limiteds section using the top navigation.',
      'Filter by type (Hats, Faces, Hair, etc.) from the left sidebar.',
      'Click "Add to Cart" on the limited you want.',
      'Proceed to checkout and choose your payment method.',
      'After payment, provide your Roblox username.',
      'Item will be transferred to your account within 24 hours.',
    ],
  },
  {
    id: 'ingame',
    label: 'Buy In-Game Items',
    icon: Zap,
    color: 'text-blue-400',
    steps: [
      'Go to the In-Game section and pick your game from the sidebar.',
      'Filter by type: Currency, Items, or Gamepass.',
      'Add items to cart and checkout.',
      'Choose bKash, Nagad, or crypto as payment.',
      'Share your Roblox username and in-game details.',
      'Delivery is instant to a few minutes depending on item.',
    ],
  },
];

function GuideAccordion() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className="space-y-2">
      {GUIDES.map(({ id, label, icon: Icon, color, steps }) => (
        <div key={id} className="bg-zinc-900/50 border border-white/[0.07] rounded-xl overflow-hidden">
          <button
            onClick={() => setOpen(open === id ? null : id)}
            className="w-full flex items-center justify-between px-4 py-3 text-left"
          >
            <span className="flex items-center gap-2.5 text-sm font-semibold text-white/80">
              <Icon className={`w-4 h-4 ${color}`} />
              {label}
            </span>
            {open === id ? (
              <ChevronUp className="w-4 h-4 text-white/30" />
            ) : (
              <ChevronDown className="w-4 h-4 text-white/30" />
            )}
          </button>
          <AnimatePresence initial={false}>
            {open === id && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden"
              >
                <ol className="px-4 pb-4 space-y-2">
                  {steps.map((step, i) => (
                    <li key={i} className="flex gap-3 text-xs text-white/50 leading-relaxed">
                      <span className={`flex-none w-5 h-5 rounded-full border ${color.replace('text-', 'border-')}/40 ${color.replace('text-', 'bg-')}/10 flex items-center justify-center font-bold text-[10px] ${color} mt-0.5`}>
                        {i + 1}
                      </span>
                      {step}
                    </li>
                  ))}
                </ol>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function ReviewsPage() {
  const { onLogin } = useOutletContext<{ onLogin: () => void }>();
  const mainRef = useRef<HTMLElement>(null);
  useEffect(() => { mainRef.current?.focus({ preventScroll: true }); }, []);

  return (
    <main ref={mainRef} tabIndex={-1} aria-labelledby="player-reviews-heading" className="min-h-[60vh] outline-none">
      <ReviewSection fullPage onLogin={onLogin} />
    </main>
  );
}

function ReviewSection({ fullPage = false, onLogin }: { fullPage?: boolean; onLogin: () => void }) {
  const { user } = useAuth();
  return <ReviewSectionContent key={user?.id ?? 'guest'} userId={user?.id} fullPage={fullPage} onLogin={onLogin} />;
}

function ReviewSectionContent({ userId, fullPage, onLogin }: { userId?: string; fullPage: boolean; onLogin: () => void }) {
  const Heading = fullPage ? 'h1' : 'h2';
  const [ratingFilter, setRatingFilter] = useState(0);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [reviewPage, setReviewPage] = useState<{ key: string; rows: Review[]; count: number; error: boolean }>();
  const [reviewStats, setReviewStats] = useState<{ count: number; average: number | null }>();
  const [showForm, setShowForm] = useState(false);
  const [checking, setChecking] = useState(false);
  const [reviewMessage, setReviewMessage] = useState('');
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const requestKey = `${ratingFilter}:${page}:${revision}`;
  const activePage = reviewPage?.key === requestKey ? reviewPage : undefined;
  const reviews = activePage?.rows ?? [];

  useEffect(() => {
    const controller = new AbortController();
    const offset = page * REVIEW_PAGE_SIZE;
    const query = supabase.from('reviews').select('id,name,rating,content,created_at', { count: 'exact' });
    if (ratingFilter) query.eq('rating', ratingFilter);
    void query.order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + REVIEW_PAGE_SIZE - 1).abortSignal(controller.signal)
      .then(({ data, count, error }) => {
        if (controller.signal.aborted) return;
        setReviewPage({ key: requestKey, rows: data ?? [], count: count ?? 0, error: Boolean(error) });
      });
    return () => controller.abort();
  }, [page, ratingFilter, requestKey]);

  useEffect(() => {
    const controller = new AbortController();
    const countReviews = () => supabase.from('reviews').select('id', { count: 'exact', head: true });
    void Promise.all([
      countReviews().abortSignal(controller.signal),
      ...RATINGS.map(stars => countReviews().eq('rating', stars).abortSignal(controller.signal)),
    ]).then(([total, ...counts]) => {
      if (controller.signal.aborted || total.error || counts.some(result => result.error)) return;
      const rated = counts.reduce((sum, result) => sum + (result.count ?? 0), 0);
      const points = counts.reduce((sum, result, index) => sum + (result.count ?? 0) * RATINGS[index], 0);
      setReviewStats({ count: total.count ?? 0, average: rated ? points / rated : null });
    });
    return () => controller.abort();
  }, [revision]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = 0;
  }, [ratingFilter, revision]);

  const openReview = async () => {
    if (!userId) { onLogin(); return; }
    if (showForm) { setShowForm(false); return; }
    if (checking) return;
    setChecking(true);
    setReviewMessage('');
    try {
      const { data, error } = await supabase.rpc('can_post_store_review');
      if (error) throw error;
      if (data === true) setShowForm(true);
      else setReviewMessage('You can write a review after at least one order on your account has been delivered.');
    } catch {
      setReviewMessage('Couldn’t verify your orders right now. Please try again.');
    } finally {
      setChecking(false);
    }
  };

  const submitReview = async () => {
    if (!userId || !showForm || !name.trim() || !content.trim() || submitting) return;
    setSubmitting(true);
    setReviewMessage('');
    try {
      const { data, error } = await supabase.rpc('post_store_review', {
        review_name: name.trim(), review_rating: rating, review_content: content.trim(),
      }).single();
      if (error?.code === '42501') {
        setShowForm(false);
        setReviewMessage('Sign in with an account that has at least one delivered order to post a review.');
        return;
      }
      if (error || !data) throw error;
      setRatingFilter(0);
      setPage(0);
      setRevision(current => current + 1);
      setSubmitted(true);
      setName(''); setContent(''); setRating(5);
      setTimeout(() => { setSubmitted(false); setShowForm(false); }, 2500);
    } catch {
      setReviewMessage('Your review wasn’t posted. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
      <section aria-labelledby="player-reviews-heading" className={`mx-auto max-w-7xl px-4 sm:px-6 ${fullPage ? 'pb-14 pt-6 sm:pb-16 sm:pt-9' : 'pb-10 pt-14 sm:pb-12 sm:pt-16'}`}>
        {fullPage && <Link to="/" className={`${reviewControl} mb-7 gap-2`}>
          <ArrowLeft aria-hidden="true" className="size-4 text-yellow-200" /> Back to marketplace
        </Link>}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-yellow-200">Community</p>
            <div className="mb-1 flex flex-wrap items-center gap-3">
              <Heading id="player-reviews-heading" className={`font-semibold text-[#fff4dc] ${fullPage ? 'text-3xl sm:text-4xl' : 'text-2xl sm:text-3xl'}`}>Player reviews</Heading>
              {reviewStats && <div className="flex items-center gap-2 rounded-full border border-yellow-500/20 bg-yellow-500/10 px-2.5 py-1">
                {reviewStats.average !== null && <StarRating value={Number(reviewStats.average.toFixed(1))} />}
                <span className="text-sm text-stone-300">{reviewStats.count.toLocaleString()} {reviewStats.count === 1 ? 'review' : 'reviews'}</span>
              </div>}
            </div>
            <p className="text-stone-300 text-sm">Read what other players shared about their orders.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => void openReview()}
              disabled={checking}
              aria-expanded={showForm}
              className={`${reviewControl} gap-2 border-yellow-500/30 bg-yellow-500/10 text-yellow-200 transition-colors hover:bg-yellow-500/15`}
            >
              <MessageSquarePlus aria-hidden="true" className="size-4 shrink-0" />
              {!userId ? 'Log in to review' : checking ? 'Checking orders…' : 'Write a review'}
            </motion.button>
            {!fullPage && <Link to="/reviews" className={`${reviewControl} gap-2`}>
              See all reviews <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-yellow-200" />
            </Link>}
          </div>
        </div>
        {reviewMessage && <p role="status" className="mb-4 text-sm text-stone-200">{reviewMessage}</p>}

        {/* Review Form */}
        <AnimatePresence>
          {userId && showForm && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
              className="overflow-hidden mb-6"
            >
              <div className="bg-zinc-900/60 border border-yellow-500/20 rounded-2xl p-5">
                {submitted ? (
                  <div className="text-center py-4">
                    <div className="text-3xl mb-2">🎉</div>
                    <p className="text-yellow-400 font-bold">Thanks for your review!</p>
                    <p className="text-white/40 text-sm mt-1">It's now live for everyone to see.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-white font-semibold text-sm">Share your experience</p>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-stone-300 text-sm">Rating</span>
                      <StarRating value={rating} onChange={setRating} />
                    </div>
                    <input
                      aria-label="Reviewer name"
                      maxLength={64}
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="Your Roblox username..."
                      className="w-full bg-white/5 border border-white/10 focus:border-yellow-500/40 rounded-xl px-4 py-2.5 text-white text-sm placeholder-white/25 outline-none transition-all"
                    />
                    <textarea
                      aria-label="Your review"
                      maxLength={1500}
                      value={content}
                      onChange={e => setContent(e.target.value)}
                      placeholder="Tell others about your experience..."
                      rows={3}
                      className="w-full bg-white/5 border border-white/10 focus:border-yellow-500/40 rounded-xl px-4 py-2.5 text-white text-sm placeholder-white/25 outline-none transition-all resize-none"
                    />
                    <div className="flex gap-2 justify-end">
                      <button
                        onClick={() => setShowForm(false)}
                        className="min-h-11 px-4 py-2 text-sm font-medium text-stone-300 transition-colors hover:text-white"
                      >
                        Cancel
                      </button>
                      <motion.button
                        whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                        onClick={submitReview}
                        disabled={!name.trim() || !content.trim() || submitting}
                        className="flex min-h-11 items-center gap-2 bg-gradient-to-r from-yellow-400 to-amber-500 hover:from-yellow-300 hover:to-amber-400 disabled:opacity-40 text-black font-bold text-sm px-5 py-2 rounded-xl transition-all shadow-md shadow-yellow-500/20"
                      >
                        <Send className="w-3.5 h-3.5" />
                        {submitting ? 'Posting…' : 'Post Review'}
                      </motion.button>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {fullPage && <div className="mb-4">
          <label className="inline-flex flex-wrap items-center gap-2 text-sm text-stone-300">
            Filter by rating
            <select className={reviewControl} value={ratingFilter} onChange={event => { setRatingFilter(Number(event.target.value)); setPage(0); }}>
              <option value={0}>All ratings</option>
              {RATINGS.map(stars => <option key={stars} value={stars}>{stars} {stars === 1 ? 'star' : 'stars'}</option>)}
            </select>
          </label>
        </div>}
        {fullPage && <nav aria-label="Review pages" className="mb-4 flex flex-wrap items-center gap-2">
          <button type="button" className={reviewControl} disabled={page === 0} onClick={() => setPage(current => current - 1)}>Previous</button>
          <span role="status" className="px-1 text-sm text-stone-300">
            Page {page + 1}{activePage && !activePage.error ? ` of ${Math.max(1, Math.ceil(activePage.count / REVIEW_PAGE_SIZE))}` : ''}
          </span>
          <button type="button" className={reviewControl} disabled={!activePage || (page + 1) * REVIEW_PAGE_SIZE >= activePage.count} onClick={() => setPage(current => current + 1)}>Next</button>
        </nav>}
        <div id="player-reviews-list" aria-busy={!activePage}>
          {reviews.length > 0 ? (
            <div
              ref={scrollRef}
              className={fullPage ? 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3' : 'grid snap-x auto-cols-[min(18rem,90%)] grid-flow-col gap-3 overflow-x-auto pb-2 [&>article]:snap-start'}
              tabIndex={fullPage ? undefined : 0}
              role={fullPage ? undefined : 'region'}
              aria-label={fullPage ? undefined : 'Latest player reviews'}
            >
              {reviews.map(review => <ReviewCard key={review.id} review={review} />)}
            </div>
          ) : <p role="status" className="rounded-2xl border border-white/10 bg-[#19150f] p-4 text-sm text-stone-300">
            {!activePage ? 'Loading reviews…' : activePage.error ? 'Reviews are temporarily unavailable.' : ratingFilter ? 'No reviews with this rating.' : 'No reviews yet.'}
          </p>}
        </div>
      </section>
  );
}

export function Footer({ onNavigate, onLogin, showReviewPreview }: { onNavigate?: (section: string) => void; onLogin: () => void; showReviewPreview: boolean }) {
  const { settings } = useSettings();
  const [logoFailed, setLogoFailed] = useState(false);
  return (
    <footer className="border-t border-amber-100/12 bg-[#11100e]">
      {showReviewPreview && <ReviewSection onLogin={onLogin} />}
      {/* ── Info + Links grid ── */}
      <div className="border-t border-white/[0.05]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Brand column */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl border border-amber-200/25 bg-neutral-950">
                {logoFailed ? <ShoppingBag aria-hidden="true" className="size-5 text-yellow-300" /> : (
                  <img src={logoImg} alt="" width={40} height={40} className="size-full object-contain" onError={() => setLogoFailed(true)} />
                )}
              </div>
              <span className="font-bold text-lg text-yellow-400" style={{ fontFamily: "'Cinzel', serif" }}>AroStall</span>
            </div>
            <p className="text-stone-300 text-sm leading-relaxed mb-4">
              An independent marketplace for Robux, Limiteds, accounts, and in-game items.
            </p>
          </div>

          {/* Guides accordion */}
          <div className="lg:col-span-2">
            <p className="text-sm text-yellow-200 font-semibold mb-3">Guides</p>
            <GuideAccordion />
          </div>

          {/* Links column */}
          <div>
            <p className="text-sm text-yellow-200 font-semibold mb-3">Quick links</p>
            <ul className="mb-4">
              {[
                { label: 'Buy Robux', section: 'ROBUX' },
                { label: 'Buy Limiteds', section: 'LIMITEDS' },
                { label: 'In-Game Items', section: 'INGAME CURRENCIES' },
                { label: 'Accounts', section: 'ACCOUNTS' },
              ].map(({ label, section }) => (
                <li key={section}>
                  <button
                    onClick={() => onNavigate?.(section)}
                    className="flex min-h-11 items-center gap-1.5 text-stone-300 hover:text-yellow-300 text-sm font-medium transition-colors group"
                  >
                    <ArrowRight aria-hidden="true" className="size-4 text-yellow-300" />
                    {label}
                  </button>
                </li>
              ))}
            </ul>

            <p className="text-sm text-yellow-200 font-semibold mb-2">Contact us</p>
            <div className="space-y-2">
              <a
                href={settings.discord_url || 'https://discord.gg/c5wrvVcKem'}
                target="_blank" rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 text-stone-300 hover:text-yellow-300 text-sm font-medium transition-colors"
              >
                <DiscordLogo className="size-4" />
                Discord Server
                <ExternalLink className="w-2.5 h-2.5 opacity-50" />
              </a>
              <a
                href={`https://wa.me/${settings.whatsapp_number || '8801410340055'}`}
                target="_blank" rel="noopener noreferrer"
                className="flex min-h-11 items-center gap-2 text-stone-300 hover:text-yellow-300 text-sm font-medium transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current flex-none">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z"/>
                </svg>
                WhatsApp
                <ExternalLink className="w-2.5 h-2.5 opacity-50" />
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Copyright bar ── */}
      <div className="border-t border-white/[0.04] bg-black/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p className="text-stone-300 text-sm">
            © {new Date().getFullYear()} AroStall. All rights reserved. Not affiliated with Roblox Corporation.
          </p>
          <span className="text-stone-300 text-sm">Made in Bangladesh</span>
        </div>
      </div>

    </footer>
  );
}
