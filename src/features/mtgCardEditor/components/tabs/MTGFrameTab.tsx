'use client';

import React, { useState } from 'react';
import { 
  Box, 
  Typography, 
  Select, 
  MenuItem, 
  Button, 
  FormControlLabel, 
  Checkbox, 
  TextField,
  FormControl,
  InputLabel,
  Grid,
  Paper,
  IconButton
} from '@mui/material';
import { Delete as DeleteIcon, Edit as EditIcon } from '@mui/icons-material';
import { MTGCard, MTGCanvasSettings, MTGFrame } from '../../types';

interface MTGFrameTabProps {
  card: MTGCard;
  settings: MTGCanvasSettings;
  selectedFrameIndex: number;
  selectedMaskIndex: number;
  onUpdateCard: (updates: Partial<MTGCard>) => void;
  onUpdateSettings: (updates: Partial<MTGCanvasSettings>) => void;
  onSetSelectedFrameIndex: (index: number) => void;
  onSetSelectedMaskIndex: (index: number) => void;
  onAddFrame: (frame: Omit<MTGFrame, 'id'>) => void;
  onUpdateFrame: (frameId: string, updates: Partial<MTGFrame>) => void;
  onRemoveFrame: (frameId: string) => void;
  onReorderFrames: (fromIndex: number, toIndex: number) => void;
  onRedrawCard: () => void;
}

const frameGroups = [
  { value: 'Standard-3', label: 'Regular' },
  { value: 'Token-2', label: 'Tokens' },
  { value: 'Saga-1', label: 'Sagas' },
  { value: 'Planeswalker', label: 'Planeswalkers' },
  { value: 'Modal-1', label: 'Modal DFC\'s' },
  { value: 'DFC', label: 'Transform' },
  { value: 'Showcase-5', label: 'Showcase Frames' },
  { value: 'UniversesBeyond', label: 'Universes Beyond' },
  { value: 'Promo-2', label: 'Promos (Tall Art)' },
  { value: 'Textless-4', label: 'Textless/Fullart' },
  { value: 'Custom', label: 'Custom' },
  { value: 'Misc-2', label: 'Old/Misc' },
  { value: 'Accurate', label: 'Accurate Frames' },
  { value: 'Margin', label: '1/8th Inch Margin' },
  { value: 'FleshAndBlood', label: 'Flesh and Blood' }
];

const sampleFrames = [
  { id: 'white', name: 'White Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameW.png' },
  { id: 'blue', name: 'Blue Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameU.png' },
  { id: 'black', name: 'Black Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameB.png' },
  { id: 'red', name: 'Red Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameR.png' },
  { id: 'green', name: 'Green Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameG.png' },
  { id: 'artifact', name: 'Artifact Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameA.png' },
  { id: 'multicolor', name: 'Multicolor Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameM.png' },
  { id: 'land', name: 'Land Frame', src: '/assets/mtg/images/frames/m15/regular/m15FrameL.png' }
];

const sampleMasks = [
  { id: 'full', name: 'Full Card', src: '/assets/mtg/images/frames/m15/regular/m15MaskFrame.png' },
  { id: 'right', name: 'Right Half', src: '/assets/mtg/images/frames/maskRightHalf.png' },
  { id: 'left', name: 'Left Half', src: '/assets/mtg/images/frames/maskLeftHalf.png' },
  { id: 'middle', name: 'Middle Third', src: '/assets/mtg/images/frames/maskMiddleThird.png' }
];

