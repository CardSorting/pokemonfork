'use client';

import React from 'react';
import { Box, Typography } from '@mui/material';
import { MTGCard } from '../../types';
import { MTG_COLORS, MTG_RARITIES } from '../../types/constants';
import { parseCardType, getFrameColorFromCard } from '../../utils/cardUtils';

interface MTGCardFrameProps {
  card: MTGCard;
  className?: string;
}

export function MTGCardFrame({ card, className }: MTGCardFrameProps) {
  const cardType = parseCardType(card.type);
  const frameColor = getFrameColorFromCard(card);
  const isCreature = cardType.types.includes('Creature');
  const isPlaneswalker = cardType.types.includes('Planeswalker');
  const isLand = cardType.types.includes('Land');
  const isArtifact = cardType.types.includes('Artifact');
  
  // Enhanced MTG frame colors with more prominent, vibrant gradients
  const frameColors: Record<string, string> = {
    white: 'radial-gradient(ellipse at top, #FFFEF0 0%, #FFF2C7 20%, #F5E6A3 40%, #E6D077 60%, #D4B94A 80%, #C4A532 100%)',
    blue: 'radial-gradient(ellipse at top, #E3F2FD 0%, #BBDEFB 20%, #64B5F6 40%, #2196F3 60%, #1976D2 80%, #0D47A1 100%)',
    black: 'radial-gradient(ellipse at top, #F5F5F5 0%, #E0E0E0 15%, #BDBDBD 30%, #9E9E9E 50%, #616161 70%, #212121 100%)',
    red: 'radial-gradient(ellipse at top, #FFEBEE 0%, #FFCDD2 20%, #EF5350 40%, #F44336 60%, #D32F2F 80%, #B71C1C 100%)',
    green: 'radial-gradient(ellipse at top, #E8F5E8 0%, #C8E6C9 20%, #66BB6A 40%, #4CAF50 60%, #388E3C 80%, #1B5E20 100%)',
    colorless: 'radial-gradient(ellipse at top, #FAFAFA 0%, #F5F5F5 20%, #E0E0E0 40%, #BDBDBD 60%, #757575 80%, #424242 100%)',
    multicolor: 'conic-gradient(from 45deg at center, #FFD700 0%, #FF6B35 20%, #E91E63 40%, #9C27B0 60%, #3F51B5 80%, #FFD700 100%)',
    artifact: 'radial-gradient(ellipse at top, #F3E5F5 0%, #E1BEE7 20%, #BA68C8 40%, #9C27B0 60%, #7B1FA2 80%, #4A148C 100%)',
    land: 'radial-gradient(ellipse at top, #EFEBE9 0%, #D7CCC8 20%, #A1887F 40%, #8D6E63 60%, #5D4037 80%, #3E2723 100%)',
    // Enhanced hybrid colors with more dynamic gradients
    'hybrid-wu': 'linear-gradient(135deg, #FFFEF0 0%, #FFF2C7 25%, #E3F2FD 50%, #BBDEFB 75%, #64B5F6 100%)',
    'hybrid-wb': 'linear-gradient(135deg, #FFFEF0 0%, #FFF2C7 25%, #F5F5F5 50%, #BDBDBD 75%, #616161 100%)',
    'hybrid-wr': 'linear-gradient(135deg, #FFFEF0 0%, #FFF2C7 25%, #FFEBEE 50%, #FFCDD2 75%, #EF5350 100%)',
    'hybrid-wg': 'linear-gradient(135deg, #FFFEF0 0%, #FFF2C7 25%, #E8F5E8 50%, #C8E6C9 75%, #66BB6A 100%)',
    'hybrid-ub': 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 25%, #F5F5F5 50%, #BDBDBD 75%, #616161 100%)',
    'hybrid-ur': 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 25%, #FFEBEE 50%, #FFCDD2 75%, #EF5350 100%)',
    'hybrid-ug': 'linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 25%, #E8F5E8 50%, #C8E6C9 75%, #66BB6A 100%)',
    'hybrid-br': 'linear-gradient(135deg, #F5F5F5 0%, #BDBDBD 25%, #FFEBEE 50%, #FFCDD2 75%, #EF5350 100%)',
    'hybrid-bg': 'linear-gradient(135deg, #F5F5F5 0%, #BDBDBD 25%, #E8F5E8 50%, #C8E6C9 75%, #66BB6A 100%)',
    'hybrid-rg': 'linear-gradient(135deg, #FFEBEE 0%, #FFCDD2 25%, #E8F5E8 50%, #C8E6C9 75%, #66BB6A 100%)',
  };

  const getFrameStyles = () => {
    // Authentic MTG card dimensions: 2.5" x 3.5" (ratio 5:7)
    const baseStyles = {
      width: 375,
      height: 523,
      borderRadius: '13px',
      position: 'relative',
      overflow: 'hidden',
      boxShadow: '0 4px 12px rgba(0,0,0,0.4), 0 2px 6px rgba(0,0,0,0.2), 0 0 0 1px rgba(0,0,0,0.1)',
      fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
      cursor: 'default',
      userSelect: 'none',
    };


    return {
      ...baseStyles,
      background: frameColors[frameColor] || frameColors.colorless,
    };
  };

  const renderManaSymbol = (symbol: string) => {
    const symbolData: Record<string, { bg: string; color: string; border?: string; textShadow?: string }> = {
      'W': { 
        bg: 'radial-gradient(circle at 35% 35%, #FFFEF0 15%, #FFF2C7 40%, #F5E6A3 65%, #E6D077 85%, #D4B94A 100%)', 
        color: '#000', 
        border: '#B8860B',
        textShadow: '0 1px 2px rgba(255,255,255,0.9), 0 0 4px rgba(212, 185, 74, 0.6)'
      },
      'U': { 
        bg: 'radial-gradient(circle at 35% 35%, #E3F2FD 15%, #BBDEFB 40%, #64B5F6 65%, #2196F3 85%, #1976D2 100%)', 
        color: '#FFF', 
        border: '#0D47A1',
        textShadow: '0 1px 2px rgba(0,0,0,0.9), 0 0 4px rgba(33, 150, 243, 0.6)'
      },
      'B': { 
        bg: 'radial-gradient(circle at 35% 35%, #F5F5F5 15%, #E0E0E0 40%, #BDBDBD 65%, #9E9E9E 85%, #616161 100%)', 
        color: '#FFF', 
        border: '#212121',
        textShadow: '0 1px 2px rgba(0,0,0,0.9), 0 0 4px rgba(97, 97, 97, 0.6)'
      },
      'R': { 
        bg: 'radial-gradient(circle at 35% 35%, #FFEBEE 15%, #FFCDD2 40%, #EF5350 65%, #F44336 85%, #D32F2F 100%)', 
        color: '#FFF', 
        border: '#B71C1C',
        textShadow: '0 1px 2px rgba(0,0,0,0.9), 0 0 4px rgba(244, 67, 54, 0.6)'
      },
      'G': { 
        bg: 'radial-gradient(circle at 35% 35%, #E8F5E8 15%, #C8E6C9 40%, #66BB6A 65%, #4CAF50 85%, #388E3C 100%)', 
        color: '#FFF', 
        border: '#1B5E20',
        textShadow: '0 1px 2px rgba(0,0,0,0.9), 0 0 4px rgba(76, 175, 80, 0.6)'
      },
      'C': { 
        bg: 'radial-gradient(circle at 35% 35%, #E8E8E8 20%, #D3D3D3 45%, #A9A9A9 70%, #696969 100%)', 
        color: '#000', 
        border: '#2F2F2F',
        textShadow: '0 0 1px rgba(255,255,255,0.5)'
      },
      'X': { 
        bg: 'radial-gradient(circle at 35% 35%, #E8E8E8 20%, #D3D3D3 45%, #A9A9A9 70%, #696969 100%)', 
        color: '#000', 
        border: '#2F2F2F',
        textShadow: '0 0 1px rgba(255,255,255,0.5)'
      },
      'T': { 
        bg: 'radial-gradient(circle at 35% 35%, #E8E8E8 20%, #D3D3D3 45%, #A9A9A9 70%, #696969 100%)', 
        color: '#000', 
        border: '#2F2F2F',
        textShadow: '0 0 1px rgba(255,255,255,0.5)'
      },
    };

    const data = symbolData[symbol] || symbolData['C'];
    
    // Generic mana (numbers)
    if (/^\d+$/.test(symbol)) {
      return (
        <Box
          component="span"
          sx={{
            display: 'inline-block',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 35%, #F8F8F8 15%, #E8E8E8 40%, #D0D0D0 65%, #B0B0B0 85%, #909090 100%)',
            color: '#000',
            fontSize: '10px',
            fontWeight: 'bold',
            textAlign: 'center',
            lineHeight: '16px',
            margin: '0 1px',
            border: '2px solid #555',
            boxShadow: 'inset 0 2px 4px rgba(255,255,255,0.5), 0 2px 4px rgba(0,0,0,0.5), 0 0 0 1px rgba(176, 176, 176, 0.3)',
            fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
            textShadow: '0 1px 2px rgba(255,255,255,0.8), 0 0 3px rgba(176, 176, 176, 0.4)',
          }}
        >
          {symbol}
        </Box>
      );
    }

    // Special handling for tap symbol
    if (symbol === 'T') {
      return (
        <Box
          component="span"
          sx={{
            display: 'inline-block',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            background: data.bg,
            color: data.color,
            fontSize: '10px',
            fontWeight: 'bold',
            textAlign: 'center',
            lineHeight: '16px',
            margin: '0 1px',
            border: `1.5px solid ${data.border}`,
            boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.4), 0 1px 2px rgba(0,0,0,0.4)',
            fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
            textShadow: data.textShadow,
            transform: 'rotate(90deg)',
          }}
        >
          ↷
        </Box>
      );
    }

    // Colored mana symbols
    return (
      <Box
        component="span"
        sx={{
          display: 'inline-block',
          width: '15px',
          height: '15px',
          borderRadius: '50%',
          background: data.bg,
          color: data.color,
          fontSize: '10px',
          fontWeight: 'bold',
          textAlign: 'center',
          lineHeight: '15px',
          margin: '0 1px',
          border: `1.5px solid ${data.border}`,
          boxShadow: 'inset 0 1px 3px rgba(255,255,255,0.4), 0 1px 2px rgba(0,0,0,0.4)',
          fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
          textShadow: data.textShadow,
        }}
      >
        {symbol}
      </Box>
    );
  };

  const renderManaCost = (manaCost: string) => {
    const symbols = manaCost.match(/\{([^}]+)\}/g) || [];
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.25 }}>
        {symbols.map((match, index) => {
          const symbol = match.slice(1, -1);
          return <Box key={index}>{renderManaSymbol(symbol)}</Box>;
        })}
      </Box>
    );
  };

  const renderCardText = (text: string) => {
    const paragraphs = text.split('\n\n');
    
    return paragraphs.map((paragraph, index) => (
      <Typography 
        key={index} 
        sx={{ 
          fontSize: '10px', 
          lineHeight: 1.2, 
          mb: index < paragraphs.length - 1 ? 1 : 0,
          color: '#000',
          fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
          textAlign: 'left',
          fontWeight: paragraph.match(/^[A-Z][a-z]+(\s[A-Z][a-z]+)*\s*—/) ? 'bold' : 'normal',
        }}
      >
        {paragraph.split(/(\{[^}]+\})/).map((part, partIndex) => {
          if (part.match(/^\{[^}]+\}$/)) {
            const symbol = part.slice(1, -1);
            return (
              <Box 
                key={partIndex} 
                component="span" 
                sx={{ 
                  display: 'inline-block',
                  transform: 'translateY(1px)',
                  mx: 0.2,
                }}
              >
                {renderManaSymbol(symbol)}
              </Box>
            );
          }
          return part;
        })}
      </Typography>
    ));
  };

  // Helper function to get color-specific decorative elements
  const getColorAccents = () => {
    const accentColors: Record<string, string> = {
      white: 'rgba(255, 215, 0, 0.3)',
      blue: 'rgba(33, 150, 243, 0.4)', 
      black: 'rgba(97, 97, 97, 0.4)',
      red: 'rgba(244, 67, 54, 0.4)',
      green: 'rgba(76, 175, 80, 0.4)',
      colorless: 'rgba(158, 158, 158, 0.3)',
      multicolor: 'rgba(255, 193, 7, 0.4)',
      artifact: 'rgba(156, 39, 176, 0.3)',
      land: 'rgba(121, 85, 72, 0.3)',
    };
    return accentColors[frameColor] || accentColors.colorless;
  };

  return (
    <Box sx={{ ...getFrameStyles(), ...(className ? { className } : {}) }}>
      {/* Enhanced outer border with color accent */}
      <Box
        sx={{
          position: 'absolute',
          inset: 0,
          background: `linear-gradient(135deg, #1a1a1a 0%, #000 50%, #1a1a1a 100%)`,
          borderRadius: '13px',
        }}
      />
      
      {/* Color accent border */}
      <Box
        sx={{
          position: 'absolute',
          inset: '1px',
          background: frameColors[frameColor] || frameColors.colorless,
          borderRadius: '12px',
          opacity: 0.6,
        }}
      />
      
      {/* Decorative corner accents */}
      {/* Top-left corner */}
      <Box
        sx={{
          position: 'absolute',
          top: '8px',
          left: '8px',
          width: '20px',
          height: '20px',
          background: `radial-gradient(circle, ${getColorAccents()} 0%, transparent 70%)`,
          borderRadius: '50%',
          opacity: 0.8,
        }}
      />
      {/* Top-right corner */}
      <Box
        sx={{
          position: 'absolute',
          top: '8px',
          right: '8px',
          width: '20px',
          height: '20px',
          background: `radial-gradient(circle, ${getColorAccents()} 0%, transparent 70%)`,
          borderRadius: '50%',
          opacity: 0.8,
        }}
      />
      {/* Bottom-left corner */}
      <Box
        sx={{
          position: 'absolute',
          bottom: '8px',
          left: '8px',
          width: '20px',
          height: '20px',
          background: `radial-gradient(circle, ${getColorAccents()} 0%, transparent 70%)`,
          borderRadius: '50%',
          opacity: 0.8,
        }}
      />
      {/* Bottom-right corner */}
      <Box
        sx={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          width: '20px',
          height: '20px',
          background: `radial-gradient(circle, ${getColorAccents()} 0%, transparent 70%)`,
          borderRadius: '50%',
          opacity: 0.8,
        }}
      />
      
      {/* Inner frame with enhanced background */}
      <Box
        sx={{
          position: 'absolute',
          top: '4px',
          left: '4px',
          right: '4px',
          bottom: '4px',
          borderRadius: '10px',
          background: frameColors[frameColor] || frameColors.colorless,
          display: 'flex',
          flexDirection: 'column',
          boxShadow: 'inset 0 2px 8px rgba(0,0,0,0.2), inset 0 0 0 2px rgba(0,0,0,0.4)',
          border: '1px solid rgba(255,255,255,0.2)',
        }}
      >
        {/* Enhanced Name and Mana Cost Bar */}
        <Box
          sx={{
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            px: 2.5,
            background: `linear-gradient(180deg, 
              rgba(255,255,255,0.98) 0%, 
              rgba(248,248,248,0.95) 30%, 
              rgba(240,240,240,0.92) 70%, 
              rgba(230,230,230,0.88) 100%)
            `,
            borderRadius: '8px 8px 0 0',
            border: '2.5px solid rgba(0,0,0,0.8)',
            borderBottom: '2px solid rgba(0,0,0,0.6)',
            boxShadow: `
              inset 0 1px 3px rgba(255,255,255,0.9), 
              inset 0 -1px 2px rgba(0,0,0,0.1),
              0 2px 4px rgba(0,0,0,0.2)
            `,
          }}
        >
          <Typography
            sx={{
              fontSize: '15px',
              fontWeight: 'bold',
              color: '#000',
              fontFamily: 'var(--mtg-title-font), "Times New Roman", serif',
              textShadow: '0 1px 1px rgba(255,255,255,0.9), 0 0 3px rgba(255,255,255,0.5)',
              letterSpacing: '0.3px',
            }}
          >
            {card.name || 'Card Name'}
          </Typography>
          {card.manaCost && renderManaCost(card.manaCost)}
        </Box>

        {/* Enhanced Artwork Area */}
        <Box
          sx={{
            height: '205px',
            position: 'relative',
            backgroundColor: card.imageUrl ? 'transparent' : '#1a1a1a',
            backgroundImage: card.imageUrl ? `url(${card.imageUrl})` : 
              'linear-gradient(45deg, #333 25%, transparent 25%), linear-gradient(-45deg, #333 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #333 75%), linear-gradient(-45deg, transparent 75%, #333 75%)',
            backgroundSize: card.imageUrl ? 'cover' : '16px 16px',
            backgroundPosition: card.imageUrl ? 'center' : '0 0, 0 8px, 8px -8px, -8px 0px',
            border: '2.5px solid rgba(0,0,0,0.8)',
            borderTop: 'none',
            borderBottom: '2px solid rgba(0,0,0,0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: `
              inset 0 3px 6px rgba(0,0,0,0.4), 
              inset 0 0 0 1px rgba(0,0,0,0.3),
              inset 0 0 20px rgba(0,0,0,0.1)
            `,
          }}
        >
          {!card.imageUrl && (
            <Typography sx={{ 
              color: '#888', 
              fontSize: '12px', 
              fontStyle: 'italic',
              textShadow: '1px 1px 2px rgba(0,0,0,0.8)',
              fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
            }}>
              [Artwork]
            </Typography>
          )}
        </Box>

        {/* Enhanced Type Line */}
        <Box
          sx={{
            height: '28px',
            display: 'flex',
            alignItems: 'center',
            px: 2.5,
            background: `linear-gradient(180deg, 
              rgba(255,255,255,0.98) 0%, 
              rgba(248,248,248,0.95) 30%, 
              rgba(240,240,240,0.92) 70%, 
              rgba(230,230,230,0.88) 100%)
            `,
            border: '2.5px solid rgba(0,0,0,0.8)',
            borderTop: 'none',
            borderBottom: '2px solid rgba(0,0,0,0.6)',
            boxShadow: `
              inset 0 1px 3px rgba(255,255,255,0.9), 
              inset 0 -1px 2px rgba(0,0,0,0.1),
              0 1px 3px rgba(0,0,0,0.15)
            `,
          }}
        >
          <Typography
            sx={{
              fontSize: '12px',
              fontWeight: 'bold',
              color: '#000',
              fontFamily: 'var(--mtg-title-font), "Times New Roman", serif',
              textShadow: '0 1px 1px rgba(255,255,255,0.9), 0 0 3px rgba(255,255,255,0.5)',
              letterSpacing: '0.2px',
            }}
          >
            {card.type || 'Card Type'}
          </Typography>
        </Box>

        {/* Enhanced Text Box */}
        <Box
          sx={{
            flex: 1,
            minHeight: '110px',
            p: 2,
            background: `linear-gradient(180deg, 
              rgba(255,255,255,0.99) 0%, 
              rgba(252,252,252,0.97) 30%,
              rgba(248,248,248,0.95) 70%,
              rgba(245,245,245,0.93) 100%)
            `,
            border: '2.5px solid rgba(0,0,0,0.8)',
            borderTop: 'none',
            borderBottom: card.flavorText ? '1.5px solid rgba(0,0,0,0.6)' : '2.5px solid rgba(0,0,0,0.8)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: card.text ? 'flex-start' : 'center',
            boxShadow: `
              inset 0 3px 6px rgba(0,0,0,0.08), 
              inset 0 0 0 1px rgba(0,0,0,0.08),
              inset 0 0 20px rgba(0,0,0,0.03)
            `,
          }}
        >
          {card.text ? renderCardText(card.text) : (
            <Typography sx={{ 
              fontSize: '10px', 
              color: '#aaa', 
              fontStyle: 'italic',
              textAlign: 'center',
              fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
            }}>
              [Rules text]
            </Typography>
          )}
        </Box>

        {/* Enhanced Flavor Text */}
        {card.flavorText && (
          <Box
            sx={{
              minHeight: '30px',
              p: 2,
              pt: 1,
              background: `linear-gradient(180deg, 
                rgba(255,255,255,0.99) 0%, 
                rgba(252,252,252,0.97) 30%,
                rgba(248,248,248,0.95) 70%,
                rgba(245,245,245,0.93) 100%)
              `,
              border: '2.5px solid rgba(0,0,0,0.8)',
              borderTop: 'none',
              display: 'flex',
              alignItems: 'center',
              borderBottom: `2px solid ${getColorAccents()}`,
              boxShadow: `
                inset 0 2px 4px rgba(255,255,255,0.9),
                inset 0 -1px 2px rgba(0,0,0,0.05),
                0 1px 3px rgba(0,0,0,0.1)
              `,
            }}
          >
            <Typography
              sx={{
                fontSize: '9px',
                fontStyle: 'italic',
                color: '#555',
                textAlign: 'center',
                width: '100%',
                fontFamily: 'var(--mtg-flavor-font), "Times New Roman", serif',
                lineHeight: 1.3,
              }}
            >
              <em>{card.flavorText}</em>
            </Typography>
          </Box>
        )}

        {/* Enhanced Power/Toughness or Loyalty */}
        {(isCreature || isPlaneswalker) && (
          <Box
            sx={{
              position: 'absolute',
              bottom: '12px',
              right: '12px',
              width: isPlaneswalker ? '36px' : '48px',
              height: '32px',
              background: `linear-gradient(135deg, 
                rgba(255,255,255,0.98) 0%, 
                rgba(248,248,248,0.95) 30%,
                rgba(240,240,240,0.92) 70%,
                rgba(230,230,230,0.88) 100%)
              `,
              border: `3px solid rgba(0,0,0,0.9)`,
              borderRadius: isPlaneswalker ? '8px' : '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: `
                inset 0 2px 4px rgba(255,255,255,0.9), 
                inset 0 -1px 3px rgba(0,0,0,0.1),
                0 3px 6px rgba(0,0,0,0.4),
                0 0 0 1px ${getColorAccents()}
              `,
            }}
          >
            <Typography
              sx={{
                fontSize: '15px',
                fontWeight: 'bold',
                color: '#000',
                fontFamily: 'var(--mtg-title-font), "Times New Roman", serif',
                textShadow: '0 1px 2px rgba(255,255,255,0.9), 0 0 3px rgba(255,255,255,0.5)',
              }}
            >
              {isPlaneswalker 
                ? (card.loyalty || '3')
                : `${card.power || '1'}/${card.toughness || '1'}`
              }
            </Typography>
          </Box>
        )}

        {/* Enhanced Artist and Set Info */}
        <Box
          sx={{
            position: 'absolute',
            bottom: '12px',
            left: '12px',
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            background: 'rgba(255,255,255,0.9)',
            borderRadius: '12px',
            px: 1.5,
            py: 0.5,
            border: `1px solid ${getColorAccents()}`,
            boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
            backdropFilter: 'blur(5px)',
          }}
        >
          {card.artist && (
            <Typography
              sx={{
                fontSize: '7px',
                color: '#000',
                fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
                textShadow: '0 1px 1px rgba(255,255,255,0.8)',
              }}
            >
              {card.artist}
            </Typography>
          )}
          {card.set && (
            <Typography
              sx={{
                fontSize: '8px',
                color: '#000',
                fontWeight: 'bold',
                fontFamily: 'var(--mtg-body-font), "Times New Roman", serif',
                textShadow: '0 1px 1px rgba(255,255,255,0.8)',
              }}
            >
              {card.set}
            </Typography>
          )}
          {card.rarity && (
            <Box
              sx={{
                width: '12px',
                height: '12px',
                border: '1px solid #000',
                boxShadow: '0 1px 2px rgba(0,0,0,0.3)',
                ...(card.rarity === 'mythic' && {
                  background: 'conic-gradient(from 45deg, #BF4F27 0%, #D4AF37 25%, #FF6B35 50%, #D4AF37 75%, #BF4F27 100%)',
                  borderRadius: '2px',
                  transform: 'rotate(45deg)',
                  boxShadow: '0 0 8px rgba(191, 79, 39, 0.6)',
                }),
                ...(card.rarity === 'rare' && {
                  background: 'radial-gradient(circle, #FFD700 20%, #FFC107 50%, #DAA520 80%, #B8860B 100%)',
                  borderRadius: '2px',
                  boxShadow: '0 0 6px rgba(255, 215, 0, 0.5)',
                }),
                ...(card.rarity === 'uncommon' && {
                  background: 'radial-gradient(circle, #F5F5F5 20%, #E0E0E0 50%, #C0C0C0 80%, #A0A0A0 100%)',
                  borderRadius: '50%',
                  boxShadow: '0 0 4px rgba(192, 192, 192, 0.4)',
                }),
                ...(card.rarity === 'common' && {
                  background: 'radial-gradient(circle, #6A6A6A 20%, #4A4A4A 50%, #2A2A2A 80%, #1A1A1A 100%)',
                  borderRadius: '50%',
                  boxShadow: '0 0 3px rgba(74, 74, 74, 0.3)',
                }),
              }}
            />
          )}
        </Box>
      </Box>
    </Box>
  );
}