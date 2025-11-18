'use client';

import { useEffect, useState } from 'react';
import { getSession, signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Container,
  Link as MuiLink,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import Link from 'next/link';

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [signInLoading, setSignInLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const errorParam = searchParams?.get('error');

  useEffect(() => {
    // Check if user is already signed in
    getSession().then(session => {
      if (session) {
        router.push(callbackUrl);
        return;
      }
      setLoading(false);
    });

    // Handle error parameter
    if (errorParam) {
      switch (errorParam) {
        case 'CredentialsSignin':
          setError(
            'Sign in failed. Check the details you provided are correct.',
          );
          break;
        case 'SessionRequired':
          setError('Please sign in to access this page.');
          break;
        case 'Configuration':
          setError(
            'There is a problem with the server configuration. Please contact support.',
          );
          break;
        case 'AccessDenied':
          setError('Access denied. Please try signing in again.');
          break;
        default:
          setError('An error occurred during sign in. Please try again.');
      }
    }
  }, [router, callbackUrl, errorParam]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSignInLoading(true);
      setError(null);

      const result = await signIn('credentials', {
        email,
        password,
        callbackUrl,
        redirect: false,
      });

      if (result?.error) {
        console.error('Sign in error:', result.error);
        setError('Sign in failed. Check the details you provided are correct.');
      } else if (result?.ok) {
        // Redirect to the callback URL
        router.push(callbackUrl);
      }
    } catch (error) {
      console.error('Sign in error:', error);
      setError('An error occurred during sign in. Please try again.');
    } finally {
      setSignInLoading(false);
    }
  };

  if (loading) {
    return (
      <Container maxWidth="sm" sx={{ py: 8 }}>
        <Box display="flex" justifyContent="center">
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Paper elevation={3} sx={{ p: 4, borderRadius: 2 }}>
        <Stack spacing={3} alignItems="center">
          <Typography
            variant="h4"
            component="h1"
            fontWeight={700}
            textAlign="center"
          >
            Sign In
          </Typography>

          <Typography variant="body1" color="text.secondary" textAlign="center">
            Welcome back! Please sign in to your account.
          </Typography>

          {error && (
            <Alert severity="error" sx={{ width: '100%' }}>
              {error}
            </Alert>
          )}

          <Box
            component="form"
            onSubmit={handleSignIn}
            sx={{ width: '100%', maxWidth: 400 }}
          >
            <Stack spacing={2}>
              <TextField
                label="Email"
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                fullWidth
                autoComplete="email"
              />
              <TextField
                label="Password"
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                fullWidth
                autoComplete="current-password"
              />
              <Button
                type="submit"
                variant="contained"
                size="large"
                disabled={signInLoading}
                fullWidth
                sx={{ py: 1.5 }}
              >
                {signInLoading ? <CircularProgress size={20} /> : 'Sign In'}
              </Button>
            </Stack>
          </Box>

          <Typography variant="body2" color="text.secondary" textAlign="center">
            Don't have an account?{' '}
            <MuiLink
              component={Link}
              href="/signup"
              sx={{ textDecoration: 'none' }}
            >
              Sign up
            </MuiLink>
          </Typography>

          <Typography
            variant="body2"
            color="text.secondary"
            textAlign="center"
            sx={{ mt: 2 }}
          >
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}