const MTGFrameTab: React.FC<MTGFrameTabProps> = ({
  card,
  settings,
  selectedFrameIndex,
  selectedMaskIndex,
  onUpdateCard,
  onUpdateSettings,
  onSetSelectedFrameIndex,
  onSetSelectedMaskIndex,
  onAddFrame,
  onUpdateFrame,
  onRemoveFrame,
  onRedrawCard
}) => {
  const [selectedFrameGroup, setSelectedFrameGroup] = useState('');
  const [selectedFramePack, setSelectedFramePack] = useState('');
  const [frameSearch, setFrameSearch] = useState('');
  const [customFrameUrl, setCustomFrameUrl] = useState('');

  const handleAddFrame = () => {
    if (selectedFrameIndex < sampleFrames.length && selectedMaskIndex < sampleMasks.length) {
      const selectedFrame = sampleFrames[selectedFrameIndex];
      const selectedMask = sampleMasks[selectedMaskIndex];
      
      onAddFrame({
        src: selectedFrame.src,
        name: selectedFrame.name,
        masks: [{ src: selectedMask.src, name: selectedMask.name }],
        x: 0,
        y: 0,
        width: card.width,
        height: card.height,
        opacity: 100,
        erase: false,
        alpha: false,
        hsl: { hue: 0, saturation: 0, lightness: 0 }
      });
    }
  };

  const handleAddCustomFrame = () => {
    if (customFrameUrl.trim()) {
      onAddFrame({
        src: customFrameUrl.trim(),
        name: 'Custom Frame',
        masks: [],
        x: 0,
        y: 0,
        width: card.width,
        height: card.height,
        opacity: 100,
        erase: false,
        alpha: false,
        hsl: { hue: 0, saturation: 0, lightness: 0 }
      });
      setCustomFrameUrl('');
    }
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          onAddFrame({
            src: e.target.result as string,
            name: file.name,
            masks: [],
            x: 0,
            y: 0,
            width: card.width,
            height: card.height,
            opacity: 100,
            erase: false,
            alpha: false,
            hsl: { hue: 0, saturation: 0, lightness: 0 }
          });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Frame Selection
      </Typography>

      {/* Frame Group Selection */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Select Frame Group and Pack
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Frame Group</InputLabel>
              <Select
                value={selectedFrameGroup}
                label="Frame Group"
                onChange={(e) => setSelectedFrameGroup(e.target.value)}
              >
                {frameGroups.map((group) => (
                  <MenuItem key={group.value} value={group.value}>
                    {group.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6}>
            <FormControl fullWidth size="small">
              <InputLabel>Frame Pack</InputLabel>
              <Select
                value={selectedFramePack}
                label="Frame Pack"
                onChange={(e) => setSelectedFramePack(e.target.value)}
              >
                <MenuItem value="pack1">Pack 1</MenuItem>
                <MenuItem value="pack2">Pack 2</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <TextField
              fullWidth
              size="small"
              label="Search Frames"
              value={frameSearch}
              onChange={(e) => setFrameSearch(e.target.value)}
              placeholder="Search frames..."
            />
          </Grid>
          <Grid item xs={12}>
            <Button variant="contained" size="small">
              Load Frame Version
            </Button>
          </Grid>
        </Grid>

        <FormControlLabel
          control={
            <Checkbox
              checked={settings.autoLoadFrameVersion}
              onChange={(e) => onUpdateSettings({ autoLoadFrameVersion: e.target.checked })}
            />
          }
          label="Auto load Frame Version"
          sx={{ mt: 1 }}
        />
      </Paper>

      {/* Frame Selection */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Select Frame and Mask
        </Typography>
        
        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" gutterBottom>Frames:</Typography>
          <Grid container spacing={1}>
            {sampleFrames.map((frame, index) => (
              <Grid item xs={4} sm={3} key={frame.id}>
                <Box
                  sx={{
                    border: selectedFrameIndex === index ? 2 : 1,
                    borderColor: selectedFrameIndex === index ? 'primary.main' : 'grey.300',
                    borderRadius: 1,
                    p: 1,
                    cursor: 'pointer',
                    '&:hover': { borderColor: 'primary.light' }
                  }}
                  onClick={() => onSetSelectedFrameIndex(index)}
                >
                  <img
                    src={frame.src}
                    alt={frame.name}
                    style={{ width: '100%', height: '60px', objectFit: 'cover' }}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = '/assets/mtg/blank.png';
                    }}
                  />
                  <Typography variant="caption" sx={{ fontSize: '0.7rem' }}>
                    {frame.name}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        <Box sx={{ mb: 2 }}>
          <Typography variant="body2" gutterBottom>Masks:</Typography>
          <Grid container spacing={1}>
            {sampleMasks.map((mask, index) => (
              <Grid item xs={6} sm={4} key={mask.id}>
                <Box
                  sx={{
                    border: selectedMaskIndex === index ? 2 : 1,
                    borderColor: selectedMaskIndex === index ? 'primary.main' : 'grey.300',
                    borderRadius: 1,
                    p: 1,
                    cursor: 'pointer',
                    '&:hover': { borderColor: 'primary.light' }
                  }}
                  onClick={() => onSetSelectedMaskIndex(index)}
                >
                  <Typography variant="caption">
                    {mask.name}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Box>

        <Grid container spacing={2}>
          <Grid item xs={6}>
            <Button
              variant="contained"
              fullWidth
              size="small"
              onClick={handleAddFrame}
            >
              Add Frame to Card
            </Button>
          </Grid>
          <Grid item xs={6}>
            <Button
              variant="outlined"
              fullWidth
              size="small"
              onClick={handleAddFrame}
            >
              Add to Right Half
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Frame List */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Frame Layers
        </Typography>
        {card.frames.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No frames added yet
          </Typography>
        ) : (
          card.frames.map((frame, index) => (
            <Box
              key={frame.id}
              sx={{
                display: 'flex',
                alignItems: 'center',
                p: 1,
                mb: 1,
                border: 1,
                borderColor: 'grey.300',
                borderRadius: 1
              }}
            >
              <img
                src={frame.src}
                alt={frame.name}
                style={{ width: '40px', height: '40px', objectFit: 'cover', marginRight: '8px' }}
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/assets/mtg/blank.png';
                }}
              />
              <Box sx={{ flexGrow: 1 }}>
                <Typography variant="body2">{frame.name}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Opacity: {frame.opacity}%
                </Typography>
              </Box>
              <IconButton
                size="small"
                onClick={() => {/* TODO: Open frame editor */}}
              >
                <EditIcon fontSize="small" />
              </IconButton>
              <IconButton
                size="small"
                onClick={() => onRemoveFrame(frame.id)}
                color="error"
              >
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
          ))
        )}
      </Paper>

      {/* Custom Frame Upload */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Upload Custom Frame
        </Typography>
        <Grid container spacing={2}>
          <Grid item xs={12}>
            <TextField
              fullWidth
              size="small"
              label="Frame URL"
              value={customFrameUrl}
              onChange={(e) => setCustomFrameUrl(e.target.value)}
              placeholder="https://example.com/frame.png"
            />
          </Grid>
          <Grid item xs={6}>
            <Button
              variant="outlined"
              fullWidth
              size="small"
              onClick={handleAddCustomFrame}
            >
              Add from URL
            </Button>
          </Grid>
          <Grid item xs={6}>
            <Button
              variant="outlined"
              component="label"
              fullWidth
              size="small"
            >
              Upload File
              <input
                type="file"
                hidden
                accept=".png,.jpg,.jpeg,.bmp,.svg"
                onChange={handleFileUpload}
              />
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Settings */}
      <Paper sx={{ p: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          Display Settings
        </Typography>
        <FormControlLabel
          control={
            <Checkbox
              checked={settings.roundedCorners}
              onChange={(e) => {
                onUpdateSettings({ roundedCorners: e.target.checked });
                onRedrawCard();
              }}
            />
          }
          label="Rounded Corners (When Downloaded)"
        />
        <br />
        <FormControlLabel
          control={
            <Checkbox
              checked={settings.showGuidelines}
              onChange={(e) => {
                onUpdateSettings({ showGuidelines: e.target.checked });
                onRedrawCard();
              }}
            />
          }
          label="Show Guidelines"
        />
        <br />
        <FormControlLabel
          control={
            <Checkbox
              checked={settings.highlightTransparencies}
              onChange={(e) => {
                onUpdateSettings({ highlightTransparencies: e.target.checked });
                onRedrawCard();
              }}
            />
          }
          label="Highlight Transparencies"
        />
      </Paper>
    </Box>
  );
};

export default MTGFrameTab;