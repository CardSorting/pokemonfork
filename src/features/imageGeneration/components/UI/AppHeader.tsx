import React from 'react';
import { Avatar, Box, Paper, Stack, Typography } from '@mui/material';
import { Palette } from '@mui/icons-material';

export const AppHeader: React.FC = () => {
  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: 0,
        background: 'rgba(255, 255, 255, 0.95)',
        backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.2)',
        position: 'relative',
        zIndex: 1,
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        alignItems="center"
        justifyContent="center"
      >
        <Avatar
          sx={{
            bgcolor: 'primary.main',
            background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
            width: 48,
            height: 48,
          }}
        >
          <Palette />
        </Avatar>
        <Box textAlign="center">
          <Typography
            variant="h4"
            component="h1"
            sx={{
              fontWeight: 700,
              background: 'linear-gradient(45deg, #1976d2, #9c27b0)',
              backgroundClip: 'text',
              textFillColor: 'transparent',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              letterSpacing: '-0.02em',
            }}
          >
            AI Image Studio
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Powered by Google&apos;s Gemini 2.5 Flash
          </Typography>
        </Box>
      </Stack>
    </Paper>
  );
};
