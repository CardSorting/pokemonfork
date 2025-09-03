'use client';

import React, { useState, useRef } from 'react';
import { Box, Tabs, Tab, Paper, Grid } from '@mui/material';
import { useMTGCard } from '../hooks/useMTGCard';
import MTGCardCanvas, { MTGCardCanvasRef } from './MTGCardCanvas';
import MTGFrameTab from './tabs/MTGFrameTab';
import MTGTextTab from './tabs/MTGTextTab';
import MTGArtTab from './tabs/MTGArtTab';
import MTGSetSymbolTab from './tabs/MTGSetSymbolTab';
import MTGWatermarkTab from './tabs/MTGWatermarkTab';
import MTGCollectorTab from './tabs/MTGCollectorTab';
import MTGImportSaveTab from './tabs/MTGImportSaveTab';

interface TabPanelProps {
  children?: React.ReactNode;
  index: number;
  value: number;
}

function TabPanel({ children, value, index, ...other }: TabPanelProps) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`mtg-tabpanel-${index}`}
      aria-labelledby={`mtg-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  );
}

const MTGCardEditor: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const canvasRef = useRef<MTGCardCanvasRef>(null);
  
  const {
    card,
    settings,
    selectedFrameIndex,
    selectedMaskIndex,
    updateCard,
    updateSettings,
    setSelectedFrameIndex,
    setSelectedMaskIndex,
    addFrame,
    updateFrame,
    removeFrame,
    reorderFrames,
    addManaSymbol,
    resetCard,
    exportCard
  } = useMTGCard();

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue);
  };

  const handleExportCard = () => {
    if (canvasRef.current) {
      const dataUrl = canvasRef.current.exportImage();
      if (dataUrl) {
        const link = document.createElement('a');
        link.download = `${card.cardName || 'mtg-card'}.png`;
        link.href = dataUrl;
        link.click();
      }
    }
  };

  const redrawCard = () => {
    if (canvasRef.current) {
      canvasRef.current.redraw();
    }
  };

  return (
    <Box sx={{ width: '100%', height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}>
        <Tabs 
          value={activeTab} 
          onChange={handleTabChange} 
          variant="scrollable"
          scrollButtons="auto"
          sx={{ minHeight: 48 }}
        >
          <Tab label="Frame" />
          <Tab label="Text" />
          <Tab label="Art" />
          <Tab label="Set Symbol" />
          <Tab label="Watermark" />
          <Tab label="Collector" />
          <Tab label="Import/Save" />
        </Tabs>
      </Box>

      <Box sx={{ flexGrow: 1, display: 'flex', overflow: 'hidden' }}>
        <Grid container sx={{ height: '100%' }}>
          <Grid item xs={12} md={6} lg={8}>
            <Box sx={{ p: 2, height: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <MTGCardCanvas
                ref={canvasRef}
                card={card}
                settings={settings}
              />
            </Box>
          </Grid>
          
          <Grid item xs={12} md={6} lg={4}>
            <Paper sx={{ height: '100%', overflow: 'auto' }}>
              <TabPanel value={activeTab} index={0}>
                <MTGFrameTab
                  card={card}
                  settings={settings}
                  selectedFrameIndex={selectedFrameIndex}
                  selectedMaskIndex={selectedMaskIndex}
                  onUpdateCard={updateCard}
                  onUpdateSettings={updateSettings}
                  onSetSelectedFrameIndex={setSelectedFrameIndex}
                  onSetSelectedMaskIndex={setSelectedMaskIndex}
                  onAddFrame={addFrame}
                  onUpdateFrame={updateFrame}
                  onRemoveFrame={removeFrame}
                  onReorderFrames={reorderFrames}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={1}>
                <MTGTextTab
                  card={card}
                  onUpdateCard={updateCard}
                  onAddManaSymbol={addManaSymbol}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={2}>
                <MTGArtTab
                  card={card}
                  onUpdateCard={updateCard}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={3}>
                <MTGSetSymbolTab
                  card={card}
                  onUpdateCard={updateCard}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={4}>
                <MTGWatermarkTab
                  card={card}
                  onUpdateCard={updateCard}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={5}>
                <MTGCollectorTab
                  card={card}
                  onUpdateCard={updateCard}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
              
              <TabPanel value={activeTab} index={6}>
                <MTGImportSaveTab
                  card={card}
                  onUpdateCard={updateCard}
                  onResetCard={resetCard}
                  onExportCard={handleExportCard}
                  onRedrawCard={redrawCard}
                />
              </TabPanel>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Box>
  );
};

export default MTGCardEditor;