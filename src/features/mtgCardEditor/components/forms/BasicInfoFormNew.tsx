'use client';

import React from 'react';
import { Crown, Star, Gem, Sparkles } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTG_RARITIES, MTG_LAYOUTS } from '../../types/constants';
import { MTGInput } from '../ui/mtg-input';
import { MTGBadge } from '../ui/mtg-badge';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { animations } from '../../styles';

export function BasicInfoFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card, validation } = state;

  const rarityIcons = {
    common: Star,
    uncommon: Star,
    rare: Gem,
    mythic: Crown,
  };

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Card Name - Featured Input */}
      <div className="space-y-2">
        <Label htmlFor="card-name" className="text-base font-semibold flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          Card Name
          <span className="text-red-500">*</span>
        </Label>
        <MTGInput
          id="card-name"
          variant={validation.errors.name ? 'error' : 'magical'}
          size="lg"
          value={card.name}
          onChange={(e) => updateCard({ name: e.target.value })}
          placeholder="Enter your card's name..."
          className={`font-medium ${card.name ? 'text-lg' : ''} ${animations.interactive}`}
        />
        {validation.errors.name && (
          <p className="text-sm text-red-600 flex items-center gap-1">
            {validation.errors.name}
          </p>
        )}
      </div>

      {/* Two Column Layout for Rarity and Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Rarity Selection */}
        <div className="space-y-2">
          <Label htmlFor="rarity" className="text-sm font-medium flex items-center gap-2">
            <Gem className="h-4 w-4 text-yellow-600" />
            Rarity
          </Label>
          <Select value={card.rarity} onValueChange={(value) => updateCard({ rarity: value as any })}>
            <SelectTrigger className={`${animations.interactive} hover:shadow-md transition-all`}>
              <SelectValue placeholder="Select rarity" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MTG_RARITIES).map(([key, rarity]) => {
                const IconComponent = rarityIcons[key as keyof typeof rarityIcons];
                return (
                  <SelectItem key={key} value={key} className="flex items-center">
                    <div className="flex items-center gap-2 w-full">
                      <IconComponent className="h-4 w-4" />
                      <span className="font-medium">{rarity.name}</span>
                      <MTGBadge 
                        variant={key as any} 
                        size="sm" 
                        className="ml-auto"
                      >
                        {key}
                      </MTGBadge>
                    </div>
                  </SelectItem>
                );
              })}
            </SelectContent>
          </Select>
        </div>

        {/* Layout Selection */}
        <div className="space-y-2">
          <Label htmlFor="layout" className="text-sm font-medium flex items-center gap-2">
            <Crown className="h-4 w-4 text-purple-600" />
            Layout
          </Label>
          <Select value={card.layout} onValueChange={(value) => updateCard({ layout: value as any })}>
            <SelectTrigger className={`${animations.interactive} hover:shadow-md transition-all`}>
              <SelectValue placeholder="Select layout" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(MTG_LAYOUTS).map(([key, layout]) => (
                <SelectItem key={key} value={key}>
                  <div className="space-y-1">
                    <div className="font-medium">{layout.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {layout.description}
                    </div>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {MTG_LAYOUTS[card.layout]?.description && (
            <p className="text-xs text-muted-foreground mt-1">
              {MTG_LAYOUTS[card.layout].description}
            </p>
          )}
        </div>
      </div>

      {/* Set Code and Artist Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Set Code */}
        <div className="space-y-2">
          <Label htmlFor="set-code" className="text-sm font-medium">
            Set Code
          </Label>
          <MTGInput
            id="set-code"
            variant="default"
            value={card.set}
            onChange={(e) => updateCard({ set: e.target.value.toUpperCase() })}
            placeholder="e.g., NEO, MID, VOW"
            maxLength={5}
            className={`uppercase ${animations.interactive}`}
          />
          <p className="text-xs text-muted-foreground">
            Three to five letter set abbreviation
          </p>
        </div>

        {/* Artist */}
        <div className="space-y-2">
          <Label htmlFor="artist" className="text-sm font-medium">
            Artist
          </Label>
          <MTGInput
            id="artist"
            variant="default"
            value={card.artist || ''}
            onChange={(e) => updateCard({ artist: e.target.value })}
            placeholder="Artist name"
            className={animations.interactive}
          />
        </div>
      </div>

      {/* Flavor Text */}
      <div className="space-y-2">
        <Label htmlFor="flavor-text" className="text-sm font-medium">
          Flavor Text
        </Label>
        <MTGInput
          id="flavor-text"
          variant="magical"
          value={card.flavorText || ''}
          onChange={(e) => updateCard({ flavorText: e.target.value })}
          placeholder="Flavor text appears in italics below the rules text..."
          className={animations.interactive}
        />
        <p className="text-xs text-muted-foreground italic">
          This text will appear in italics on the card
        </p>
      </div>

      {/* Current Card Status */}
      {(card.name || card.artist || card.flavorText) && (
        <div className={`mt-6 p-4 rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 ${animations.scaleIn}`}>
          <h4 className="font-medium text-blue-900 mb-2">Card Preview</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            {card.name && (
              <div>
                <span className="font-medium text-gray-700">Name:</span>
                <span className="ml-2 text-blue-800 font-semibold">{card.name}</span>
              </div>
            )}
            <div>
              <span className="font-medium text-gray-700">Rarity:</span>
              <MTGBadge variant={card.rarity} size="sm" className="ml-2">
                {MTG_RARITIES[card.rarity]?.name || card.rarity}
              </MTGBadge>
            </div>
            {card.set && (
              <div>
                <span className="font-medium text-gray-700">Set:</span>
                <span className="ml-2 text-gray-800 font-mono">{card.set}</span>
              </div>
            )}
            {card.artist && (
              <div>
                <span className="font-medium text-gray-700">Artist:</span>
                <span className="ml-2 text-gray-800">{card.artist}</span>
              </div>
            )}
          </div>
          {card.flavorText && (
            <div className="mt-3 pt-3 border-t border-blue-200">
              <span className="font-medium text-gray-700">Flavor Text:</span>
              <p className="mt-1 text-gray-600 italic">"{card.flavorText}"</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}