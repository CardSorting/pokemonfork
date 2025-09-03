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

interface MTGArtTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onRedrawCard: () => void;
}

const MTGArtTab: React.FC<MTGArtTabProps> = ({
  card,
  onUpdateCard,
  onRedrawCard
}) => {
  const [artUrl, setArtUrl] = useState('');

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
          onUpdateCard({ artSource: e.target.result as string });
          onRedrawCard();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddArtFromUrl = () => {
    if (artUrl.trim()) {
      onUpdateCard({ artSource: artUrl.trim() });
      setArtUrl('');
      onRedrawCard();
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Card Art
      </Typography>

      {/* Art Upload */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Upload Art
        </Typography>
        
        <Box sx={{ mb: 2, p: 2, border: '2px dashed #ccc', borderRadius: 1, textAlign: 'center' }}>
          <Typography variant="body2" color="text.secondary" gutterBottom>
            Drag and drop art here or click to browse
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
              accept=".png,.jpg,.jpeg,.bmp"
              onChange={handleFileUpload}
            />
          </Button>
        </Box>

        <TextField
          fullWidth
          size="small"
          label="Art URL"
          value={artUrl}
          onChange={(e) => setArtUrl(e.target.value)}
          placeholder="https://example.com/artwork.jpg"
          sx={{ mb: 1 }}
        />
        <Button
          variant="outlined"
          size="small"
          onClick={handleAddArtFromUrl}
          disabled={!artUrl.trim()}
        >
          Load from URL
        </Button>
      </Paper>

      {/* Current Art Preview */}
      {card.artSource && card.artSource !== '/assets/mtg/blank.png' && (
        <Paper sx={{ p: 2, mb: 2 }}>
          <Typography variant="subtitle2" gutterBottom>
            Current Art
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
            <img
              src={card.artSource}
              alt="Card art"
              style={{ maxWidth: '200px', maxHeight: '200px', objectFit: 'cover' }}
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/assets/mtg/blank.png';
              }}
            />
          </Box>
        </Paper>
      )}

      {/* Art Position and Size */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Art Position and Size
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              X Position
            </Typography>
            <Slider
              value={card.artX}
              onChange={handleSliderChange('artX')}
              min={-500}
              max={500}
              step={1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.artX}
              onChange={handleInputChange('artX')}
              label="X"
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Y Position
            </Typography>
            <Slider
              value={card.artY}
              onChange={handleSliderChange('artY')}
              min={-500}
              max={500}
              step={1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.artY}
              onChange={handleInputChange('artY')}
              label="Y"
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Zoom
            </Typography>
            <Slider
              value={card.artZoom}
              onChange={handleSliderChange('artZoom')}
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
              value={card.artZoom}
              onChange={handleInputChange('artZoom')}
              label="Zoom"
              inputProps={{ step: '0.1' }}
            />
          </Grid>
          
          <Grid item xs={6}>
            <Typography variant="body2" gutterBottom>
              Rotation (degrees)
            </Typography>
            <Slider
              value={card.artRotate}
              onChange={handleSliderChange('artRotate')}
              min={-180}
              max={180}
              step={1}
              valueLabelDisplay="auto"
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              size="small"
              type="number"
              value={card.artRotate}
              onChange={handleInputChange('artRotate')}
              label="Rotation"
            />
          </Grid>
        </Grid>

        <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ artX: 0, artY: 0, artZoom: 1, artRotate: 0 });
              onRedrawCard();
            }}
          >
            Reset Position
          </Button>
          <Button
            variant="outlined"
            size="small"
            onClick={() => {
              onUpdateCard({ artSource: '/assets/mtg/blank.png' });
              onRedrawCard();
            }}
          >
            Remove Art
          </Button>
        </Box>
      </Paper>
    </Box>
  );
};

export default MTGArtTab;