'use client';

import React from 'react';
import { 
  Sparkles, 
  Wand2, 
  Crown, 
  Zap, 
  BookOpen, 
  Palette,
  AlertCircle,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTGFormSection } from '../ui/mtg-form-section';
import { MTGCard, MTGCardContent } from '../ui/mtg-card';
import { MTGBadge } from '../ui/mtg-badge';
import { BasicInfoFormNew } from './BasicInfoFormNew';
import { ManaCostFormNew } from './ManaCostFormNew';
import { CardTypeFormNew } from './CardTypeFormNew';
import { StatsFormNew } from './StatsFormNew';
import { TextFormNew } from './TextFormNew';
import { ArtFormNew } from './ArtFormNew';
import { animations, getCardVariant } from '../../styles';

export function MTGCardFormNew() {
  const { state } = useMTGCard();
  const { validation, card } = state;
  
  const cardVariant = getCardVariant({
    colors: card.colors,
    type: card.type,
    supertypes: card.type.includes('Legendary') ? ['Legendary'] : undefined,
  });

  const hasErrors = Object.keys(validation.errors).length > 0;
  const hasWarnings = Object.keys(validation.warnings).length > 0;

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Validation Status */}
      {(hasErrors || hasWarnings) && (
        <MTGCard 
          variant={hasErrors ? 'default' : 'default'}
          className={`border-2 ${
            hasErrors 
              ? 'border-red-200 bg-red-50/50' 
              : 'border-orange-200 bg-orange-50/50'
          } ${animations.scaleIn}`}
          size="compact"
        >
          <MTGCardContent className="p-4">
            {hasErrors && (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <h3 className="font-semibold text-red-800">Validation Errors</h3>
                </div>
                <div className="space-y-1">
                  {Object.entries(validation.errors).map(([field, error]) => (
                    <div key={field} className="flex items-start gap-2 text-sm">
                      <span className="font-medium text-red-700 capitalize min-w-0">
                        {field}:
                      </span>
                      <span className="text-red-600">{error}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {hasWarnings && (
              <div className={`space-y-2 ${hasErrors ? 'mt-4 pt-4 border-t border-orange-200' : ''}`}>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                  <h3 className="font-semibold text-orange-800">Warnings</h3>
                </div>
                <div className="space-y-1">
                  {Object.entries(validation.warnings).map(([field, warning]) => (
                    <div key={field} className="flex items-start gap-2 text-sm">
                      <span className="font-medium text-orange-700 capitalize min-w-0">
                        {field}:
                      </span>
                      <span className="text-orange-600">{warning}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </MTGCardContent>
        </MTGCard>
      )}

      {/* Validation Success */}
      {validation.isValid && (
        <MTGCard 
          variant="default"
          className={`border-2 border-green-200 bg-green-50/50 ${animations.scaleIn}`}
          size="compact"
        >
          <MTGCardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" />
              <h3 className="font-semibold text-green-800">Card is Valid</h3>
              <MTGBadge variant="green" className="ml-auto">
                Ready to Preview
              </MTGBadge>
            </div>
          </MTGCardContent>
        </MTGCard>
      )}

      {/* Card Type Preview */}
      {card.name && (
        <MTGCard 
          variant={cardVariant as any}
          className={`${animations.float} hover:scale-105 transition-transform duration-300`}
          size="compact"
        >
          <MTGCardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="text-lg font-bold">
                  {card.name}
                </div>
                {card.type.includes('Legendary') && (
                  <MTGBadge variant="legendary" className={animations.legendary}>
                    <Crown className="w-3 h-3 mr-1" />
                    Legendary
                  </MTGBadge>
                )}
              </div>
              <div className="flex gap-2">
                {card.colors?.map(color => (
                  <MTGBadge 
                    key={color} 
                    variant={color.toLowerCase() as any}
                    size="sm"
                  >
                    {color}
                  </MTGBadge>
                ))}
                <MTGBadge variant={validation.isValid ? 'success' : 'outline'}>
                  {card.rarity}
                </MTGBadge>
              </div>
            </div>
          </MTGCardContent>
        </MTGCard>
      )}

      {/* Form Sections */}
      <div className="space-y-4">
        {/* Basic Information */}
        <MTGFormSection
          variant="basic"
          title="Basic Information"
          description="Card name, rarity, set, and core details"
          icon={<Sparkles className="h-5 w-5" />}
          defaultExpanded={true}
        >
          <BasicInfoFormNew />
        </MTGFormSection>

        {/* Mana Cost */}
        <MTGFormSection
          variant="mana"
          title="Mana Cost"
          description="Converted mana cost and color requirements"
          icon={<Wand2 className="h-5 w-5" />}
          defaultExpanded={false}
        >
          <ManaCostFormNew />
        </MTGFormSection>

        {/* Card Type */}
        <MTGFormSection
          variant="type"
          title="Card Type"
          description="Supertypes, types, and subtypes"
          icon={<Crown className="h-5 w-5" />}
          defaultExpanded={true}
        >
          <CardTypeFormNew />
        </MTGFormSection>

        {/* Stats */}
        <MTGFormSection
          variant="stats"
          title="Stats"
          description="Power, toughness, and loyalty values"
          icon={<Zap className="h-5 w-5" />}
          defaultExpanded={false}
        >
          <StatsFormNew />
        </MTGFormSection>

        {/* Card Text */}
        <MTGFormSection
          variant="text"
          title="Card Text"
          description="Rules text and flavor text"
          icon={<BookOpen className="h-5 w-5" />}
          defaultExpanded={false}
        >
          <TextFormNew />
        </MTGFormSection>

        {/* Artwork */}
        <MTGFormSection
          variant="art"
          title="Artwork"
          description="Card art and visual elements"
          icon={<Palette className="h-5 w-5" />}
          defaultExpanded={false}
        >
          <ArtFormNew />
        </MTGFormSection>
      </div>
    </div>
  );
}