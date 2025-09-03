'use client';

import React from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  Chip,
  Box,
  IconButton,
  Tooltip,
} from '@mui/material';
import {
  Save as SaveIcon,
  Refresh as RefreshIcon,
  Download as DownloadIcon,
  Share as ShareIcon,
  Palette as PaletteIcon,
  FormatPaint as FormatPaintIcon,
  ViewInAr as ViewInArIcon,
  AutoAwesome as AutoAwesomeIcon,
} from '@mui/icons-material';
import { useMTGCard } from '../../contexts/MTGCardContext';

export function MTGCardToolbar() {
  const { state, resetCard } = useMTGCard();
  const { card, validation } = state;

  const handleSave = () => {
    // TODO: Implement save functionality
    console.log('Save card:', card);
  };

  const handleDownload = () => {
    // TODO: Implement download functionality
    console.log('Download card as image');
  };

  const handleShare = () => {
    // TODO: Implement share functionality
    console.log('Share card');
  };

  const handleRandomize = () => {
    // TODO: Implement card randomization
    console.log('Randomize card');
  };

  const handleTemplates = () => {
    // TODO: Implement card templates
    console.log('Show templates');
  };

  const handleArtGeneration = () => {
    // TODO: Implement AI art generation
    console.log('Generate artwork');
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset the card? All changes will be lost.')) {
      resetCard();
    }
  };

  return (
    <AppBar 
      position="static" 
      sx={{
        background: 'linear-gradient(135deg, rgba(30, 60, 114, 0.95) 0%, rgba(42, 82, 152, 0.95) 100%)',
        backdropFilter: 'blur(10px)',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      }}
    >
      <Toolbar>
        <Typography variant="h6" component="div" sx={{ flexGrow: 1, color: 'white' }}>
          🎴 MTG Card Creator
          {card.name && (
            <Typography variant="body2" component="span" sx={{ ml: 2, color: 'rgba(255,255,255,0.8)' }}>
              • {card.name}
            </Typography>
          )}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          {/* Advanced Controls */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Randomize Card">
              <IconButton onClick={handleRandomize} size="small" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                <AutoAwesomeIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Card Templates">
              <IconButton onClick={handleTemplates} size="small" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                <ViewInArIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Generate Artwork">
              <IconButton onClick={handleArtGeneration} size="small" sx={{ color: 'rgba(255,255,255,0.9)' }}>
                <FormatPaintIcon />
              </IconButton>
            </Tooltip>
          </Box>

          {/* Validation Status */}
          <Chip
            label={validation.isValid ? '✓ Valid' : `⚠ ${Object.keys(validation.errors).length} errors`}
            sx={{
              backgroundColor: validation.isValid ? 'rgba(76, 175, 80, 0.2)' : 'rgba(244, 67, 54, 0.2)',
              color: validation.isValid ? 'rgba(76, 175, 80, 1)' : 'rgba(244, 67, 54, 1)',
              border: validation.isValid ? '1px solid rgba(76, 175, 80, 0.5)' : '1px solid rgba(244, 67, 54, 0.5)',
            }}
            size="small"
            variant="outlined"
          />

          {/* Main Action Buttons */}
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Tooltip title="Reset Card">
              <IconButton 
                onClick={handleReset} 
                size="small"
                sx={{ color: 'rgba(255,255,255,0.9)' }}
              >
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            
            <Tooltip title="Save Card">
              <span>
                <IconButton 
                  onClick={handleSave} 
                  size="small"
                  disabled={!validation.isValid}
                  sx={{ 
                    color: validation.isValid ? 'rgba(76, 175, 80, 1)' : 'rgba(255,255,255,0.5)',
                  }}
                >
                  <SaveIcon />
                </IconButton>
              </span>
            </Tooltip>
            
            <Tooltip title="Download as Image">
              <span>
                <IconButton 
                  onClick={handleDownload} 
                  size="small"
                  disabled={!validation.isValid}
                  sx={{ 
                    color: validation.isValid ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)',
                  }}
                >
                  <DownloadIcon />
                </IconButton>
              </span>
            </Tooltip>
            
            <Tooltip title="Share Card">
              <span>
                <IconButton 
                  onClick={handleShare} 
                  size="small"
                  disabled={!validation.isValid}
                  sx={{ 
                    color: validation.isValid ? 'rgba(255,255,255,0.9)' : 'rgba(255,255,255,0.5)',
                  }}
                >
                  <ShareIcon />
                </IconButton>
              </span>
            </Tooltip>
          </Box>
        </Box>
      </Toolbar>
    </AppBar>
  );
}