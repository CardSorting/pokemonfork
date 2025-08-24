'use client';

import { useEffect, useState } from 'react';
import { signIn, getProviders, getSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Container, 
  Paper, 
  Typography, 
  Button, 
  Box, 
  Stack,
  Alert,
  CircularProgress
} from '@mui/material';
import GoogleIcon from '@mui/icons-material/Google';

interface Provider {
  id: string;
  name: string;
  type: string;
}

export default function SignInPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [providers, setProviders] = useState<Record<string, Provider> | null>(null);
  const [loading, setLoading] = useState(true);
  const [signInLoading, setSignInLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const callbackUrl = searchParams?.get('callbackUrl') || '/';
  const errorParam = searchParams?.get('error');

  useEffect(() => {
    // Check if user is already signed in
    getSession().then(session => {
      if (session) {
        router.push(callbackUrl);
        return;
      }
    });

    // Get available providers
    getProviders().then(providers => {
      setProviders(providers);
      setLoading(false);
    }).catch(err => {
      console.error('Error getting providers:', err);
      setError('Unable to load sign-in options. Please refresh the page.');
      setLoading(false);
    });

    // Handle error parameter
    if (errorParam) {
      switch (errorParam) {
        case 'OAuthSignin':
        case 'OAuthCallback':
        case 'OAuthCreateAccount':
        case 'EmailCreateAccount':
        case 'Callback':
          setError('There was an error signing in. Please try again.');
          break;
        case 'OAuthAccountNotLinked':
          setError('This account is already linked to another sign-in method.');
          break;
        case 'EmailSignin':
          setError('Check your email for a sign-in link.');
          break;
        case 'CredentialsSignin':
          setError('Sign in failed. Check the details you provided are correct.');
          break;
        case 'SessionRequired':
          setError('Please sign in to access this page.');
          break;
        case 'Configuration':
          setError('There is a problem with the server configuration. Please contact support.');
          break;
        case 'AccessDenied':
          setError('Access denied. Please try signing in again.');
          break;
        case 'Verification':
          setError('The verification token has expired or has already been used.');
          break;
        default:
          setError('An error occurred during sign in. Please try again.');
      }
    }
  }, [router, callbackUrl, errorParam]);

  const handleSignIn = async (providerId: string) => {
    try {
      setSignInLoading(providerId);
      setError(null);
      
      const result = await signIn(providerId, { 
        callbackUrl,
        redirect: false 
      });
      
      if (result?.error) {
        console.error('Sign in error:', result.error);
        if (result.error === 'OAuthSignin' || result.error === 'OAuthCallback') {
          setError('Authentication service error. Please try again.');
        } else {
          setError('Sign in failed. Please try again.');
        }
      } else if (result?.url) {
        // Redirect to the callback URL
        window.location.href = result.url;
      }
    } catch (error) {
      console.error('Sign in error:', error);
      setError('An error occurred during sign in. Please try again.');
    } finally {
      setSignInLoading(null);
    }
  };

  const getProviderIcon = (providerId: string) => {
    switch (providerId.toLowerCase()) {
      case 'google':
        return <GoogleIcon />;
      default:
        return null;
    }
  };

  const getProviderColor = (providerId: string) => {
    switch (providerId.toLowerCase()) {
      case 'google':
        return '#4285F4';
      default:
        return 'primary';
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
          <Typography variant="h4" component="h1" fontWeight={700} textAlign="center">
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

          <Stack spacing={2} sx={{ width: '100%', maxWidth: 300 }}>
            {providers && Object.values(providers).map((provider) => (
              <Button
                key={provider.id}
                variant="outlined"
                size="large"
                startIcon={getProviderIcon(provider.id)}
                onClick={() => handleSignIn(provider.id)}
                disabled={signInLoading !== null}
                sx={{
                  py: 1.5,
                  borderColor: getProviderColor(provider.id),
                  color: getProviderColor(provider.id),
                  '&:hover': {
                    borderColor: getProviderColor(provider.id),
                    backgroundColor: `${getProviderColor(provider.id)}08`,
                  },
                  position: 'relative',
                }}
              >
                {signInLoading === provider.id ? (
                  <CircularProgress size={20} />
                ) : (
                  `Continue with ${provider.name}`
                )}
              </Button>
            ))}
          </Stack>

          <Typography variant="body2" color="text.secondary" textAlign="center" sx={{ mt: 2 }}>
            By signing in, you agree to our Terms of Service and Privacy Policy.
          </Typography>
        </Stack>
      </Paper>
    </Container>
  );
}