import { useState } from 'react';
import { ShoppingCart, Package } from 'lucide-react';
import { motion } from 'motion/react';
import type { Product } from '../App';
import { useCurrency } from '../../contexts/CurrencyContext';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const { currency } = useCurrency();
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const isOutOfStock = product.stock != null ? product.stock <= 0 : /out of stock|sold out/i.test(product.stockLabel ?? '');

  const displayPrice = currency === 'USD' && product.priceUsd
    ? `$${product.priceUsd.toLocaleString()}`
    : `৳${product.price.toLocaleString()}`;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, type: 'spring', stiffness: 140 }}
      whileHover={{ y: -5, transition: { type: 'spring', stiffness: 400, damping: 24 } }}
      className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-neutral-900 to-neutral-950 shadow-lg shadow-black/25 transition-colors duration-300 hover:border-[color:var(--catalog-edge)] forced-colors:border-[CanvasText]"
      style={{ backdropFilter: 'blur(4px)' }}
    >
      {/* Hover glow */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none rounded-2xl" style={{
        background: 'radial-gradient(ellipse at 50% 0%, #ffffff0a, transparent 70%)',
      }} />

      {/* Image */}
      <div className="relative aspect-[16/10] overflow-hidden bg-neutral-900">
        {product.image && failedImage !== product.image ? <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={() => setFailedImage(product.image)}
          className="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-500"
        /> : <div className="grid h-full place-items-center text-[color:var(--catalog-accent)]" role="img" aria-label="Product image unavailable"><Package className="size-8" /></div>}
        {/* Bottom gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-zinc-900/80 via-transparent to-transparent" />

        {/* Stock badge */}
        {(product.stockLabel || isOutOfStock) && (
          <div className={`absolute top-3 left-3 text-xs font-bold px-2.5 py-1 rounded-full leading-none ${
            isOutOfStock
              ? 'bg-red-950 text-red-100'
              : 'bg-emerald-950 text-emerald-100'
          }`} style={{ backdropFilter: 'blur(6px)' }}>
            {isOutOfStock ? 'Sold out' : product.stockLabel}
          </div>
        )}

        {/* Low stock warning (for items without stockLabel) */}
        {product.stock != null && product.stock < 10 && !product.stockLabel && !isOutOfStock && (
          <div className="absolute top-3 right-3 bg-black/60 text-yellow-400 text-xs px-2 py-1 rounded-full font-medium border border-yellow-500/30 flex items-center gap-1" style={{ backdropFilter: 'blur(6px)' }}>
            <Package className="w-3 h-3" />
            {product.stock} left
          </div>
        )}

        {/* Subcategory chip */}
        {product.subcategory && (
          <div className="absolute bottom-3 right-3 max-w-[calc(100%-1.5rem)] truncate rounded-full border border-white/15 bg-neutral-950 px-2.5 py-1 text-xs font-semibold text-neutral-200">
            {product.subcategory}
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <h3 className="text-stone-100 font-semibold text-sm sm:text-base leading-snug mb-1 break-words">
          {product.name}
        </h3>
        <p className="text-stone-300 text-sm mb-3 sm:mb-4 line-clamp-2">{product.description}</p>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <div className="min-w-0">
            <span className="text-sm font-bold leading-none text-[color:var(--catalog-accent)] sm:text-lg">{displayPrice}</span>
            {currency === 'BDT' && product.priceUsd && (
              <span className="text-stone-300 text-sm ml-1 hidden sm:inline">${product.priceUsd}</span>
            )}
          </div>

          <motion.button
            whileHover={isOutOfStock ? {} : { scale: 1.06 }}
            whileTap={isOutOfStock ? {} : { scale: 0.94 }}
            onClick={() => !isOutOfStock && onAddToCart(product)}
            disabled={isOutOfStock}
            aria-label={isOutOfStock ? `${product.name} is sold out` : `Add ${product.name} to cart`}
            className={`flex min-h-11 items-center gap-1.5 px-3 rounded-xl text-sm font-bold transition-colors flex-none ${
              isOutOfStock
                ? 'bg-white/[0.06] text-stone-300 cursor-not-allowed'
                : 'border border-white/15 bg-neutral-800 text-neutral-100 hover:border-[color:var(--catalog-edge)] hover:bg-neutral-700'
            }`}
          >
            <ShoppingCart className={`w-3 h-3 sm:w-3.5 sm:h-3.5 ${isOutOfStock ? '' : 'text-[color:var(--catalog-accent)]'}`} />
            <span className="hidden sm:inline">{isOutOfStock ? 'Sold Out' : 'Add'}</span>
            <span className="sm:hidden">{isOutOfStock ? 'Out' : 'Add'}</span>
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
