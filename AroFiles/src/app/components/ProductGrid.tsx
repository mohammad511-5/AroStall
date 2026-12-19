import { motion, type Variants } from 'motion/react';
import { SearchX } from 'lucide-react';
import { ProductCard } from './ProductCard';
import { storefrontCopy as t } from '../storefrontCopy';
import type { Product } from '../App';

interface ProductGridProps {
  products: Product[];
  onAddToCart: (product: Product) => void;
  searchQuery?: string;
  hasFilters?: boolean;
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, type: 'spring', stiffness: 130, damping: 18 } },
};

export function ProductGrid({ products, onAddToCart, searchQuery, hasFilters }: ProductGridProps) {

  if (products.length === 0 && searchQuery) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col items-center justify-center py-28 text-center"
      >
        <div className="mb-5 grid size-16 place-items-center rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 text-[color:var(--catalog-accent)]">
          <SearchX className="size-7" />
        </div>
        <p className="mb-1.5 break-all text-base font-semibold text-neutral-100">No results for "{searchQuery}"</p>
        <p className="text-sm text-neutral-300">Try a different search term</p>
      </motion.div>
    );
  }

  if (products.length === 0) {
    if (hasFilters) {
      return (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-28 text-center"
        >
          <div className="mb-5 grid size-16 place-items-center rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 text-[color:var(--catalog-accent)]">
            <SearchX className="size-7" />
          </div>
          <p className="mb-1.5 text-base font-semibold text-neutral-100">No products match your filters</p>
          <p className="text-sm text-neutral-300">Try removing a filter or changing your selection</p>
        </motion.div>
      );
    }
    return (
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col items-center justify-center py-28"
      >
        <motion.p
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.08, type: 'spring', stiffness: 160 }}
          className="text-center text-3xl font-extrabold tracking-widest text-neutral-100 sm:text-6xl"
          style={{ fontFamily: "'Cinzel', serif" }}
        >
          {t.comingSoon}
        </motion.p>
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="mt-5 h-px w-32 bg-gradient-to-r from-transparent via-[color:var(--catalog-edge)] to-transparent"
        />
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-4 text-sm tracking-wide text-neutral-300"
        >
          This category is being stocked up
        </motion.p>
      </motion.div>
    );
  }

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="show"
      className="grid grid-cols-1 gap-x-3 gap-y-6 min-[400px]:grid-cols-2 sm:gap-x-5 sm:gap-y-8 xl:grid-cols-3"
    >
      {products.map((product) => (
        <motion.div key={product.id} variants={item} className="min-w-0">
          <ProductCard product={product} onAddToCart={onAddToCart} />
        </motion.div>
      ))}
    </motion.div>
  );
}
