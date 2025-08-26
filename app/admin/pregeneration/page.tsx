'use client';

import { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Button, Grid, Chip, Alert, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import RefreshIcon from '@mui/icons-material/Refresh';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import { PACKS } from '@features/booster/packs';

interface SharedPoolStats {
  common: number;
  uncommon: number;
  rare: number;
  total: number;
}

interface PackPoolStats {
  packSlug: string;
  common: number;
  uncommon: number;
  rare: number;
  total: number;
}

interface PreGenStatus {
  isRunning: boolean;
  workerStatus?: {
    isRunning: boolean;
    stopRequested: boolean;
    currentJobs: number;
  };
  sharedPoolStats: SharedPoolStats;
  packPoolStats: PackPoolStats[];
  totalPoolSize: number;
  slotsNeedingGeneration: { common: number; uncommon: number; rare: number };
  packsNeedingGeneration?: Array<{
    packSlug: string;
    slotsNeeded: { common: number; uncommon: number; rare: number };
  }>;
}

export default function PreGenerationAdminPage() {
  const [status, setStatus] = useState<PreGenStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchStatus = async () => {
    try {
      const response = await fetch('/api/pregeneration/status');
      const data = await response.json();
      
      if (data.success) {
        setStatus(data.data);
        setError(null);
      } else {
        setError(data.error || 'Failed to fetch status');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async (action: string) => {
    setActionLoading(action);
    try {
      const response = await fetch('/api/pregeneration/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchStatus();
      } else {
        setError(data.error || 'Action failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCleanup = async () => {
    setActionLoading('cleanup');
    try {
      const response = await fetch('/api/pregeneration/pools?olderThanDays=30', {
        method: 'DELETE',
      });
      
      const data = await response.json();
      if (data.success) {
        await fetchStatus();
        alert(`Cleanup completed: ${data.data.deletedCount} cards removed`);
      } else {
        setError(data.error || 'Cleanup failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  const getPackName = (slug: string) => {
    return PACKS.find(p => p.slug === slug)?.name || slug;
  };

  const getProgressColor = (current: number, target: number = 25) => {
    const percentage = (current / target) * 100;
    if (percentage >= 80) return 'success';
    if (percentage >= 40) return 'warning';
    return 'error';
  };

  if (loading) {
    return (
      <Box sx={{ p: 3 }}>
        <Typography variant="h4" gutterBottom>
          Pre-Generation Management
        </Typography>
        <LinearProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Pre-Generation Management
      </Typography>
      
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* Control Panel */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Control Panel
          </Typography>
          
          <Grid container spacing={2} alignItems="center">
            <Grid item>
              <Chip
                label={status?.isRunning ? 'Running' : 'Stopped'}
                color={status?.isRunning ? 'success' : 'default'}
                variant="filled"
              />
            </Grid>
            
            <Grid item>
              <Button
                variant="contained"
                startIcon={status?.isRunning ? <StopIcon /> : <PlayArrowIcon />}
                onClick={() => handleAction(status?.isRunning ? 'stop' : 'start')}
                disabled={actionLoading === 'start' || actionLoading === 'stop'}
                color={status?.isRunning ? 'error' : 'primary'}
              >
                {status?.isRunning ? 'Stop' : 'Start'} Pre-Generation
              </Button>
            </Grid>
            
            <Grid item>
              <Button
                variant="outlined"
                startIcon={<RefreshIcon />}
                onClick={() => handleAction('force_fill')}
                disabled={!status?.isRunning || actionLoading === 'force_fill'}
              >
                Force Fill Pools
              </Button>
            </Grid>
            
            <Grid item>
              <Button
                variant="outlined"
                startIcon={<CleaningServicesIcon />}
                onClick={handleCleanup}
                disabled={actionLoading === 'cleanup'}
                color="warning"
              >
                Cleanup Old Cards
              </Button>
            </Grid>
            
            <Grid item>
              <Button
                variant="text"
                startIcon={<RefreshIcon />}
                onClick={fetchStatus}
              >
                Refresh Status
              </Button>
            </Grid>
          </Grid>
          
          {status?.workerStatus && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="body2" color="text.secondary">
                Worker Status: {status.workerStatus.isRunning ? 'Active' : 'Inactive'} | 
                Current Jobs: {status.workerStatus.currentJobs} | 
                Stop Requested: {status.workerStatus.stopRequested ? 'Yes' : 'No'}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Overall Stats */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Total Pool Size</Typography>
              <Typography variant="h3" color="primary">
                {status?.totalPoolSize || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pre-generated cards available
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">Slots Needing Cards</Typography>
              <Typography variant="h3" color="warning.main">
                {status?.slotsNeedingGeneration ? 
                  (status.slotsNeedingGeneration.common + status.slotsNeedingGeneration.uncommon + status.slotsNeedingGeneration.rare) 
                  : 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Cards needed in shared pool
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        
        <Grid item xs={12} md={4}>
          <Card>
            <CardContent>
              <Typography variant="h6">System Status</Typography>
              <Typography variant="h3" color={status?.isRunning ? 'success.main' : 'error.main'}>
                {status?.isRunning ? 'ACTIVE' : 'INACTIVE'}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Pre-generation system
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Shared Pool Statistics */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12}>
          <Card>
            <CardContent>
              <Typography variant="h6" gutterBottom>
                Shared Pool Statistics
              </Typography>
              
              <Grid container spacing={2}>
                <Grid item xs={12} md={3}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h4" color="primary">
                        {status?.sharedPoolStats?.common || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Common Cards
                      </Typography>
                      <Typography variant="caption" display="block">
                        Target: 100 | Threshold: 20
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={3}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h4" color="secondary">
                        {status?.sharedPoolStats?.uncommon || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Uncommon Cards
                      </Typography>
                      <Typography variant="caption" display="block">
                        Target: 50 | Threshold: 10
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={3}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h4" color="warning.main">
                        {status?.sharedPoolStats?.rare || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Rare Cards
                      </Typography>
                      <Typography variant="caption" display="block">
                        Target: 25 | Threshold: 5
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
                
                <Grid item xs={12} md={3}>
                  <Card variant="outlined">
                    <CardContent>
                      <Typography variant="h4" color="success.main">
                        {status?.sharedPoolStats?.total || 0}
                      </Typography>
                      <Typography variant="body2" color="text.secondary">
                        Total Available
                      </Typography>
                      <Typography variant="caption" display="block">
                        Ready for any pack
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
              
              {status?.slotsNeedingGeneration && (
                <Box sx={{ mt: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Cards Needed for Shared Pool:
                  </Typography>
                  <Typography variant="body2">
                    {status.slotsNeedingGeneration.common > 0 && `${status.slotsNeedingGeneration.common} common`}
                    {status.slotsNeedingGeneration.common > 0 && status.slotsNeedingGeneration.uncommon > 0 && ', '}
                    {status.slotsNeedingGeneration.uncommon > 0 && `${status.slotsNeedingGeneration.uncommon} uncommon`}
                    {(status.slotsNeedingGeneration.common > 0 || status.slotsNeedingGeneration.uncommon > 0) && status.slotsNeedingGeneration.rare > 0 && ', '}
                    {status.slotsNeedingGeneration.rare > 0 && `${status.slotsNeedingGeneration.rare} rare`}
                    {status.slotsNeedingGeneration.common === 0 && status.slotsNeedingGeneration.uncommon === 0 && status.slotsNeedingGeneration.rare === 0 && 'None - pool is sufficient'}
                  </Typography>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Pack Distribution Table (Legacy View) */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Pack Distribution (From Shared Pool)
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            This shows how cards from the shared pool are currently distributed across packs when drawn.
          </Typography>
          
          <TableContainer component={Paper} variant="outlined">
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>Pack</TableCell>
                  <TableCell align="right">Common</TableCell>
                  <TableCell align="right">Uncommon</TableCell>
                  <TableCell align="right">Rare</TableCell>
                  <TableCell align="right">Total</TableCell>
                  <TableCell>Note</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {status?.packPoolStats?.map((pack) => (
                  <TableRow key={pack.packSlug}>
                    <TableCell component="th" scope="row">
                      {getPackName(pack.packSlug)}
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={pack.common}
                        size="small"
                        color="default"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={pack.uncommon}
                        size="small"
                        color="default"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={pack.rare}
                        size="small"
                        color="default"
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell align="right">
                      <strong>{pack.total}</strong>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label="From Shared Pool"
                        color="info"
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </CardContent>
      </Card>
    </Box>
  );
}