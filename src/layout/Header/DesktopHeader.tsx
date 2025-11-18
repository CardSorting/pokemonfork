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
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              ml: 2,
              px: 2,
              py: 1,
              borderRadius: 2,
              backgroundColor: 'rgba(255, 255, 255, 0.12)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
              transition: 'all 0.2s ease-in-out',
              '&:hover': {
                backgroundColor: 'rgba(255, 255, 255, 0.18)',
                boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                transform: 'translateY(-1px)',
              },
            }}
          >
            <Typography
              variant="caption"
              sx={{
                color: 'rgba(255, 255, 255, 0.9)',
                mr: 1.5,
                fontSize: '0.75rem',
                fontWeight: 600,
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              Collections
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <Button
                component={NextLink}
                href="/community"
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(16, 185, 129, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(16, 185, 129, 0.3)',
                    borderColor: 'rgba(16, 185, 129, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                Community
              </Button>
              <Button
                component={NextLink}
                href="/gallery"
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(74, 144, 226, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(74, 144, 226, 0.3)',
                    borderColor: 'rgba(74, 144, 226, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(74, 144, 226, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                Monster
              </Button>
              <Button
                component={NextLink}
                href="/duel-gallery"
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(139, 92, 246, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(139, 92, 246, 0.3)',
                    borderColor: 'rgba(139, 92, 246, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(139, 92, 246, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                Duel
              </Button>
              <Button
                component={NextLink}
                href="/spell-gallery"
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(239, 68, 68, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(239, 68, 68, 0.3)',
                    borderColor: 'rgba(239, 68, 68, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                Spell
              </Button>
              <Button
                component={NextLink}
                href={'/special-collection'}
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(245, 158, 11, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(245, 158, 11, 0.3)',
                    borderColor: 'rgba(245, 158, 11, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(245, 158, 11, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                PlayMore
              </Button>
              <Button
                component={NextLink}
                href={'/nano'}
                color="inherit"
                size="small"
                sx={{
                  textTransform: 'none',
                  px: 2,
                  py: 0.75,
                  borderRadius: 2,
                  minWidth: 'auto',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  backgroundColor: 'rgba(168, 85, 247, 0.15)',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                  '&::before': {
                    content: '""',
                    position: 'absolute',
                    top: 0,
                    left: '-100%',
                    width: '100%',
                    height: '100%',
                    background:
                      'linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.3), transparent)',
                    transition: 'left 0.5s',
                  },
                  '&:hover': {
                    backgroundColor: 'rgba(168, 85, 247, 0.3)',
                    borderColor: 'rgba(168, 85, 247, 0.6)',
                    transform: 'translateY(-2px) scale(1.02)',
                    boxShadow: '0 4px 12px rgba(168, 85, 247, 0.3)',
                    '&::before': {
                      left: '100%',
                    },
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(1.01)',
                  },
                }}
              >
                Nano AI
              </Button>
            </Box>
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
