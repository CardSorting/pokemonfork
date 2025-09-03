'use client';

import React, { useEffect, useRef, useImperativeHandle, forwardRef } from 'react';
import { MTGCard, MTGCanvasSettings } from '../types';

interface MTGCardCanvasProps {
  card: MTGCard;
  settings: MTGCanvasSettings;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
}

export interface MTGCardCanvasRef {
  redraw: () => void;
  exportImage: () => string | null;
  getCanvas: () => HTMLCanvasElement | null;
}

const MTGCardCanvas = forwardRef<MTGCardCanvasRef, MTGCardCanvasProps>(
  ({ card, settings, onCanvasReady }, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const contextRef = useRef<CanvasRenderingContext2D | null>(null);

    useImperativeHandle(ref, () => ({
      redraw: () => drawCard(),
      exportImage: () => {
        if (!canvasRef.current) return null;
        return canvasRef.current.toDataURL('image/png');
      },
      getCanvas: () => canvasRef.current
    }));

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const context = canvas.getContext('2d');
      if (!context) return;

      contextRef.current = context;
      
      // Set canvas dimensions
      canvas.width = card.width;
      canvas.height = card.height;
      
      if (onCanvasReady) {
        onCanvasReady(canvas);
      }

      drawCard();
    }, [card, settings, onCanvasReady]);

    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = reject;
        img.src = src;
      });
    };

    const drawCard = async () => {
      const context = contextRef.current;
      const canvas = canvasRef.current;
      if (!context || !canvas) return;

      // Clear canvas
      if (settings.highlightTransparencies) {
        // Create checkerboard pattern for transparency
        const pattern = createCheckerboardPattern(context, 20, '#ffffff', '#e0e0e0');
        context.fillStyle = pattern || '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        context.clearRect(0, 0, canvas.width, canvas.height);
      }

      try {
        // Draw frames
        for (const frame of card.frames) {
          await drawFrame(context, frame);
        }

        // Draw art
        if (card.artSource && card.artSource !== '/assets/mtg/blank.png') {
          await drawArt(context);
        }

        // Draw set symbol
        if (card.setSymbolSource && card.setSymbolSource !== '/assets/mtg/blank.png') {
          await drawSetSymbol(context);
        }

        // Draw watermark
        if (card.watermarkSource && card.watermarkSource !== '/assets/mtg/blank.png') {
          await drawWatermark(context);
        }

        // Draw text
        drawText(context);

        // Draw guidelines if enabled
        if (settings.showGuidelines) {
          drawGuidelines(context);
        }

      } catch (error) {
        console.error('Error drawing card:', error);
      }
    };

    const createCheckerboardPattern = (
      context: CanvasRenderingContext2D,
      size: number,
      color1: string,
      color2: string
    ) => {
      const patternCanvas = document.createElement('canvas');
      patternCanvas.width = size * 2;
      patternCanvas.height = size * 2;
      const patternContext = patternCanvas.getContext('2d');
      
      if (!patternContext) return null;

      patternContext.fillStyle = color1;
      patternContext.fillRect(0, 0, size, size);
      patternContext.fillRect(size, size, size, size);
      
      patternContext.fillStyle = color2;
      patternContext.fillRect(size, 0, size, size);
      patternContext.fillRect(0, size, size, size);

      return context.createPattern(patternCanvas, 'repeat');
    };

    const drawFrame = async (context: CanvasRenderingContext2D, frame: any) => {
      try {
        const frameImage = await loadImage(frame.src);
        
        context.save();
        context.globalAlpha = frame.opacity / 100 || 1;
        
        // Apply HSL adjustments if needed
        if (frame.hsl && (frame.hsl.hue !== 0 || frame.hsl.saturation !== 0 || frame.hsl.lightness !== 0)) {
          context.filter = `hue-rotate(${frame.hsl.hue}deg) saturate(${100 + frame.hsl.saturation}%) brightness(${100 + frame.hsl.lightness}%)`;
        }

        context.drawImage(
          frameImage,
          frame.x || 0,
          frame.y || 0,
          frame.width || frameImage.width,
          frame.height || frameImage.height
        );
        
        context.restore();
      } catch (error) {
        console.error('Error drawing frame:', error);
      }
    };

    const drawArt = async (context: CanvasRenderingContext2D) => {
      try {
        const artImage = await loadImage(card.artSource);
        
        context.save();
        
        // Apply transformations
        const centerX = card.artX + (artImage.width * card.artZoom) / 2;
        const centerY = card.artY + (artImage.height * card.artZoom) / 2;
        
        context.translate(centerX, centerY);
        context.rotate((card.artRotate * Math.PI) / 180);
        context.scale(card.artZoom, card.artZoom);
        
        context.drawImage(artImage, -artImage.width / 2, -artImage.height / 2);
        
        context.restore();
      } catch (error) {
        console.error('Error drawing art:', error);
      }
    };

    const drawSetSymbol = async (context: CanvasRenderingContext2D) => {
      try {
        const setSymbolImage = await loadImage(card.setSymbolSource);
        
        context.save();
        
        const scaledWidth = setSymbolImage.width * card.setSymbolZoom;
        const scaledHeight = setSymbolImage.height * card.setSymbolZoom;
        
        context.drawImage(
          setSymbolImage,
          card.setSymbolX,
          card.setSymbolY,
          scaledWidth,
          scaledHeight
        );
        
        context.restore();
      } catch (error) {
        console.error('Error drawing set symbol:', error);
      }
    };

    const drawWatermark = async (context: CanvasRenderingContext2D) => {
      try {
        const watermarkImage = await loadImage(card.watermarkSource);
        
        context.save();
        context.globalAlpha = card.watermarkOpacity;
        
        const scaledWidth = watermarkImage.width * card.watermarkZoom;
        const scaledHeight = watermarkImage.height * card.watermarkZoom;
        
        context.drawImage(
          watermarkImage,
          card.watermarkX,
          card.watermarkY,
          scaledWidth,
          scaledHeight
        );
        
        context.restore();
      } catch (error) {
        console.error('Error drawing watermark:', error);
      }
    };

    const drawText = (context: CanvasRenderingContext2D) => {
      context.save();
      context.fillStyle = '#000000';
      context.font = '24px Arial';
      
      // Draw card name
      if (card.cardName) {
        context.fillText(card.cardName, 50, 50);
      }
      
      // Draw mana cost
      if (card.manaCost) {
        context.fillText(card.manaCost, card.width - 200, 50);
      }
      
      // Draw type line
      if (card.typeLine) {
        context.fillText(card.typeLine, 50, card.height - 200);
      }
      
      // Draw power/toughness
      if (card.power && card.toughness) {
        const ptText = `${card.power}/${card.toughness}`;
        context.fillText(ptText, card.width - 100, card.height - 50);
      }
      
      context.restore();
    };

    const drawGuidelines = (context: CanvasRenderingContext2D) => {
      context.save();
      context.strokeStyle = '#ff0000';
      context.lineWidth = 2;
      context.setLineDash([5, 5]);
      
      // Draw guidelines for text areas, art areas, etc.
      // This is a simplified version - you'd want to make this more sophisticated
      context.strokeRect(50, 50, card.width - 100, 40); // Name area
      context.strokeRect(50, card.height - 250, card.width - 100, 100); // Rules text area
      
      context.restore();
    };

    return (
      <div className="relative">
        <canvas
          ref={canvasRef}
          className="border border-gray-300 shadow-lg max-w-full h-auto"
          style={{ 
            width: '100%', 
            maxWidth: '500px',
            height: 'auto',
            aspectRatio: `${card.width}/${card.height}`
          }}
        />
      </div>
    );
  }
);

MTGCardCanvas.displayName = 'MTGCardCanvas';

export default MTGCardCanvas;