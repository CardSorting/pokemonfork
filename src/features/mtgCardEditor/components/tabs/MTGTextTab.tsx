'use client';

import React from 'react';
import { 
  Box, 
  Typography, 
  TextField, 
  Button, 
  Grid,
  Paper
} from '@mui/material';
import { MTGCard } from '../../types';

interface MTGTextTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onAddManaSymbol: (symbol: string) => void;
  onRedrawCard: () => void;
}

const manaSymbols = ['W', 'U', 'B', 'R', 'G', 'C'];

const MTGTextTab: React.FC<MTGTextTabProps> = ({
  card,
  onUpdateCard,
  onAddManaSymbol,
  onRedrawCard
}) => {
  const handleInputChange = (field: keyof MTGCard) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    onUpdateCard({ [field]: event.target.value });
    onRedrawCard();
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Card Text
      </Typography>

      {/* Card Name */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Card Name
        </Typography>
        <TextField
          fullWidth
          size="small"
          value={card.cardName}
          onChange={handleInputChange('cardName')}
          placeholder="Enter card name"
        />
      </Paper>

      {/* Mana Cost */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Mana Cost
        </Typography>
        <TextField
          fullWidth
          size="small"
          value={card.manaCost}
          onChange={handleInputChange('manaCost')}
          placeholder="{W}{U}{B}{R}{G}"
          sx={{ mb: 2 }}
        />
        <Typography variant="body2" gutterBottom>
          Quick Add Symbols:
        </Typography>
        <Grid container spacing={1}>
          {manaSymbols.map((symbol) => (
            <Grid item key={symbol}>
              <Button
                variant="outlined"
                size="small"
                onClick={() => onAddManaSymbol(symbol)}
                sx={{
                  minWidth: '40px',
                  height: '40px',
                  fontWeight: 'bold',
                  color: getSymbolColor(symbol),
                  borderColor: getSymbolColor(symbol),
                  '&:hover': {
                    backgroundColor: getSymbolColor(symbol) + '20',
                    borderColor: getSymbolColor(symbol)
                  }
                }}
              >
                {symbol}
              </Button>
            </Grid>
          ))}
        </Grid>
      </Paper>

      {/* Type Line */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Type Line
        </Typography>
        <TextField
          fullWidth
          size="small"
          value={card.typeLine}
          onChange={handleInputChange('typeLine')}
          placeholder="Creature — Human Wizard"
        />
      </Paper>

      {/* Rules Text */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Rules Text
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={4}
          size="small"
          value={card.rulesText}
          onChange={handleInputChange('rulesText')}
          placeholder="Enter rules text here..."
        />
      </Paper>

      {/* Flavor Text */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Flavor Text
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={3}
          size="small"
          value={card.flavorText}
          onChange={handleInputChange('flavorText')}
          placeholder="Enter flavor text here..."
        />
      </Paper>

      {/* Power/Toughness */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Power/Toughness
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={6}>
            <TextField
              fullWidth
              size="small"
              value={card.power}
              onChange={handleInputChange('power')}
              placeholder="Power"
              label="Power"
            />
          </Grid>
          <Grid item xs={6}>
            <TextField
              fullWidth
              size="small"
              value={card.toughness}
              onChange={handleInputChange('toughness')}
              placeholder="Toughness"
              label="Toughness"
            />
          </Grid>
        </Grid>
      </Paper>
    </Box>
  );
};

function getSymbolColor(symbol: string): string {
  switch (symbol) {
    case 'W': return '#fffbd5';
    case 'U': return '#0e68ab';
    case 'B': return '#150b00';
    case 'R': return '#d3202a';
    case 'G': return '#00733e';
    case 'C': return '#ccc2c0';
    default: return '#666';
  }
}

export default MTGTextTab;