export interface CardData {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  isPublic?: boolean;
  cardEditorState?: any;
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
    generated?: string[];
    thumbs?: string[];
  };
  illustrator?: string;
  description?: string;
  dexStats?: string;
  dexEntry?: string;
  ability?: any;
  moves?: any;
  createdAt?: string;
  // Additional fields that might come from different APIs
  cardName?: string;
  cardType?: string;
  cardSubtype?: string;
  cardSupertype?: string;
  cardRarity?: string;
  primaryImage?: string;
  primaryThumb?: string;
  // Marketplace listing fields
  priceUsd?: string;
  priceCredits?: number;
  status?: string;
  sellerUserId?: string;
  buyerUserId?: string;
  soldAt?: string | null;
}

export interface CardDisplayWrapperProps {
  card: CardData;
  showFrame?: boolean;
  disableParallax?: boolean;
  width?: number | { xs?: number; sm?: number; md?: number; lg?: number; xl?: number };
  height?: number;
  aspectRatio?: string;
  enableLazyLoading?: boolean;
  skeletonHeight?: number;
  className?: string;
  children?: React.ReactNode;
  onLoad?: () => void;
  fallbackContent?: React.ReactNode;
}

export interface LazyCardRendererProps {
  card: CardData;
  isLoaded: boolean;
  onLoad: () => void;
  children: React.ReactNode;
  skeletonHeight?: number;
  threshold?: number;
  rootMargin?: string;
}
