'use client';

import React from 'react';
import { BookOpen, Type, Quote } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTGInput, MTGTextarea } from '../ui/mtg-input';
import { Label } from '../ui/label';
import { animations } from '../../styles';

export function TextFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card } = state;

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Rules Text */}
      <div className="space-y-3">
        <Label htmlFor="rules-text" className="text-base font-medium flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-blue-600" />
          Rules Text
        </Label>
        <MTGTextarea
          id="rules-text"
          variant="text"
          size="lg"
          value={card.text || ''}
          onChange={(e) => updateCard({ text: e.target.value })}
          placeholder="Enter the card's rules text. Use line breaks to separate abilities..."
          className={animations.interactive}
          rows={6}
        />
        <p className="text-xs text-muted-foreground">
          This is the main text that appears on the card explaining its effects and abilities.
        </p>
      </div>

      {/* Flavor Text */}
      <div className="space-y-3">
        <Label htmlFor="flavor-text" className="text-base font-medium flex items-center gap-2">
          <Quote className="h-5 w-5 text-yellow-600" />
          Flavor Text
        </Label>
        <MTGTextarea
          id="flavor-text"
          variant="magical"
          size="default"
          value={card.flavorText || ''}
          onChange={(e) => updateCard({ flavorText: e.target.value })}
          placeholder="Enter flavor text (appears in italics)..."
          className={animations.interactive}
          rows={3}
        />
        <p className="text-xs text-muted-foreground italic">
          Flavor text appears in italics and provides thematic context for the card.
        </p>
      </div>

      {/* Text Preview */}
      {(card.text || card.flavorText) && (
        <div className={`p-4 rounded-lg bg-gradient-to-r from-yellow-50 to-orange-50 border border-yellow-200 ${animations.scaleIn}`}>
          <h4 className="font-medium text-yellow-900 mb-3 flex items-center gap-2">
            <Type className="h-4 w-4" />
            Text Preview
          </h4>
          
          {card.text && (
            <div className="mb-3">
              <div className="text-sm font-medium text-gray-700 mb-1">Rules Text:</div>
              <div className="p-3 bg-white rounded border text-sm leading-relaxed whitespace-pre-wrap">
                {card.text}
              </div>
            </div>
          )}
          
          {card.flavorText && (
            <div>
              <div className="text-sm font-medium text-gray-700 mb-1">Flavor Text:</div>
              <div className="p-3 bg-white rounded border text-sm italic text-gray-600 leading-relaxed">
                <em>"{card.flavorText}"</em>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Common Text Templates */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Common Ability Templates:</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              name: 'Flying',
              text: 'Flying',
              description: 'Can only be blocked by creatures with flying or reach'
            },
            {
              name: 'Haste',
              text: 'Haste',
              description: 'Can attack immediately'
            },
            {
              name: 'Vigilance',
              text: 'Vigilance',
              description: "Doesn't tap when attacking"
            },
            {
              name: 'Trample',
              text: 'Trample',
              description: 'Excess damage goes to defending player'
            },
            {
              name: 'ETB Draw',
              text: 'When ~ enters the battlefield, draw a card.',
              description: 'Draw on entry'
            },
            {
              name: 'Tap Ability',
              text: '{T}: Add {C}.',
              description: 'Tap for colorless mana'
            },
          ].map((template) => (
            <div
              key={template.name}
              className={`p-3 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 cursor-pointer transition-all ${animations.interactive}`}
              onClick={() => {
                const currentText = card.text || '';
                const newText = currentText 
                  ? `${currentText}\n${template.text}`
                  : template.text;
                updateCard({ text: newText });
              }}
            >
              <div className="font-medium text-sm text-gray-800">{template.name}</div>
              <div className="text-xs text-gray-600 font-mono mt-1">{template.text}</div>
              <div className="text-xs text-gray-500 mt-1">{template.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Text Formatting Help */}
      <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
        <h4 className="font-medium text-blue-900 mb-2">Formatting Tips:</h4>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Use ~ to represent this card's name</li>
          <li>• Use {`{T}`} for tap symbol, {`{1}`} for mana costs</li>
          <li>• Separate different abilities on new lines</li>
          <li>• Keywords like "Flying" don't need explanation</li>
          <li>• Flavor text should be evocative and thematic</li>
        </ul>
      </div>
    </div>
  );
}