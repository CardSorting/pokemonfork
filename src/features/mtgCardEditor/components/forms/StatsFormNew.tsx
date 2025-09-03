'use client';

import React from 'react';
import { Zap, Shield, Heart, Swords } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTGInput } from '../ui/mtg-input';
import { MTGBadge } from '../ui/mtg-badge';
import { Label } from '../ui/label';
import { animations } from '../../styles';

export function StatsFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card, validation } = state;

  const isCreature = card.type.toLowerCase().includes('creature');
  const isPlaneswalker = card.type.toLowerCase().includes('planeswalker');
  const hasPowerToughness = isCreature;
  const hasLoyalty = isPlaneswalker;

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Stats Type Indicator */}
      <div className={`p-4 rounded-lg border-2 ${animations.scaleIn} ${
        hasPowerToughness 
          ? 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200'
          : hasLoyalty
          ? 'bg-gradient-to-r from-purple-50 to-indigo-50 border-purple-200'
          : 'bg-gradient-to-r from-gray-50 to-slate-50 border-gray-200'
      }`}>
        <div className="flex items-center gap-3">
          {hasPowerToughness && (
            <>
              <Swords className="h-5 w-5 text-green-600" />
              <span className="font-medium text-green-900">Creature Stats Required</span>
              <MTGBadge variant="creature" size="sm">
                Power/Toughness
              </MTGBadge>
            </>
          )}
          {hasLoyalty && (
            <>
              <Heart className="h-5 w-5 text-purple-600" />
              <span className="font-medium text-purple-900">Planeswalker Stats Required</span>
              <MTGBadge variant="planeswalker" size="sm">
                Loyalty
              </MTGBadge>
            </>
          )}
          {!hasPowerToughness && !hasLoyalty && (
            <>
              <Zap className="h-5 w-5 text-gray-600" />
              <span className="font-medium text-gray-700">No stats required for this card type</span>
              <MTGBadge variant="outline" size="sm">
                {card.type || 'Unknown Type'}
              </MTGBadge>
            </>
          )}
        </div>
      </div>

      {/* Power and Toughness for Creatures */}
      {hasPowerToughness && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <Swords className="h-5 w-5 text-green-600" />
            <Label className="text-base font-medium">
              Power & Toughness
            </Label>
            <span className="text-red-500">*</span>
          </div>

          <div className="grid grid-cols-2 gap-6">
            {/* Power */}
            <div className="space-y-2">
              <Label htmlFor="power" className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4 text-red-600" />
                Power
              </Label>
              <MTGInput
                id="power"
                variant={validation.errors.power ? 'error' : 'stats'}
                value={card.power || ''}
                onChange={(e) => updateCard({ power: e.target.value })}
                placeholder="e.g., 2, *, X"
                className={`text-center font-bold text-lg ${animations.interactive}`}
              />
              {validation.errors.power && (
                <p className="text-sm text-red-600">
                  {validation.errors.power}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Combat damage dealt
              </p>
            </div>

            {/* Toughness */}
            <div className="space-y-2">
              <Label htmlFor="toughness" className="text-sm font-medium flex items-center gap-2">
                <Shield className="h-4 w-4 text-blue-600" />
                Toughness
              </Label>
              <MTGInput
                id="toughness"
                variant={validation.errors.toughness ? 'error' : 'stats'}
                value={card.toughness || ''}
                onChange={(e) => updateCard({ toughness: e.target.value })}
                placeholder="e.g., 3, *, X"
                className={`text-center font-bold text-lg ${animations.interactive}`}
              />
              {validation.errors.toughness && (
                <p className="text-sm text-red-600">
                  {validation.errors.toughness}
                </p>
              )}
              <p className="text-xs text-muted-foreground">
                Damage needed to destroy
              </p>
            </div>
          </div>

          {/* Power/Toughness Preview */}
          {(card.power || card.toughness) && (
            <div className={`p-3 rounded-lg bg-green-50 border border-green-200 ${animations.scaleIn}`}>
              <div className="flex items-center justify-center gap-3">
                <MTGBadge variant="creature" size="xl" className="font-mono text-xl">
                  {card.power || '?'} / {card.toughness || '?'}
                </MTGBadge>
                <div className="text-sm text-green-700">
                  <div>Power: {card.power || 'Not set'}</div>
                  <div>Toughness: {card.toughness || 'Not set'}</div>
                </div>
              </div>
            </div>
          )}

          {/* Common P/T Presets */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Common Power/Toughness:</Label>
            <div className="flex flex-wrap gap-2">
              {[
                { power: '1', toughness: '1', label: '1/1' },
                { power: '2', toughness: '2', label: '2/2' },
                { power: '3', toughness: '3', label: '3/3' },
                { power: '2', toughness: '1', label: '2/1' },
                { power: '1', toughness: '2', label: '1/2' },
                { power: '4', toughness: '4', label: '4/4' },
                { power: '*', toughness: '*', label: '*/*' },
                { power: 'X', toughness: 'X', label: 'X/X' },
              ].map((preset) => (
                <MTGBadge
                  key={preset.label}
                  variant="outline"
                  className={`cursor-pointer ${animations.interactive} ${
                    card.power === preset.power && card.toughness === preset.toughness 
                      ? 'bg-green-100 border-green-300' 
                      : ''
                  }`}
                  onClick={() => updateCard({ 
                    power: preset.power, 
                    toughness: preset.toughness 
                  })}
                >
                  {preset.label}
                </MTGBadge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Loyalty for Planeswalkers */}
      {hasLoyalty && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-3">
            <Heart className="h-5 w-5 text-purple-600" />
            <Label className="text-base font-medium">
              Starting Loyalty
            </Label>
            <span className="text-red-500">*</span>
          </div>

          <div className="space-y-2">
            <MTGInput
              id="loyalty"
              variant={validation.errors.loyalty ? 'error' : 'planeswalker'}
              value={card.loyalty || ''}
              onChange={(e) => updateCard({ loyalty: e.target.value })}
              placeholder="e.g., 3, 4, X"
              className={`text-center font-bold text-2xl w-32 mx-auto ${animations.interactive}`}
              size="lg"
            />
            {validation.errors.loyalty && (
              <p className="text-sm text-red-600 text-center">
                {validation.errors.loyalty}
              </p>
            )}
            <p className="text-xs text-muted-foreground text-center">
              Loyalty counters when entering battlefield
            </p>
          </div>

          {/* Loyalty Preview */}
          {card.loyalty && (
            <div className={`p-3 rounded-lg bg-purple-50 border border-purple-200 ${animations.scaleIn}`}>
              <div className="text-center">
                <MTGBadge variant="planeswalker" size="xl" className="font-mono text-2xl">
                  ⚡ {card.loyalty}
                </MTGBadge>
                <p className="text-sm text-purple-700 mt-2">
                  Starting Loyalty: {card.loyalty}
                </p>
              </div>
            </div>
          )}

          {/* Common Loyalty Presets */}
          <div className="space-y-2">
            <Label className="text-sm font-medium">Common Starting Loyalty:</Label>
            <div className="flex flex-wrap gap-2 justify-center">
              {['1', '2', '3', '4', '5', '6', 'X'].map((loyalty) => (
                <MTGBadge
                  key={loyalty}
                  variant="outline"
                  className={`cursor-pointer ${animations.interactive} ${
                    card.loyalty === loyalty ? 'bg-purple-100 border-purple-300' : ''
                  }`}
                  onClick={() => updateCard({ loyalty })}
                >
                  {loyalty}
                </MTGBadge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* No Stats Message */}
      {!hasPowerToughness && !hasLoyalty && (
        <div className="text-center p-8 text-gray-500">
          <Zap className="h-12 w-12 mx-auto mb-3 opacity-50" />
          <p className="text-lg font-medium">No combat stats needed</p>
          <p className="text-sm">
            This card type doesn't require power/toughness or loyalty values.
          </p>
        </div>
      )}
    </div>
  );
}