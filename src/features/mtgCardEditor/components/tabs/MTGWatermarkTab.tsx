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

interface MTGWatermarkTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onRedrawCard: () => void;
}

const MTGWatermarkTab: React.FC<MTGWatermarkTabProps> = ({
  card,
  onUpdateCard,
  onRedrawCard
}) => {
  const [watermarkUrl, setWatermarkUrl] = useState('');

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
          onUpdateCard({ watermarkSource: e.target.result as string });
          onRedrawCard();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddWatermarkFromUrl = () => {
    if (watermarkUrl.trim()) {
      onUpdateCard({ watermarkSource: watermarkUrl.trim() });
      setWatermarkUrl('');
      onRedrawCard();
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Watermark
      </Typography>

      {/* Watermark Upload */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Upload Watermark
        </Typography>
        
        <Box sx={{ mb: 2, p: 2, border: '2px dashed #ccc', borderRadius: 1, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Drag and drop watermark here or click to browse
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
            Supports PNG and SVG files for best transparency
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
              accept=".png,.svg"
              onChange={handleFileUpload}
            />
          </Button>
        </Box>

        <TextField
          fullWidth
          size="small"
          label="Watermark URL"
          value={watermarkUrl}
          onChange={(e) => setWatermarkUrl(e.target.value)}
          placeholder="https://example.com/watermark.png"
          sx={{ mb: 1 }}
        />
        <Button
          variant="outlined"
          size="small"
          onClick={handleAddWatermarkFromUrl}
          disabled={!watermarkUrl.trim()}
        >
          Load from URL
        </Button>
      </Paper>

      {/* Current Watermark Preview */}
      {card.watermarkSource && card.watermarkSource !== '/assets/mtg/blank.png' && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Current Watermark
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2, backgroundColor: '#f5f5f5', p: 2, borderRadius: 1 }}>
            <img
              src={card.watermarkSource}
              alt="Watermark"
              style={{ 
                maxWidth: '150px', 
                maxHeight: '150px', 
                objectFit: 'contain',
                opacity: card.watermarkOpacity 
              }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/mtg/blank.png';
              }}
            />
          </Box>
        </Paper>
      )}

      {/* Watermark Settings */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Watermark Settings
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              X Position
            </Typography>
            <Slider
              value={card.watermarkX}
              onChange={handleSliderChange('watermarkX')}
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
              value={card.watermarkX}
              onChange={handleInputChange('watermarkX')}
              label="X"
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Y Position
            </Typography>
            <Slider
              value={card.watermarkY}
              onChange={handleSliderChange('watermarkY')}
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
              value={card.watermarkY}
              onChange={handleInputChange('watermarkY')}
              label="Y"
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Zoom
            </Typography>
            <Slider
              value={card.watermarkZoom}
              onChange={handleSliderChange('watermarkZoom')}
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
              value={card.watermarkZoom}
              onChange={handleInputChange('watermarkZoom')}
              label="Zoom"
              inputProps={{ step: '0.1' }}
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Opacity
            </Typography>
            <Slider
              value={card.watermarkOpacity}
              onChange={handleSliderChange('watermarkOpacity')}
              min={0}
              max={1}
              step={0.1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.watermarkOpacity}
              onChange={handleInputChange('watermarkOpacity')}
              label="Opacity"
              inputProps={{ min: '0', max: '1', step: '0.1' }}
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ 
                watermarkX: card.width / 2, 
                watermarkY: card.height / 2, 
                watermarkZoom: 1,
                watermarkOpacity: 0.4
              });
              onRedrawCard();
            }}
          >
            Center & Reset
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ watermarkSource: '/assets/mtg/blank.png' });
              onRedrawCard();
            }}
          >
            Remove Watermark
          </Button>
        </Box>

        <Box sx={{ mt: 2, p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
          <Typography variant="body2" color="text.secondary">
            <strong>Tip:</strong> Watermarks are typically subtle guild or plane symbols that appear 
            behind the rules text. Use low opacity (0.2-0.4) for best results.
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default MTGWatermarkTab;