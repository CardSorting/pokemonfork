'use client';

import { useState, useEffect } from 'react';
import { Box, Typography, Card, CardContent, Button, Grid, Chip, Alert, LinearProgress, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper } from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import StopIcon from '@mui/icons-material/Stop';
import RefreshIcon from '@mui/icons-material/Refresh';
import CleaningServicesIcon from '@mui/icons-material/CleaningServices';
import { PACKS } from '@features/booster/packs';

interface PoolStats {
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
  poolStats: PoolStats[];
  totalPoolSize: number;
  packsNeedingGeneration: Array<{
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
              <Typography variant="h6">Packs Needing Cards</Typography>
              <Typography variant="h3" color="warning.main">
                {status?.packsNeedingGeneration?.length || 0}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Packs below threshold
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

      {/* Pool Statistics Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Pool Statistics by Pack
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
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {status?.poolStats?.map((pack) => {
                  const needsGeneration = status.packsNeedingGeneration?.find(
                    p => p.packSlug === pack.packSlug
                  );
                  
                  return (
                    <TableRow key={pack.packSlug}>
                      <TableCell component="th" scope="row">
                        {getPackName(pack.packSlug)}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={pack.common}
                          size="small"
                          color={getProgressColor(pack.common, 100)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={pack.uncommon}
                          size="small"
                          color={getProgressColor(pack.uncommon, 50)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          label={pack.rare}
                          size="small"
                          color={getProgressColor(pack.rare, 25)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell align="right">
                        <strong>{pack.total}</strong>
                      </TableCell>
                      <TableCell>
                        {needsGeneration ? (
                          <Chip
                            label="Needs Generation"
                            color="warning"
                            size="small"
                          />
                        ) : (
                          <Chip
                            label="Sufficient"
                            color="success"
                            size="small"
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
          
          {status?.packsNeedingGeneration && status.packsNeedingGeneration.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="subtitle2" gutterBottom>
                Cards Needed:
              </Typography>
              {status.packsNeedingGeneration.map((pack) => (
                <Box key={pack.packSlug} sx={{ mb: 1 }}>
                  <Typography variant="body2">
                    <strong>{getPackName(pack.packSlug)}:</strong>{' '}
                    {pack.slotsNeeded.common > 0 && `${pack.slotsNeeded.common} common`}
                    {pack.slotsNeeded.common > 0 && pack.slotsNeeded.uncommon > 0 && ', '}
                    {pack.slotsNeeded.uncommon > 0 && `${pack.slotsNeeded.uncommon} uncommon`}
                    {(pack.slotsNeeded.common > 0 || pack.slotsNeeded.uncommon > 0) && pack.slotsNeeded.rare > 0 && ', '}
                    {pack.slotsNeeded.rare > 0 && `${pack.slotsNeeded.rare} rare`}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
}