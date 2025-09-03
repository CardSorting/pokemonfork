'use client';

import React, { useState } from 'react';
import { Box, Fab, Tooltip, Typography, Slider } from '@mui/material';
import { ZoomIn, ZoomOut, Refresh } from '@mui/icons-material';
import { MTGCardRenderer } from './MTGCardRenderer';
import { useMTGCard } from '../../contexts/MTGCardContext';

export function MTGCardPreview() {
  const [zoom, setZoom] = useState(1);
  const { state, resetCard } = useMTGCard();
  const { card, validation } = state;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.1, 2));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.1, 0.5));
  const handleReset = () => setZoom(1);

  return (
    <Box sx={{ 
      width: '100%', 
      height: '100%',
      position: 'relative',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 2,
    }}>
      {/* Card Display */}
      <Box sx={{ 
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        overflow: 'hidden',
        position: 'relative',
      }}>
        <Box sx={{ 
          transform: `scale(${zoom})`,
          transformOrigin: 'center',
          transition: 'transform 0.3s ease',
        }}>
          <MTGCardRenderer />
        </Box>
      </Box>

      {/* Preview Controls */}
      <Box sx={{ 
        display: 'flex',
        alignItems: 'center',
        gap: 2,
        mt: 2,
      }}>
        <Tooltip title="Zoom Out">
          <Fab 
            size="small" 
            onClick={handleZoomOut}
            disabled={zoom <= 0.5}
            sx={{ 
              backgroundColor: 'rgba(255,255,255,0.9)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,1)' },
            }}
          >
            <ZoomOut />
          </Fab>
        </Tooltip>
        
        <Box sx={{ 
          minWidth: 120,
          display: 'flex',
          alignItems: 'center',
          gap: 1,
        }}>
          <Slider
            value={zoom}
            onChange={(_, newValue) => setZoom(newValue as number)}
            min={0.5}
            max={2}
            step={0.1}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${Math.round(value * 100)}%`}
            sx={{
              color: 'rgba(255,255,255,0.8)',
              '& .MuiSlider-thumb': {
                backgroundColor: '#fff',
              },
            }}
          />
        </Box>
        
        <Tooltip title="Zoom In">
          <Fab 
            size="small" 
            onClick={handleZoomIn}
            disabled={zoom >= 2}
            sx={{ 
              backgroundColor: 'rgba(255,255,255,0.9)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,1)' },
            }}
          >
            <ZoomIn />
          </Fab>
        </Tooltip>
        
        <Tooltip title="Reset Zoom">
          <Fab 
            size="small" 
            onClick={handleReset}
            sx={{ 
              backgroundColor: 'rgba(255,255,255,0.9)',
              '&:hover': { backgroundColor: 'rgba(255,255,255,1)' },
            }}
          >
            <Refresh />
          </Fab>
        </Tooltip>
      </Box>

      {/* Card Info */}
      <Box sx={{ 
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1,
        mt: 1,
      }}>
        <Typography 
          variant="h6" 
          sx={{ 
            color: 'rgba(255,255,255,0.9)',
            textAlign: 'center',
            fontWeight: 600,
          }}
        >
          {card.name || 'Untitled Card'}
        </Typography>
        
        <Typography 
          variant="body2" 
          sx={{ 
            color: validation.isValid 
              ? 'rgba(76, 175, 80, 0.9)' 
              : 'rgba(244, 67, 54, 0.9)',
            textAlign: 'center',
            fontWeight: 500,
          }}
        >
          {validation.isValid 
            ? '✓ Card is valid' 
            : `⚠ ${Object.keys(validation.errors).length} error(s)`}
        </Typography>
      </Box>
    </Box>
  );
}