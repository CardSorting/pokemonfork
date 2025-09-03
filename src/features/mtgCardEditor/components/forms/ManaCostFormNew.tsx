'use client';

import React from 'react';
import { Wand2, Plus, Minus } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTGInput } from '../ui/mtg-input';
import { MTGButton } from '../ui/mtg-button';
import { MTGBadge } from '../ui/mtg-badge';
import { Label } from '../ui/label';
import { animations, parseManaSymbols } from '../../styles';

export function ManaCostFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card, validation } = state;

  const [genericCost, setGenericCost] = React.useState(0);
  const [coloredMana, setColoredMana] = React.useState({
    W: 0, // White
    U: 0, // Blue
    B: 0, // Black
    R: 0, // Red
    G: 0, // Green
  });

  // Parse current mana cost when component mounts or card changes
  React.useEffect(() => {
    if (card.manaCost) {
      const symbols = parseManaSymbols(card.manaCost);
      let newGeneric = 0;
      const newColored = { W: 0, U: 0, B: 0, R: 0, G: 0 };

      symbols.forEach(symbol => {
        if (symbol.type === 'generic') {
          newGeneric = parseInt(symbol.value) || 0;
        } else if (symbol.type === 'colored' && symbol.value in newColored) {
          newColored[symbol.value as keyof typeof newColored]++;
        }
      });

      setGenericCost(newGeneric);
      setColoredMana(newColored);
    }
  }, [card.manaCost]);

  // Generate mana cost string from current state
  const generateManaCost = React.useCallback(() => {
    const parts = [];

    if (genericCost > 0) {
      parts.push(`{${genericCost}}`);
    }

    Object.entries(coloredMana).forEach(([color, count]) => {
      for (let i = 0; i < count; i++) {
        parts.push(`{${color}}`);
      }
    });

    return parts.join('');
  }, [genericCost, coloredMana]);

  // Update card when mana costs change
  React.useEffect(() => {
    const newManaCost = generateManaCost();
    if (newManaCost !== card.manaCost) {
      updateCard({ manaCost: newManaCost });
    }
  }, [genericCost, coloredMana, generateManaCost, card.manaCost, updateCard]);

  const updateGenericCost = (delta: number) => {
    setGenericCost(Math.max(0, genericCost + delta));
  };

  const updateColoredMana = (color: keyof typeof coloredMana, delta: number) => {
    setColoredMana(prev => ({
      ...prev,
      [color]: Math.max(0, prev[color] + delta)
    }));
  };

  const colorInfo = {
    W: { name: 'White', symbol: '☀️', bg: 'bg-yellow-100', text: 'text-yellow-800' },
    U: { name: 'Blue', symbol: '💧', bg: 'bg-blue-100', text: 'text-blue-800' },
    B: { name: 'Black', symbol: '💀', bg: 'bg-gray-800', text: 'text-white' },
    R: { name: 'Red', symbol: '🔥', bg: 'bg-red-100', text: 'text-red-800' },
    G: { name: 'Green', symbol: '🌿', bg: 'bg-green-100', text: 'text-green-800' },
  };

  const totalCMC = genericCost + Object.values(coloredMana).reduce((a, b) => a + b, 0);

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Current Mana Cost Display */}
      {card.manaCost && (
        <div className={`p-4 rounded-lg bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 ${animations.scaleIn}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Wand2 className="h-5 w-5 text-purple-600" />
              <span className="font-medium text-purple-900">Current Mana Cost:</span>
              <div className="flex items-center gap-1">
                {parseManaSymbols(card.manaCost).map((symbol, index) => (
                  <MTGBadge 
                    key={index} 
                    variant={
                      symbol.type === 'colored' 
                        ? symbol.color as any
                        : symbol.type === 'generic' 
                        ? 'secondary' 
                        : 'outline'
                    }
                    className="font-mono"
                  >
                    {symbol.display}
                  </MTGBadge>
                ))}
                {!card.manaCost && (
                  <MTGBadge variant="outline">No Cost</MTGBadge>
                )}
              </div>
            </div>
            <MTGBadge variant="mana" size="lg">
              CMC: {totalCMC}
            </MTGBadge>
          </div>
        </div>
      )}

      {/* Generic Mana Cost */}
      <div className="space-y-3">
        <Label className="text-base font-medium flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gray-200 flex items-center justify-center text-sm font-bold">
            {genericCost}
          </div>
          Generic Mana Cost
        </Label>
        <div className="flex items-center gap-3">
          <MTGButton
            variant="outline"
            size="icon"
            onClick={() => updateGenericCost(-1)}
            disabled={genericCost === 0}
            className={animations.interactive}
          >
            <Minus className="h-4 w-4" />
          </MTGButton>
          
          <MTGInput
            type="number"
            min="0"
            max="20"
            value={genericCost}
            onChange={(e) => setGenericCost(Math.max(0, parseInt(e.target.value) || 0))}
            className="w-20 text-center font-bold text-lg"
            variant="mana"
          />
          
          <MTGButton
            variant="outline"
            size="icon"
            onClick={() => updateGenericCost(1)}
            className={animations.interactive}
          >
            <Plus className="h-4 w-4" />
          </MTGButton>
          
          <div className="ml-4 text-sm text-muted-foreground">
            Generic mana can be paid with any color
          </div>
        </div>
      </div>

      {/* Colored Mana Costs */}
      <div className="space-y-3">
        <Label className="text-base font-medium">Colored Mana Requirements</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {Object.entries(colorInfo).map(([color, info]) => {
            const count = coloredMana[color as keyof typeof coloredMana];
            return (
              <div 
                key={color} 
                className={`p-4 rounded-lg border-2 transition-all ${animations.interactive} ${
                  count > 0 
                    ? `${info.bg} border-current ${info.text} shadow-md` 
                    : 'bg-gray-50 border-gray-200 text-gray-600'
                }`}
              >
                <div className="text-center space-y-2">
                  <div className="text-2xl">{info.symbol}</div>
                  <div className="font-medium text-sm">{info.name}</div>
                  
                  <div className="flex items-center justify-center gap-2">
                    <MTGButton
                      variant="ghost"
                      size="sm"
                      onClick={() => updateColoredMana(color as keyof typeof coloredMana, -1)}
                      disabled={count === 0}
                      className="h-6 w-6 p-0"
                    >
                      <Minus className="h-3 w-3" />
                    </MTGButton>
                    
                    <span className="w-8 text-center font-bold text-lg">
                      {count}
                    </span>
                    
                    <MTGButton
                      variant="ghost"
                      size="sm"
                      onClick={() => updateColoredMana(color as keyof typeof coloredMana, 1)}
                      className="h-6 w-6 p-0"
                    >
                      <Plus className="h-3 w-3" />
                    </MTGButton>
                  </div>
                  
                  {count > 0 && (
                    <MTGBadge variant={color.toLowerCase() as any} size="sm">
                      {Array(count).fill(color).join('')}
                    </MTGBadge>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Manual Mana Cost Entry */}
      <div className="space-y-2">
        <Label htmlFor="manual-mana-cost" className="text-sm font-medium">
          Manual Mana Cost Entry
        </Label>
        <MTGInput
          id="manual-mana-cost"
          variant={validation.warnings.manaCost ? 'warning' : 'mana'}
          value={card.manaCost || ''}
          onChange={(e) => updateCard({ manaCost: e.target.value })}
          placeholder="e.g., {2}{W}{U} or leave empty for no cost"
          className={`font-mono ${animations.interactive}`}
        />
        {validation.warnings.manaCost && (
          <p className="text-sm text-orange-600 flex items-center gap-1">
            {validation.warnings.manaCost}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Use {`{2}`} for generic, {`{W}`} for white, {`{U}`} for blue, etc. Or use the controls above.
        </p>
      </div>

      {/* Quick Presets */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Common Mana Costs</Label>
        <div className="flex flex-wrap gap-2">
          {[
            { cost: '', label: 'Free' },
            { cost: '{1}', label: '1' },
            { cost: '{2}', label: '2' },
            { cost: '{3}', label: '3' },
            { cost: '{1}{W}', label: '1W' },
            { cost: '{1}{U}', label: '1U' },
            { cost: '{2}{W}{U}', label: '2WU' },
            { cost: '{X}', label: 'X' },
          ].map((preset) => (
            <MTGButton
              key={preset.cost}
              variant="outline"
              size="sm"
              onClick={() => updateCard({ manaCost: preset.cost })}
              className={`${animations.interactive} ${
                card.manaCost === preset.cost ? 'bg-blue-100 border-blue-300' : ''
              }`}
            >
              {preset.label}
            </MTGButton>
          ))}
        </div>
      </div>
    </div>
  );
}