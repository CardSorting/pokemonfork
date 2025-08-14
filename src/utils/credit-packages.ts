// Credit purchase packages
export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  priceUsd: number;
  popular?: boolean;
  bonus?: number; // extra credits for bulk purchases
}

export const CREDIT_PACKAGES: CreditPackage[] = [
  {
    id: 'starter',
    name: 'Starter Pack',
    credits: 100,
    priceUsd: 0.99,
    bonus: 0,
  },
  {
    id: 'value',
    name: 'Value Pack',
    credits: 250,
    priceUsd: 2.25,
    bonus: 25, // 275 total credits
    popular: true,
  },
  {
    id: 'premium',
    name: 'Premium Pack',
    credits: 500,
    priceUsd: 4.25,
    bonus: 75, // 575 total credits
  },
  {
    id: 'mega',
    name: 'Mega Pack',
    credits: 1000,
    priceUsd: 7.99,
    bonus: 200, // 1200 total credits
  },
];

export function getCreditPackageById(id: string): CreditPackage | undefined {
  return CREDIT_PACKAGES.find(pkg => pkg.id === id);
}

export function getTotalCredits(pkg: CreditPackage): number {
  return pkg.credits + (pkg.bonus || 0);
}
