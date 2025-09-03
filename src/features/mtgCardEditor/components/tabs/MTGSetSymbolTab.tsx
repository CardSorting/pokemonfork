'use client';

import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Grid,
  Paper,
  Slider
} from '@mui/material';
import { MTGCard } from '../../types';

interface MTGSetSymbolTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onRedrawCard: () => void;
}

const MTGSetSymbolTab: React.FC<MTGSetSymbolTabProps> = ({
  card,
  onUpdateCard,
  onRedrawCard
}) => {
  const [symbolUrl, setSymbolUrl] = useState('');

  const handleInputChange = (field: keyof MTGCard) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const value = event.target.type === 'number' 
      ? parseFloat(event.target.value) || 0 
      : event.target.value;
    onUpdateCard({ [field]: value });
    onRedrawCard();
  };

  const handleSliderChange = (field: keyof MTGCard) => (
    event: Event,
    newValue: number | number[]
  ) => {
    onUpdateCard({ [field]: newValue as number });
    onRedrawCard();
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          onUpdateCard({ setSymbolSource: e.target.result as string });
          onRedrawCard();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddSymbolFromUrl = () => {
    if (symbolUrl.trim()) {
      onUpdateCard({ setSymbolSource: symbolUrl.trim() });
      setSymbolUrl('');
      onRedrawCard();
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Set Symbol
      </Typography>

      {/* Set Symbol Upload */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Upload Set Symbol
        </Typography>
        
        <Box sx={{ mb: 2, p: 2, border: '2px dashed #ccc', borderRadius: 1, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Drag and drop set symbol here or click to browse
          </Typography>
          <Button
            variant="outlined"
            component="label"
            size="small"
          >
            Choose File
            <input
              type="file"
              hidden
              accept=".png,.svg,.jpg,.jpeg"
              onChange={handleFileUpload}
            />
          </Button>
        </Box>

        <TextField
          fullWidth
          size="small"
          label="Set Symbol URL"
          value={symbolUrl}
          onChange={(e) => setSymbolUrl(e.target.value)}
          placeholder="https://example.com/symbol.svg"
          sx={{ mb: 1 }}
        />
        <Button
          variant="outlined"
          size="small"
          onClick={handleAddSymbolFromUrl}
          disabled={!symbolUrl.trim()}
        >
          Load from URL
        </Button>
      </Paper>

      {/* Current Set Symbol Preview */}
      {card.setSymbolSource && card.setSymbolSource !== '/assets/mtg/blank.png' && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Current Set Symbol
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <img
              src={card.setSymbolSource}
              alt="Set symbol"
              style={{ maxWidth: '100px', maxHeight: '100px', objectFit: 'contain' }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/mtg/blank.png';
              }}
            />
          </Box>
        </Paper>
      )}

      {/* Set Symbol Position and Size */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Set Symbol Position and Size
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              X Position
            </Typography>
            <Slider
              value={card.setSymbolX}
              onChange={handleSliderChange('setSymbolX')}
              min={0}
              max={card.width}
              step={1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.setSymbolX}
              onChange={handleInputChange('setSymbolX')}
              label="X"
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Y Position
            </Typography>
            <Slider
              value={card.setSymbolY}
              onChange={handleSliderChange('setSymbolY')}
              min={0}
              max={card.height}
              step={1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.setSymbolY}
              onChange={handleInputChange('setSymbolY')}
              label="Y"
            />
          </Grid>
          
          <Grid item xs={12}>
            <Typography variant="body2" gutterBottom>
              Zoom
            </Typography>
            <Slider
              value={card.setSymbolZoom}
              onChange={handleSliderChange('setSymbolZoom')}
              min={0.1}
              max={3}
              step={0.1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.setSymbolZoom}
              onChange={handleInputChange('setSymbolZoom')}
              label="Zoom"
              inputProps={{ step: '0.1' }}
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ 
                setSymbolX: card.width - 100, 
                setSymbolY: card.height - 200, 
                setSymbolZoom: 1 
              });
              onRedrawCard();
            }}
          >
            Reset Position
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ setSymbolSource: '/assets/mtg/blank.png' });
              onRedrawCard();
            }}
          >
            Remove Symbol
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default MTGSetSymbolTab;