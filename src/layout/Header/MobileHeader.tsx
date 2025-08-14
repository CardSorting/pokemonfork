import { FC, useEffect, useMemo, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import CollectionsIcon from '@mui/icons-material/Collections';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PaymentIcon from '@mui/icons-material/Payment';
import {
  AppBar,
  Box,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  SwipeableDrawer,
  Typography,
  Avatar,
  Divider,
} from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import Routes from '@routes';
import { HamburgerFab } from './styles';
import { MobileNotificationBell } from '@components/NotificationBell/MobileNotificationBell';

const AuthenticatedMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useUser();
  const [username, setUsername] = useState<string | null>(null);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await user?.signOut();
  };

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
      <MobileNotificationBell />
      <HamburgerFab color="primary" onClick={() => setMenuOpen(true)}>
        <HamburgerIcon />
      </HamburgerFab>
      <SwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
      >
        <Box
          component="nav"
          sx={{ width: 'auto' }}
          role="presentation"
        >
          <Box component={Link} textTransform="uppercase" href="/" onClick={() => setMenuOpen(false)}>
            <AppBar position="relative" color="primary" enableColorOnDark>
              <Box px={2}>
                <Typography variant="h4" fontWeight="bold">
                  PlayMoreTCG
                </Typography>
              </Box>
            </AppBar>
          </Box>
          <List sx={{ py: 0 }}>
            {user ? (
              <>
                <ListItemButton>
                  <ListItemIcon>
                    <Avatar
                      src={user.profileImageUrl || undefined}
                      alt={user.displayName || 'User'}
                      sx={{ width: 32, height: 32 }}
                    >
                      {user.displayName?.charAt(0) || user.primaryEmail?.charAt(0) || 'U'}
                    </Avatar>
                  </ListItemIcon>
                  <ListItemText 
                    primary={user.displayName || user.primaryEmail} 
                    secondary="Signed in"
                  />
                </ListItemButton>
                <Divider />
                <ListItemButton component={Link} href={Routes.BoosterPacks} onClick={() => setMenuOpen(false)} sx={{ my: 1, borderRadius: 1, backgroundColor: 'primary.main' }}>
                  <ListItemText primary={<Typography fontWeight={700}>Browse Packs</Typography>} />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Gallery} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <CollectionsIcon />
                  </ListItemIcon>
                    <ListItemText primary="My Collection" />
                </ListItemButton>
                <ListItemButton component={Link} href={'/marketplace'} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <StorefrontIcon />
                  </ListItemIcon>
                  <ListItemText primary="Marketplace" />
                </ListItemButton>
                <ListItemButton component={Link} href={'/credits'} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <PaymentIcon />
                  </ListItemIcon>
                  <ListItemText primary="Buy Credits" />
                </ListItemButton>
                <ListItemButton component={Link} href={user?.id ? (username ? Routes.Profile(username) : Routes.Profile(user.id)) : Routes.Gallery} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <AccountCircleIcon />
                  </ListItemIcon>
                  <ListItemText primary={username ? `@${username}` : 'Profile'} />
                </ListItemButton>
                <ListItemButton onClick={handleSignOut}>
                  <ListItemIcon>
                    <ExitToAppIcon />
                  </ListItemIcon>
                  <ListItemText primary="Sign Out" />
                </ListItemButton>
              </>
            ) : (
              <>
                <ListItemButton component={Link} href={Routes.BoosterPacks} onClick={() => setMenuOpen(false)} sx={{ my: 1, borderRadius: 1, backgroundColor: 'primary.main' }}>
                  <ListItemText primary={<Typography fontWeight={700}>Browse Packs</Typography>} />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Login} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <AccountCircleIcon />
                  </ListItemIcon>
                  <ListItemText primary="Sign in" />
                </ListItemButton>
              </>
            )}
          </List>
        </Box>
      </SwipeableDrawer>
    </>
  );
};

const SimpleMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <HamburgerFab color="primary" onClick={() => setMenuOpen(true)}>
        <HamburgerIcon />
      </HamburgerFab>
      <SwipeableDrawer
        anchor="top"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        onOpen={() => setMenuOpen(true)}
      >
        <Box
          component="nav"
          sx={{ width: 'auto' }}
          role="presentation"
          onClick={() => setMenuOpen(false)}
          onKeyDown={() => setMenuOpen(false)}
        >
          <Box component={Link} textTransform="uppercase" href="/">
            <AppBar position="relative" color="primary" enableColorOnDark>
              <Box px={2}>
                <Typography variant="h4" fontWeight="bold">
                  PlayMoreTCG
                </Typography>
              </Box>
            </AppBar>
          </Box>
          <List sx={{ py: 0 }}>
            <ListItemButton component={Link} href={Routes.BoosterPacks} onClick={() => setMenuOpen(false)} sx={{ my: 1, borderRadius: 1, backgroundColor: 'primary.main' }}>
              <ListItemText primary={<Typography fontWeight={700}>Browse Packs</Typography>} />
            </ListItemButton>
            <ListItemButton component={Link} href={'/credits'} onClick={() => setMenuOpen(false)}>
              <ListItemIcon>
                <PaymentIcon />
              </ListItemIcon>
              <ListItemText primary="Buy Credits" />
            </ListItemButton>
            <ListItemButton component={Link} href={Routes.Login}>
              <ListItemIcon>
                <AccountCircleIcon />
              </ListItemIcon>
              <ListItemText primary="Sign in" />
            </ListItemButton>
          </List>
        </Box>
      </SwipeableDrawer>
    </>
  );
};

const MobileHeader: FC = () => {
  const isStackConfigured = useMemo(() =>
    Boolean(
      typeof window !== 'undefined' &&
      (window as any).__STACK_CLIENT_APP__ &&
      process.env.NEXT_PUBLIC_STACK_PROJECT_ID &&
      process.env.NEXT_PUBLIC_STACK_PUBLISHABLE_CLIENT_KEY,
    ),
    [],
  );

  return isStackConfigured ? <AuthenticatedMobileHeader /> : <SimpleMobileHeader />;
};

export default MobileHeader;
