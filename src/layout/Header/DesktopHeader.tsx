'use client';

import {
  Avatar,
  Box,
  Button,
  Chip,
  Menu,
  MenuItem,
  Stack,
  Typography,
} from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC, useEffect, useMemo, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { NavItems } from './styles';
import NotificationBell from '../../components/NotificationBell';

const AuthenticatedDesktopHeader: FC = () => {
  const { data: session } = useSession();
  const user = session?.user;
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [username, setUsername] = useState<string | null>(null);
  const open = Boolean(anchorEl);

  const handleAvatarClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const handleSignOut = async () => {
    handleClose();
    await signOut();
  };

  // Check if user is admin [[memory:6236774]]
  const isAdmin = useMemo(() => {
    if (!user) return false;
    return (
      user.email === process.env.NEXT_PUBLIC_ADMIN_EMAIL ||
      user.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID
    );
  }, [user]);

  // Load DB username for current user (to avoid fallback to email/displayName)
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!user?.id) return;
        const res = await fetch(
          `/api/users/profile/${encodeURIComponent(user.id)}`,
        );
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setUsername(data?.data?.username ?? null);
      } catch {
        if (active) setUsername(null);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [user?.id]);

  return (
    <>
      <NavItems>
        <Button
          component={NextLink}
          href={Routes.BoosterPacks}
          variant="contained"
          color="secondary"
          sx={{
            textTransform: 'none',
            borderRadius: 999,
            px: 2.5,
            fontWeight: 600,
            boxShadow: 3,
            '&:hover': { boxShadow: 6 },
          }}
        >
          Browse Packs
        </Button>
        <Button
          component={NextLink}
          href={Routes.Create}
          variant="contained"
          color="primary"
          sx={{
            textTransform: 'none',
            borderRadius: 999,
            px: 2.5,
            fontWeight: 600,
            boxShadow: 2,
            '&:hover': { boxShadow: 4 },
          }}
        >
          Create Card
        </Button>
        <Stack direction="row" spacing={0} sx={{ ml: 1 }}>
          {/* Other Navigation */}
          <Button
            component={NextLink}
            href={'/marketplace'}
            color="inherit"
            size="small"
            sx={{
              textTransform: 'none',
              px: 1.5,
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
            }}
          >
            Market
          </Button>
          <Button
            component={NextLink}
            href={Routes.Feed}
            color="inherit"
            size="small"
            sx={{
              textTransform: 'none',
              px: 1.5,
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
            }}
          >
            Social
          </Button>
          
          {/* Collections Group */}
          <Box sx={{ display: 'flex', alignItems: 'center', ml: 1, px: 1, borderRadius: 1, backgroundColor: 'rgba(255, 255, 255, 0.08)' }}>
            <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.7)', mr: 1, fontSize: '0.75rem' }}>
              Your Card Collections:
            </Typography>
            <Button
              component={NextLink}
              href={Routes.Gallery}
              color="inherit"
              size="small"
              sx={{
                textTransform: 'none',
                px: 1.5,
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
              }}
            >
              Pokémon
            </Button>
            <Button
              component={NextLink}
              href="/yugioh-gallery"
              color="inherit"
              size="small"
              sx={{
                textTransform: 'none',
                px: 1.5,
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
              }}
            >
              Yu-Gi-Oh
            </Button>
            <Button
              component={NextLink}
              href={'/special-collection'}
              color="inherit"
              size="small"
              sx={{
                textTransform: 'none',
                px: 1.5,
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
              }}
            >
              PlayMore
            </Button>
          </Box>
        </Stack>
        {user ? (
          <>
            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ mr: 1 }}
            >
              <Chip
                id="header-credits-chip"
                size="small"
                label={<CreditsLabel />}
                color="default"
                clickable
                component={NextLink}
                href="/credits"
                sx={{
                  bgcolor: 'rgba(255,255,255,0.15)',
                  color: 'white',
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' },
                }}
              />
              <NotificationBell />
            </Stack>
            <Button
              onClick={handleAvatarClick}
              color="inherit"
              sx={{
                display: 'flex',
                alignItems: 'center',
                gap: 1,
                textTransform: 'none',
                '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
              }}
            >
              <Avatar
                src={user.image || undefined}
                alt={user.name || 'User'}
                sx={{ width: 32, height: 32 }}
              >
                {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
              </Avatar>
              <Typography
                variant="body2"
                color="inherit"
                component={username ? NextLink : 'span'}
                href={username ? Routes.Profile(username) : undefined}
                sx={{
                  textDecoration: 'none',
                  '&:hover': username ? { textDecoration: 'underline' } : {},
                  cursor: username ? 'pointer' : 'default',
                }}
                onClick={
                  username
                    ? (e: React.MouseEvent) => e.stopPropagation()
                    : undefined
                }
              >
                {username ? `@${username}` : user.name || user.email}
              </Typography>
            </Button>
            <Menu
              anchorEl={anchorEl}
              open={open}
              onClose={handleClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
            >
              <MenuItem
                component={NextLink}
                href={'/credits'}
                onClick={handleClose}
              >
                <Typography variant="body2">Buy Credits</Typography>
              </MenuItem>
              {isAdmin && (
                <MenuItem
                  component={NextLink}
                  href={Routes.Admin}
                  onClick={handleClose}
                >
                  <Typography variant="body2">Admin</Typography>
                </MenuItem>
              )}
              <MenuItem onClick={handleSignOut}>
                <Typography variant="body2">Sign Out</Typography>
              </MenuItem>
            </Menu>
          </>
        ) : (
          <Button
            component={NextLink}
            href={Routes.Login}
            color="inherit"
            variant="outlined"
            sx={{
              borderColor: 'white',
              '&:hover': {
                borderColor: 'white',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              },
            }}
          >
            Sign in
          </Button>
        )}
      </NavItems>
    </>
  );
};

const CreditsLabel: FC = () => {
  const [credits, setCredits] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/credits', {
          credentials: 'include',
        });
        const data = await res.json();
        if (active)
          setCredits(typeof data.credits === 'number' ? data.credits : null);
      } catch {
        if (active) setCredits(null);
      }
    };
    load();
    const t = setInterval(load, 15000);
    return () => {
      active = false;
      clearInterval(t);
    };
  }, []);
  return (
    <Typography variant="caption" sx={{ fontWeight: 700 }}>
      {credits != null ? `${credits} credits` : '—'}
    </Typography>
  );
};

// Removed unused SimpleDesktopHeader component

const DesktopHeader: FC = () => {
  return <AuthenticatedDesktopHeader />;
};

export default DesktopHeader;
