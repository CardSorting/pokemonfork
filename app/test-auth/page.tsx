'use client';

import { useSession } from 'next-auth/react';
import { useEffect, useState } from 'react';
import { Box, Typography, Button, Paper, Divider } from '@mui/material';

export default function TestAuthPage() {
  const { data: session } = useSession();
  const user = session?.user;
  const [authState, setAuthState] = useState<string>('Loading...');
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    if (user === null) {
      setAuthState('Loading...');
    } else if (user) {
      setAuthState('Authenticated');
      setUserData({
        id: user.id,
        email: user.email,
        displayName: user.name,
        username: (user as any).username || 'N/A',
        profileImageUrl: user.profileImageUrl,
      });
    } else {
      setAuthState('Not authenticated');
      setUserData(null);
    }
  }, [user]);

  const handleSignOut = async () => {
    if (user) {
      await user.signOut();
    }
  };

  return (
    <Box sx={{ p: 4, maxWidth: 800, mx: 'auto' }}>
      <Typography variant="h4" gutterBottom>
        Authentication Test Page
      </Typography>
      
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Authentication State
        </Typography>
        <Typography variant="body1" color="primary" sx={{ fontWeight: 'bold' }}>
          {authState}
        </Typography>
      </Paper>

      {userData && (
        <Paper sx={{ p: 3, mb: 3 }}>
          <Typography variant="h6" gutterBottom>
            User Data
          </Typography>
          <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {JSON.stringify(userData, null, 2)}
          </pre>
        </Paper>
      )}

      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>
          Actions
        </Typography>
        <Box sx={{ display: 'flex', gap: 2 }}>
          {user ? (
            <>
              <Button 
                variant="contained" 
                color="primary" 
                href="/handler/sign-in"
              >
                Sign In (New Session)
              </Button>
              <Button 
                variant="outlined" 
                color="secondary" 
                onClick={handleSignOut}
              >
                Sign Out
              </Button>
            </>
          ) : (
            <Button 
              variant="contained" 
              color="primary" 
              href="/handler/sign-in"
            >
              Sign In
            </Button>
          )}
        </Box>
      </Paper>

      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>
          Debug Information
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Stack Auth Configured:</strong> {Boolean(
            process.env.NEXT_PUBLIC_STACK_PROJECT_ID && 
            process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY
          ).toString()}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Project ID:</strong> {process.env.NEXT_PUBLIC_STACK_PROJECT_ID || 'Not set'}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          <strong>Publishable Key:</strong> {process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY ? 'Set' : 'Not set'}
        </Typography>
      </Paper>
    </Box>
  );
}
