'use client';

import React from 'react';
import { 
  Box, 
  Typography, 
  TextField, 
  Grid,
  Paper,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material';
import { MTGCard } from '../../types';

interface MTGCollectorTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onRedrawCard: () => void;
}

const rarities = [
  { value: 'common', label: 'Common', symbol: 'C' },
  { value: 'uncommon', label: 'Uncommon', symbol: 'U' },
  { value: 'rare', label: 'Rare', symbol: 'R' },
  { value: 'mythic', label: 'Mythic Rare', symbol: 'M' },
  { value: 'special', label: 'Special', symbol: 'S' },
  { value: 'timeshifted', label: 'Timeshifted', symbol: 'T' }
];

const MTGCollectorTab: React.FC<MTGCollectorTabProps> = ({
  card,
  onUpdateCard,
  onRedrawCard
}) => {
  const handleInputChange = (field: keyof MTGCard) => (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    onUpdateCard({ [field]: event.target.value });
    onRedrawCard();
  };

  const handleSelectChange = (field: keyof MTGCard) => (
    event: any
  ) => {
    onUpdateCard({ [field]: event.target.value });
    onRedrawCard();
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Collector Information
      </Typography>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Card Numbers and Rarity
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Collector Number"
              value={card.collectorNumber}
              onChange={handleInputChange('collectorNumber')}
              placeholder="001/264"
              helperText="Format: XXX/XXX or just XXX"
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Rarity</InputLabel>
              <Select
                value={card.rarity}
                label="Rarity"
                onChange={handleSelectChange('rarity')}
              >
                {rarities.map((rarity) => (
                  <MenuItem key={rarity.value} value={rarity.value}>
                    {rarity.label} ({rarity.symbol})
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Additional Information
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Set Code"
              placeholder="MOM"
              helperText="3-letter set abbreviation"
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Artist"
              placeholder="Artist Name"
              helperText="Card artist name"
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Copyright"
              placeholder="© 2023 Wizards of the Coast"
              helperText="Copyright information"
            />
          </Grid>
          
          <Grid item xs={12} sm={6}>
            <TextField
              fullWidth
              size="small"
              label="Language"
              placeholder="EN"
              helperText="Language code"
            />
          </Grid>
        </Grid>
      </Paper>

      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Preview
        </Typography>
        
        <Box sx={{ p: 2, backgroundColor: '#f5f5f5', borderRadius: 1 }}>
          <Typography variant="body2">
            <strong>Collector Number:</strong> {card.collectorNumber || 'Not set'}
          </Typography>
          <Typography variant="body2">
            <strong>Rarity:</strong> {card.rarity ? rarities.find(r => r.value === card.rarity)?.label : 'Not set'}
          </Typography>
        </Box>

        <Box sx={{ mt: 2, p: 2, backgroundColor: '#e3f2fd', borderRadius: 1 }}>
          <Typography variant="body2" color="text.secondary">
            <strong>Note:</strong> Collector information appears at the bottom of the card. 
            The collector number helps identify the card within a set, and rarity affects 
            the set symbol color (black for common, silver for uncommon, gold for rare, 
            orange-red for mythic).
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default MTGCollectorTab;