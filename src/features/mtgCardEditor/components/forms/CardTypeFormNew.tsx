'use client';

import React from 'react';
import { Crown, Shield, Sword, Sparkles } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTG_SUPERTYPES, MTG_CARD_TYPES } from '../../types/constants';
import { MTGInput } from '../ui/mtg-input';
import { MTGBadge } from '../ui/mtg-badge';
import { Label } from '../ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Checkbox } from '../ui/checkbox';
import { animations } from '../../styles';

export function CardTypeFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card, validation } = state;

  const [selectedSupertypes, setSelectedSupertypes] = React.useState<string[]>([]);
  const [primaryType, setPrimaryType] = React.useState('');
  const [subtypes, setSubtypes] = React.useState('');

  // Parse current card type
  React.useEffect(() => {
    const typeParts = card.type.split(' — ');
    const mainPart = typeParts[0]?.trim() || '';
    const subtypePart = typeParts[1]?.trim() || '';
    
    // Extract supertypes and primary type
    const words = mainPart.split(' ');
    const newSupertypes: string[] = [];
    let newPrimaryType = '';
    
    words.forEach(word => {
      if (MTG_SUPERTYPES.includes(word)) {
        newSupertypes.push(word);
      } else {
        newPrimaryType = newPrimaryType ? `${newPrimaryType} ${word}` : word;
      }
    });
    
    setSelectedSupertypes(newSupertypes);
    setPrimaryType(newPrimaryType);
    setSubtypes(subtypePart);
  }, [card.type]);

  // Update card type when components change
  React.useEffect(() => {
    const parts = [];
    
    if (selectedSupertypes.length > 0) {
      parts.push(...selectedSupertypes);
    }
    
    if (primaryType) {
      parts.push(primaryType);
    }
    
    let newType = parts.join(' ');
    
    if (subtypes) {
      newType += ` — ${subtypes}`;
    }
    
    if (newType !== card.type) {
      updateCard({ type: newType });
    }
  }, [selectedSupertypes, primaryType, subtypes, card.type, updateCard]);

  const toggleSupertype = (supertype: string) => {
    setSelectedSupertypes(prev => 
      prev.includes(supertype) 
        ? prev.filter(s => s !== supertype)
        : [...prev, supertype]
    );
  };

  const typeIcons = {
    creature: Shield,
    instant: Sparkles,
    sorcery: Sparkles,
    artifact: Crown,
    enchantment: Sparkles,
    planeswalker: Crown,
    land: Sword,
  };

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Current Type Display */}
      {card.type && (
        <div className={`p-4 rounded-lg bg-gradient-to-r from-green-50 to-emerald-50 border border-green-200 ${animations.scaleIn}`}>
          <div className="flex items-center gap-3">
            <Crown className="h-5 w-5 text-green-600" />
            <span className="font-medium text-green-900">Current Type:</span>
            <MTGBadge variant="type" size="lg" className="font-semibold">
              {card.type || 'No type specified'}
            </MTGBadge>
          </div>
        </div>
      )}

      {/* Supertypes */}
      <div className="space-y-3">
        <Label className="text-base font-medium flex items-center gap-2">
          <Crown className="h-4 w-4 text-yellow-600" />
          Supertypes
        </Label>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {MTG_SUPERTYPES.map((supertype) => (
            <div key={supertype} className="flex items-center space-x-2">
              <Checkbox
                id={`supertype-${supertype}`}
                checked={selectedSupertypes.includes(supertype)}
                onCheckedChange={() => toggleSupertype(supertype)}
                className={animations.interactive}
              />
              <Label
                htmlFor={`supertype-${supertype}`}
                className="text-sm font-medium cursor-pointer flex items-center gap-1"
              >
                {supertype}
                {supertype === 'Legendary' && selectedSupertypes.includes('Legendary') && (
                  <MTGBadge variant="legendary" size="sm">
                    ⭐
                  </MTGBadge>
                )}
              </Label>
            </div>
          ))}
        </div>
        {selectedSupertypes.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {selectedSupertypes.map(supertype => (
              <MTGBadge 
                key={supertype} 
                variant={supertype === 'Legendary' ? 'legendary' : 'secondary'}
                className={supertype === 'Legendary' ? animations.legendary : ''}
              >
                {supertype}
              </MTGBadge>
            ))}
          </div>
        )}
      </div>

      {/* Primary Type */}
      <div className="space-y-3">
        <Label className="text-base font-medium flex items-center gap-2">
          <Shield className="h-4 w-4 text-blue-600" />
          Card Type
          <span className="text-red-500">*</span>
        </Label>
        <Select value={primaryType} onValueChange={setPrimaryType}>
          <SelectTrigger className={`${animations.interactive} hover:shadow-md transition-all`}>
            <SelectValue placeholder="Select primary card type" />
          </SelectTrigger>
          <SelectContent>
            {MTG_CARD_TYPES.map((cardType) => {
              const IconComponent = typeIcons[cardType.toLowerCase() as keyof typeof typeIcons] || Shield;
              return (
                <SelectItem key={cardType} value={cardType}>
                  <div className="flex items-center gap-2">
                    <IconComponent className="h-4 w-4" />
                    <span className="font-medium">{cardType}</span>
                  </div>
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {validation.errors.type && (
          <p className="text-sm text-red-600">
            {validation.errors.type}
          </p>
        )}
      </div>

      {/* Subtypes */}
      <div className="space-y-3">
        <Label htmlFor="subtypes" className="text-base font-medium flex items-center gap-2">
          <Sword className="h-4 w-4 text-green-600" />
          Subtypes
        </Label>
        <MTGInput
          id="subtypes"
          variant="type"
          value={subtypes}
          onChange={(e) => setSubtypes(e.target.value)}
          placeholder="e.g., Human Warrior, Beast, Equipment"
          className={animations.interactive}
        />
        <p className="text-xs text-muted-foreground">
          Enter creature types, spell types, or other subtypes separated by spaces
        </p>
        
        {/* Common Subtypes for Quick Selection */}
        {primaryType === 'Creature' && (
          <div className="space-y-2">
            <Label className="text-sm font-medium">Common Creature Types:</Label>
            <div className="flex flex-wrap gap-2">
              {[
                'Human', 'Warrior', 'Wizard', 'Beast', 'Dragon', 'Angel', 
                'Demon', 'Elf', 'Goblin', 'Knight', 'Spirit', 'Zombie'
              ].map(subtype => (
                <MTGBadge
                  key={subtype}
                  variant="outline"
                  className={`cursor-pointer ${animations.interactive} ${
                    subtypes.includes(subtype) ? 'bg-green-100 border-green-300' : ''
                  }`}
                  onClick={() => {
                    if (subtypes.includes(subtype)) {
                      setSubtypes(subtypes.replace(subtype, '').replace(/\s+/g, ' ').trim());
                    } else {
                      setSubtypes(subtypes ? `${subtypes} ${subtype}` : subtype);
                    }
                  }}
                >
                  {subtype}
                </MTGBadge>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Type Preview */}
      {(selectedSupertypes.length > 0 || primaryType || subtypes) && (
        <div className={`p-4 rounded-lg bg-gradient-to-r from-blue-50 to-green-50 border border-blue-200 ${animations.scaleIn}`}>
          <h4 className="font-medium text-blue-900 mb-2">Type Line Preview</h4>
          <div className="flex flex-wrap items-center gap-2">
            {selectedSupertypes.map(supertype => (
              <MTGBadge 
                key={supertype} 
                variant={supertype === 'Legendary' ? 'legendary' : 'secondary'}
                className={supertype === 'Legendary' ? animations.legendary : ''}
              >
                {supertype}
              </MTGBadge>
            ))}
            {primaryType && (
              <MTGBadge variant="type" className="font-semibold">
                {primaryType}
              </MTGBadge>
            )}
            {subtypes && (
              <>
                <span className="text-gray-500">—</span>
                {subtypes.split(' ').filter(s => s).map(subtype => (
                  <MTGBadge key={subtype} variant="outline">
                    {subtype}
                  </MTGBadge>
                ))}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}