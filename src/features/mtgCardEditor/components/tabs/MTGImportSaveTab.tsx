'use client';

import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Button, 
  TextField,
  Grid,
  Paper,
  Alert,
  Divider
} from '@mui/material';
import { 
  Download as DownloadIcon,
  Upload as UploadIcon,
  Save as SaveIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { MTGCard } from '../../types';

interface MTGImportSaveTabProps {
  card: MTGCard;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onResetCard: () => void;
  onExportCard: () => void;
  onRedrawCard: () => void;
}

const MTGImportSaveTab: React.FC<MTGImportSaveTabProps> = ({
  card,
  onUpdateCard,
  onResetCard,
  onExportCard,
  onRedrawCard
}) => {
  const [importData, setImportData] = useState('');
  const [exportData, setExportData] = useState('');
  const [notification, setNotification] = useState<{ type: 'success' | 'error' | 'info', message: string } | null>(null);

  const handleSaveCard = () => {
    try {
      const cardData = JSON.stringify(card, null, 2);
      setExportData(cardData);
      
      // Save to localStorage
      const savedCards = JSON.parse(localStorage.getItem('mtgCardEditor_savedCards') || '[]');
      const cardWithTimestamp = {
        ...card,
        savedAt: new Date().toISOString(),
        id: card.cardName || `Card_${Date.now()}`
      };
      savedCards.push(cardWithTimestamp);
      localStorage.setItem('mtgCardEditor_savedCards', JSON.stringify(savedCards));
      
      setNotification({ type: 'success', message: 'Card saved successfully!' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      setNotification({ type: 'error', message: 'Failed to save card' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleLoadCard = () => {
    try {
      if (!importData.trim()) {
        setNotification({ type: 'error', message: 'Please enter card data to import' });
        setTimeout(() => setNotification(null), 3000);
        return;
      }

      const cardData = JSON.parse(importData);
      
      // Validate the card data structure
      if (!cardData || typeof cardData !== 'object') {
        throw new Error('Invalid card data format');
      }

      onUpdateCard(cardData);
      onRedrawCard();
      setImportData('');
      setNotification({ type: 'success', message: 'Card loaded successfully!' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      setNotification({ type: 'error', message: 'Failed to load card - invalid format' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleExportToFile = () => {
    try {
      const cardData = JSON.stringify(card, null, 2);
      const blob = new Blob([cardData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${card.cardName || 'mtg-card'}.json`;
      link.click();
      URL.revokeObjectURL(url);
      
      setNotification({ type: 'success', message: 'Card data exported to file!' });
      setTimeout(() => setNotification(null), 3000);
    } catch (error) {
      setNotification({ type: 'error', message: 'Failed to export card data' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  const handleImportFromFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          if (e.target?.result) {
            const cardData = JSON.parse(e.target.result as string);
            onUpdateCard(cardData);
            onRedrawCard();
            setNotification({ type: 'success', message: 'Card imported from file successfully!' });
            setTimeout(() => setNotification(null), 3000);
          }
        } catch (error) {
          setNotification({ type: 'error', message: 'Failed to import card - invalid file format' });
          setTimeout(() => setNotification(null), 3000);
        }
      };
      reader.readAsText(file);
    }
  };

  const getSavedCards = () => {
    try {
      return JSON.parse(localStorage.getItem('mtgCardEditor_savedCards') || '[]');
    } catch {
      return [];
    }
  };

  const handleLoadSavedCard = (savedCard: any) => {
    onUpdateCard(savedCard);
    onRedrawCard();
    setNotification({ type: 'success', message: `Loaded "${savedCard.cardName || 'Unnamed Card'}"` });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleResetCard = () => {
    if (window.confirm('Are you sure you want to reset the card? This will clear all current data.')) {
      onResetCard();
      setNotification({ type: 'info', message: 'Card reset successfully' });
      setTimeout(() => setNotification(null), 3000);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Import/Save
      </Typography>

      {notification && (
        <Alert severity={notification.type} sx={{ mb: 2 }}>
          {notification.message}
        </Alert>
      )}

      {/* Export Options */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Export Card
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<DownloadIcon />}
              onClick={onExportCard}
              size="small"
            >
              Export as Image
            </Button>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Button
              variant="outlined"
              fullWidth
              startIcon={<SaveIcon />}
              onClick={handleExportToFile}
              size="small"
            >
              Export as JSON
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Save/Load Local */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Save & Load
        </Typography>
        
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <Button
              variant="contained"
              fullWidth
              startIcon={<SaveIcon />}
              onClick={handleSaveCard}
              size="small"
            >
              Save Card
            </Button>
          </Grid>
          <Grid item xs={12} sm={6}>
            <Button
              variant="outlined"
              component="label"
              fullWidth
              startIcon={<UploadIcon />}
              size="small"
            >
              Load from File
              <input
                type="file"
                hidden
                accept=".json"
                onChange={handleImportFromFile}
              />
            </Button>
          </Grid>
        </Grid>

        <Divider sx={{ my: 2 }} />

        {/* Manual Import/Export */}
        <Typography variant="body2" gutterBottom>
          Import Card Data:
        </Typography>
        <TextField
          fullWidth
          multiline
          rows={4}
          size="small"
          value={importData}
          onChange={(e) => setImportData(e.target.value)}
          placeholder="Paste card JSON data here..."
          sx={{ mb: 2 }}
        />
        <Button
          variant="outlined"
          fullWidth
          onClick={handleLoadCard}
          size="small"
          sx={{ mb: 2 }}
        >
          Load Card Data
        </Button>

        {exportData && (
          <>
            <Typography variant="body2" gutterBottom>
              Card Data (copy to save):
            </Typography>
            <TextField
              fullWidth
              multiline
              rows={6}
              size="small"
              value={exportData}
              InputProps={{ readOnly: true }}
              sx={{ mb: 2 }}
            />
          </>
        )}
      </Paper>

      {/* Saved Cards */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Recently Saved Cards
        </Typography>
        
        {getSavedCards().length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No saved cards yet
          </Typography>
        ) : (
          <Box>
            {getSavedCards().slice(-5).reverse().map((savedCard: any, index: number) => (
              <Box
                key={index}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  p: 1,
                  mb: 1,
                  border: 1,
                  borderColor: 'grey.300',
                  borderRadius: 1
                }}
              >
                <Box>
                  <Typography variant="body2">
                    {savedCard.cardName || 'Unnamed Card'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Saved: {new Date(savedCard.savedAt).toLocaleString()}
                  </Typography>
                </Box>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => handleLoadSavedCard(savedCard)}
                >
                  Load
                </Button>
              </Box>
            ))}
          </Box>
        )}
      </Paper>

      {/* Reset */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Reset Card
        </Typography>
        <Button
          variant="outlined"
          color="warning"
          fullWidth
          startIcon={<RefreshIcon />}
          onClick={handleResetCard}
          size="small"
        >
          Reset to Blank Card
        </Button>
        
        <Box sx={{ mt: 2, p: 2, backgroundColor: '#fff3cd', borderRadius: 1 }}>
          <Typography variant="body2" color="text.secondary">
            <strong>Tip:</strong> Save your work before resetting! Use the export options 
            above to download your card as an image or save the data for later editing.
          </Typography>
        </Box>
      </Paper>
    </Box>
  );
};

export default MTGImportSaveTab;