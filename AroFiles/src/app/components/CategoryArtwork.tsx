import { useState, type ReactNode } from 'react';
import type { Category } from '../App';
import robuxImage from '../../imports/robux-category-gold.webp';
import limitedsImage from '../../imports/limiteds-category.webp';
import ingameImage from '../../imports/ingame-category.webp';

const artwork: Partial<Record<Category, string>> = {
  ROBUX: robuxImage,
  LIMITEDS: limitedsImage,
  'INGAME CURRENCIES': ingameImage,
};

export function CategoryArtwork({ category, className, fallback }: {
  category: Category;
  className: string;
  fallback: ReactNode;
}) {
  const [failedSource, setFailedSource] = useState<string>();
  const source = artwork[category];
  if (!source || source === failedSource) return fallback;

  return (
    <img
      src={source}
      alt=""
      onError={() => setFailedSource(source)}
      className={`${className} ${category === 'LIMITEDS' ? 'drop-shadow-[0_0_1px_#c4b5fd90]' : ''}`}
    />
  );
}
