import { Button, Avatar, Menu, MenuItem, Typography, Chip, Stack } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { usePathname } from 'next/navigation';
import { FC, useState, useMemo, useEffect } from 'react';
import { useUser } from '@stackframe/stack';
import { NavItems } from './styles';
import NotificationBell from '../../components/NotificationBell';

const AuthenticatedDesktopHeader: FC = () => {
  const pathname = usePathname();
  const user = useUser();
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
    await user?.signOut();
  };

  // Check if user is admin [[memory:6236774]]
  const isAdmin = useMemo(() => {
    if (!user) return false;
    return user.primaryEmail === process.env.NEXT_PUBLIC_ADMIN_EMAIL || 
           user.id === process.env.NEXT_PUBLIC_ADMIN_USER_ID;
  }, [user]);

  // Load DB username for current user (to avoid fallback to email/displayName)
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        if (!user?.id) return;
        const res = await fetch(`/api/users/profile/${encodeURIComponent(user.id)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        setUsername(data?.data?.username ?? null);
      } catch {
        if (active) setUsername(null);
      }
    }
    load();
    return () => { active = false; };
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
            px: 2,
            fontWeight: 600,
            boxShadow: 3,
            '&:hover': { boxShadow: 6 },
          }}
        >
          Browse Packs
        </Button>
        <Button
          component={NextLink}
          href={Routes.Gallery}
          color="inherit"
          sx={{
            textTransform: 'none',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          My Collection
        </Button>
        <Button
          component={NextLink}
          href={'/marketplace'}
          color="inherit"
          sx={{
            textTransform: 'none',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          Marketplace
        </Button>
        <Button
          component={NextLink}
          href={'/credits'}
          color="inherit"
          sx={{
            textTransform: 'none',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          Buy Credits
        </Button>
        {user && (
          <Button
            component={NextLink}
            href={user?.id ? (username ? Routes.Profile(username) : Routes.Profile(user.id)) : Routes.Gallery}
            color="inherit"
            sx={{
              textTransform: 'none',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
            }}
          >
            Profile
          </Button>
        )}
        {isAdmin && (
          <Button
            component={NextLink}
            href={Routes.Admin}
            color="inherit"
            sx={{
              textTransform: 'none',
              '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' },
            }}
          >
            Admin
          </Button>
        )}
        {user ? (
          <>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mr: 1 }}>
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
                  '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' }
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
                src={user.profileImageUrl || undefined}
                alt={user.displayName || 'User'}
                sx={{ width: 32, height: 32 }}
              >
                {user.displayName?.charAt(0) || user.primaryEmail?.charAt(0) || 'U'}
              </Avatar>
              <Typography variant="body2" color="inherit">
                {username ? `@${username}` : (user.displayName || user.primaryEmail)}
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
                href={user?.id ? (username ? Routes.Profile(username) : Routes.Profile(user.id)) : Routes.Gallery}
                onClick={handleClose}
              >
                <Typography variant="body2">Profile</Typography>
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
              '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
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
        const res = await fetch('/api/credits');
        const data = await res.json();
        if (active) setCredits(typeof data.credits === 'number' ? data.credits : null);
      } catch {
        if (active) setCredits(null);
      }
    };
    load();
    const t = setInterval(load, 15000);
    return () => { active = false; clearInterval(t); };
  }, []);
  return <Typography variant="caption" sx={{ fontWeight: 700 }}>{credits != null ? `${credits} credits` : '—'}</Typography>;
};

const SimpleDesktopHeader: FC = () => {
  const pathname = usePathname();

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
            px: 2,
            fontWeight: 600,
            boxShadow: 3,
            '&:hover': { boxShadow: 6 },
          }}
        >
          Browse Packs
        </Button>
        <Button
          component={NextLink}
          href={Routes.Login}
          color="inherit"
          variant="outlined"
          sx={{
            borderColor: 'white',
            '&:hover': { borderColor: 'white', backgroundColor: 'rgba(255, 255, 255, 0.1)' },
          }}
        >
          Sign in
        </Button>
      </NavItems>
    </>
  );
};

const DesktopHeader: FC = () => {
  const isStackConfigured = useMemo(() => 
    Boolean(
      typeof window !== 'undefined' &&
      (window as any).__STACK_CLIENT_APP__ &&
      process.env.NEXT_PUBLIC_STACK_PROJECT_ID &&
      process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY,
    ),
    [],
  );

  return isStackConfigured ? <AuthenticatedDesktopHeader /> : <SimpleDesktopHeader />;
};

export default DesktopHeader;
