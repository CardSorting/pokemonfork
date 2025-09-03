'use client';

import React from 'react';
import { Sparkles, Download, Share, RotateCcw, Save } from 'lucide-react';
import { MTGCardProvider } from '../../contexts/MTGCardContext';
import { MTGCardFormNew } from '../forms/MTGCardFormNew';
import { MTGCardPreview } from '../preview/MTGCardPreview';
import { MTGButton } from '../ui/mtg-button';
import { MTGCard, MTGCardContent, MTGCardHeader, MTGCardTitle } from '../ui/mtg-card';
import { MTGBadge } from '../ui/mtg-badge';
import { animations } from '../../styles';

function MTGCardEditorContent() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-50">
      {/* Header */}
      <header className={`bg-white/80 backdrop-blur-sm border-b border-gray-200/50 sticky top-0 z-50 ${animations.fadeIn}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-blue-600 rounded-lg">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">MTG Card Creator</h1>
                <p className="text-sm text-gray-500">Design custom Magic: The Gathering cards</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <MTGBadge variant="mana" className={animations.magical}>
                ✨ New Design System
              </MTGBadge>
              <MTGButton variant="ghost" size="sm">
                <Share className="h-4 w-4 mr-2" />
                Share
              </MTGButton>
              <MTGButton variant="mana" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </MTGButton>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 xl:grid-cols-5 gap-8 min-h-[calc(100vh-12rem)]">
          {/* Editor Panel */}
          <div className="xl:col-span-2 space-y-6">
            <MTGCard 
              variant="section" 
              className={`${animations.fadeIn} sticky top-24 max-h-[calc(100vh-8rem)] overflow-hidden`}
              elevation="medium"
            >
              <MTGCardHeader className="pb-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <MTGCardTitle className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-blue-600" />
                    Card Editor
                  </MTGCardTitle>
                  <MTGButton variant="ghost" size="sm" className="text-gray-500">
                    <RotateCcw className="h-4 w-4" />
                  </MTGButton>
                </div>
              </MTGCardHeader>
              
              <MTGCardContent className="p-0 flex-1 overflow-y-auto">
                <div className="p-6">
                  <MTGCardFormNew />
                </div>
              </MTGCardContent>
            </MTGCard>
          </div>

          {/* Preview Panel */}
          <div className="xl:col-span-3">
            <div className={`sticky top-24 ${animations.fadeIn} ${animations.float}`}>
              <MTGCard 
                variant="section" 
                className="min-h-[calc(100vh-8rem)] flex flex-col"
                elevation="high"
              >
                <MTGCardHeader className="pb-4 border-b border-border/50">
                  <div className="flex items-center justify-between">
                    <MTGCardTitle className="flex items-center gap-2">
                      <div className="w-5 h-5 bg-gradient-to-br from-purple-500 to-blue-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs">⚡</span>
                      </div>
                      Live Preview
                    </MTGCardTitle>
                    <div className="flex items-center gap-2">
                      <MTGBadge variant="outline" size="sm">
                        Auto-sync
                      </MTGBadge>
                      <MTGButton variant="secondary" size="sm">
                        <Save className="h-4 w-4 mr-2" />
                        Save Draft
                      </MTGButton>
                    </div>
                  </div>
                </MTGCardHeader>
                
                <MTGCardContent className="flex-1 flex items-center justify-center p-8">
                  <div className={`${animations.scaleIn} transform transition-all duration-500 hover:scale-105`}>
                    <MTGCardPreview />
                  </div>
                </MTGCardContent>
              </MTGCard>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className={`mt-16 py-8 border-t border-gray-200/50 bg-white/50 ${animations.fadeIn}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              Powered by shadcn/ui design system with custom MTG theming
            </p>
            <div className="flex items-center gap-4">
              <MTGBadge variant="legendary" size="sm" className={animations.legendary}>
                🎨 Custom Design
              </MTGBadge>
              <MTGBadge variant="mythic" size="sm" className={animations.mythic}>
                ⚡ Magic Themed
              </MTGBadge>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

export function MTGCardEditorNew() {
  return (
    <MTGCardProvider>
      <MTGCardEditorContent />
    </MTGCardProvider>
  );
}