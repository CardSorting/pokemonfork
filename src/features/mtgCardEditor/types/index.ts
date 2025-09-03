export interface MTGCard {
  width: number;
  height: number;
  marginX: number;
  marginY: number;
  frames: MTGFrame[];
  artSource: string;
  artX: number;
  artY: number;
  artZoom: number;
  artRotate: number;
  setSymbolSource: string;
  setSymbolX: number;
  setSymbolY: number;
  setSymbolZoom: number;
  watermarkSource: string;
  watermarkX: number;
  watermarkY: number;
  watermarkZoom: number;
  watermarkOpacity: number;
  version: string;
  cardName: string;
  manaCost: string;
  typeLine: string;
  rulesText: string;
  flavorText: string;
  power: string;
  toughness: string;
  collectorNumber: string;
  rarity: string;
  manaSymbols: string[];
}

export interface MTGFrame {
  id: string;
  src: string;
  name: string;
  masks: MTGMask[];
  x: number;
  y: number;
  width: number;
  height: number;
  opacity: number;
  erase: boolean;
  alpha: boolean;
  colorOverlay?: string;
  hsl: {
    hue: number;
    saturation: number;
    lightness: number;
  };
}

export interface MTGMask {
  src: string;
  name: string;
}

export interface MTGFrameGroup {
  id: string;
  name: string;
  packs: MTGFramePack[];
}

export interface MTGFramePack {
  id: string;
  name: string;
  frames: MTGFrameOption[];
}

export interface MTGFrameOption {
  id: string;
  name: string;
  src: string;
  masks: MTGMask[];
}

export interface MTGCanvasSettings {
  showGuidelines: boolean;
  highlightTransparencies: boolean;
  roundedCorners: boolean;
  autoLoadFrameVersion: boolean;
}