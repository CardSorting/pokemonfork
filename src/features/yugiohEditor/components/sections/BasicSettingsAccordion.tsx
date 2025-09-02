'use client';

import React from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  Checkbox,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography,
} from '@mui/material';
import { ExpandMore as ExpandMoreIcon } from '@mui/icons-material';
import { LanguageConfig, UILanguage, YugiohCardData } from '../../types';

interface BasicSettingsAccordionProps {
  cardData: YugiohCardData;
  updateCardData: (updates: Partial<YugiohCardData>) => void;
  ui: Record<string, UILanguage>;
  cardMeta: Record<string, LanguageConfig>;
}

const BasicSettingsAccordion: React.FC<BasicSettingsAccordionProps> = ({
  cardData,
  updateCardData,
  ui,
  cardMeta,
}) => {
  const currentUi = ui[cardData.uiLang] || ui.en;

  const uiLangOptions = Object.keys(ui).map(key => ({
    value: key,
    label: ui[key]?.name || key,
  }));

  const cardLangOptions = Object.keys(cardMeta).map(key => ({
    value: key,
    label: cardMeta[key]?.name || key,
  }));

  const cardRareOptions = [
    { value: '0', label: 'N' },
    { value: '1', label: 'R' },
    { value: '2', label: 'UR' },
  ];

  return (
    <Accordion defaultExpanded disableGutters>
      <AccordionSummary
        expandIcon={<ExpandMoreIcon />}
        aria-controls="basic-settings-content"
        id="basic-settings-header"
      >
        <Typography fontWeight={700}>Basic Settings</Typography>
      </AccordionSummary>
      <AccordionDetails>
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {/* Language Settings */}
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Language
            </Typography>
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>{currentUi.ui_lang}</InputLabel>
                  <Select
                    value={cardData.uiLang}
                    onChange={e => updateCardData({ uiLang: e.target.value })}
                  >
                    {uiLangOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth size="small">
                  <InputLabel>{currentUi.card_lang}</InputLabel>
                  <Select
                    value={cardData.cardLang}
                    onChange={e => updateCardData({ cardLang: e.target.value })}
                  >
                    {cardLangOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Box>

          {/* Card Name */}
          <TextField
            fullWidth
            label={currentUi.card_name}
            value={cardData.cardTitle}
            onChange={e => updateCardData({ cardTitle: e.target.value })}
          />

          {/* Card Properties */}
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Card Properties
            </Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={cardData.holo}
                      onChange={e => updateCardData({ holo: e.target.checked })}
                    />
                  }
                  label={currentUi.square_foil_stamp}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControl fullWidth>
                  <InputLabel>{currentUi.rarity}</InputLabel>
                  <Select
                    value={cardData.cardRare}
                    onChange={e => updateCardData({ cardRare: e.target.value })}
                  >
                    {cardRareOptions.map(option => (
                      <MenuItem key={option.value} value={option.value}>
                        {option.label}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label={currentUi.title_color}
                  type="color"
                  value={cardData.titleColor}
                  onChange={e => updateCardData({ titleColor: e.target.value })}
                />
              </Grid>
            </Grid>
          </Box>

          {/* YGO Pro Database */}
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Database Integration
            </Typography>
            <FormControlLabel
              control={
                <Checkbox
                  checked={cardData.cardLoadYgoProEnabled}
                  onChange={e =>
                    updateCardData({
                      cardLoadYgoProEnabled: e.target.checked,
                    })
                  }
                />
              }
              label={currentUi.auto_fill_card_data}
              sx={{ mb: 2 }}
            />
            <TextField
              fullWidth
              label={currentUi.card_secret}
              type="number"
              value={cardData.cardKey}
              onChange={e => updateCardData({ cardKey: e.target.value })}
              placeholder={currentUi.plz_input_card_secret}
            />
          </Box>

          {/* Card Image Upload */}
          <Box>
            <Typography variant="subtitle2" gutterBottom>
              Card Artwork
            </Typography>
            <input
              accept="image/*"
              style={{ display: 'none' }}
              id="card-image-upload"
              type="file"
              onChange={(event: React.ChangeEvent<HTMLInputElement>) => {
                const file = event.target.files?.[0];
                if (file) {
                  updateCardData({ cardImg: file });
                }
              }}
            />
            <label htmlFor="card-image-upload">
              <TextField
                fullWidth
                value={cardData.cardImg?.name || ''}
                placeholder={currentUi.upload_image}
                InputProps={{
                  readOnly: true,
                  endAdornment: (
                    <Box
                      component="span"
                      sx={{
                        cursor: 'pointer',
                        px: 1,
                        py: 0.5,
                        borderRadius: 1,
                        bgcolor: 'primary.main',
                        color: 'white',
                        fontSize: '0.875rem',
                      }}
                    >
                      Browse
                    </Box>
                  ),
                }}
                sx={{ cursor: 'pointer' }}
              />
            </label>
          </Box>
        </Box>
      </AccordionDetails>
    </Accordion>
  );
};

export default BasicSettingsAccordion;
