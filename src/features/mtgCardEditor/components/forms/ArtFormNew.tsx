'use client';

import React from 'react';
import { Palette, Upload, Link, Eye, Image as ImageIcon } from 'lucide-react';
import { useMTGCard } from '../../contexts/MTGCardContext';
import { MTGInput } from '../ui/mtg-input';
import { MTGButton } from '../ui/mtg-button';
import { MTGCard, MTGCardContent } from '../ui/mtg-card';
import { Label } from '../ui/label';
import { animations } from '../../styles';

export function ArtFormNew() {
  const { state, updateCard } = useMTGCard();
  const { card } = state;

  const [imageError, setImageError] = React.useState(false);
  const [imageLoading, setImageLoading] = React.useState(false);

  const handleImageUrlChange = (url: string) => {
    setImageError(false);
    setImageLoading(true);
    updateCard({ imageUrl: url });
  };

  const handleImageLoad = () => {
    setImageLoading(false);
    setImageError(false);
  };

  const handleImageError = () => {
    setImageLoading(false);
    setImageError(true);
  };

  return (
    <div className={`space-y-6 ${animations.fadeIn}`}>
      {/* Image URL Input */}
      <div className="space-y-3">
        <Label htmlFor="image-url" className="text-base font-medium flex items-center gap-2">
          <Link className="h-5 w-5 text-blue-600" />
          Artwork URL
        </Label>
        <MTGInput
          id="image-url"
          variant="art"
          value={card.imageUrl || ''}
          onChange={(e) => handleImageUrlChange(e.target.value)}
          placeholder="https://example.com/your-card-art.jpg"
          className={animations.interactive}
        />
        <p className="text-xs text-muted-foreground">
          Enter a direct URL to an image file (JPG, PNG, GIF)
        </p>
      </div>

      {/* Image Preview */}
      {card.imageUrl && (
        <MTGCard 
          variant="art" 
          className={`${animations.scaleIn} overflow-hidden`}
          size="default"
        >
          <MTGCardContent className="p-0">
            <div className="relative">
              <div className="flex items-center gap-2 p-3 bg-gray-50 border-b">
                <Eye className="h-4 w-4 text-gray-600" />
                <span className="text-sm font-medium text-gray-700">Artwork Preview</span>
                {imageLoading && (
                  <div className="ml-auto text-xs text-blue-600">Loading...</div>
                )}
                {imageError && (
                  <div className="ml-auto text-xs text-red-600">Failed to load</div>
                )}
              </div>
              
              <div className="aspect-[3/4] bg-gray-100 flex items-center justify-center relative overflow-hidden">
                {card.imageUrl && !imageError ? (
                  <img
                    src={card.imageUrl}
                    alt="Card artwork"
                    className="w-full h-full object-cover transition-opacity duration-300"
                    onLoad={handleImageLoad}
                    onError={handleImageError}
                    style={{ opacity: imageLoading ? 0.5 : 1 }}
                  />
                ) : (
                  <div className="text-center text-gray-500">
                    <ImageIcon className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                      {imageError ? 'Failed to load image' : 'No image URL provided'}
                    </p>
                  </div>
                )}
                
                {imageLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-white/50">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                )}
              </div>
            </div>
          </MTGCardContent>
        </MTGCard>
      )}

      {/* Upload Instructions */}
      <MTGCard variant="section" className="border-dashed">
        <MTGCardContent className="p-6 text-center">
          <Upload className="h-8 w-8 mx-auto mb-3 text-gray-400" />
          <h3 className="font-medium text-gray-800 mb-2">Upload Your Artwork</h3>
          <p className="text-sm text-gray-600 mb-4">
            For best results, use high-resolution artwork with a portrait orientation (3:4 ratio)
          </p>
          
          <div className="space-y-2 text-xs text-gray-500">
            <p>• Recommended dimensions: 600×800px or larger</p>
            <p>• Supported formats: JPG, PNG, GIF</p>
            <p>• Keep file size under 5MB for best performance</p>
          </div>
        </MTGCardContent>
      </MTGCard>

      {/* Sample Artwork URLs */}
      <div className="space-y-3">
        <Label className="text-sm font-medium">Sample Artwork:</Label>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              name: 'Dragon',
              url: 'https://images.unsplash.com/photo-1578662996442-48f60103fc96?w=400&h=600&fit=crop&crop=center',
              description: 'Fantasy dragon artwork'
            },
            {
              name: 'Forest',
              url: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=600&fit=crop&crop=center',
              description: 'Mystical forest scene'
            },
            {
              name: 'Castle',
              url: 'https://images.unsplash.com/photo-1520637836862-4d197d17c5a4?w=400&h=600&fit=crop&crop=center',
              description: 'Ancient castle'
            },
            {
              name: 'Abstract',
              url: 'https://images.unsplash.com/photo-1557804506-669a67965ba0?w=400&h=600&fit=crop&crop=center',
              description: 'Abstract magical energy'
            },
          ].map((sample) => (
            <MTGButton
              key={sample.name}
              variant="outline"
              size="sm"
              onClick={() => handleImageUrlChange(sample.url)}
              className={`text-left justify-start h-auto p-3 ${animations.interactive} ${
                card.imageUrl === sample.url ? 'bg-blue-50 border-blue-300' : ''
              }`}
            >
              <div>
                <div className="font-medium text-sm">{sample.name}</div>
                <div className="text-xs text-muted-foreground">{sample.description}</div>
              </div>
            </MTGButton>
          ))}
        </div>
      </div>

      {/* Art Direction */}
      {card.imageUrl && (
        <div className={`p-4 rounded-lg bg-gradient-to-r from-purple-50 to-pink-50 border border-purple-200 ${animations.scaleIn}`}>
          <h4 className="font-medium text-purple-900 mb-2 flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Artwork Guidelines
          </h4>
          <ul className="text-sm text-purple-800 space-y-1">
            <li>• Artwork should match the card's theme and mechanics</li>
            <li>• Consider the card's colors when choosing art style</li>
            <li>• Ensure important visual elements are centered</li>
            <li>• High contrast works better for card readability</li>
          </ul>
        </div>
      )}

      {/* Artist Credit */}
      {card.artist && card.imageUrl && (
        <div className={`p-3 rounded-lg bg-gray-50 border border-gray-200 ${animations.scaleIn}`}>
          <div className="flex items-center gap-2 text-sm text-gray-700">
            <Palette className="h-4 w-4" />
            <span className="font-medium">Artist:</span>
            <span>{card.artist}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Make sure you have permission to use this artwork
          </p>
        </div>
      )}
    </div>
  );
}