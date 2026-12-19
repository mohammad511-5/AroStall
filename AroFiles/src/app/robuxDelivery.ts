export type RobuxDelivery = 'self' | 'gift-limited' | 'gift-eligible';

export function robuxCap(delivery: RobuxDelivery, primeVerified: boolean) {
  return (delivery === 'gift-eligible' || (delivery === 'self' && primeVerified)) ? 5000 : 500;
}
