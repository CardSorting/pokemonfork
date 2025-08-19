import { FC, useEffect, useMemo, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import ExitToAppIcon from '@mui/icons-material/ExitToApp';
import CollectionsIcon from '@mui/icons-material/Collections';
import StorefrontIcon from '@mui/icons-material/Storefront';
import PaymentIcon from '@mui/icons-material/Payment';
import EditIcon from '@mui/icons-material/Edit';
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
  IconButton,
  Stack,
} from '@mui/material';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import Routes from '@routes';
import { MobileNotificationBell } from '@components/NotificationBell/MobileNotificationBell';

const AuthenticatedMobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data: session } = useSession();
  const user = session?.user;
  const [username, setUsername] = useState<string | null>(null);

  const handleSignOut = async () => {
    setMenuOpen(false);
    await signOut();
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
      <Stack direction="row" spacing={1} alignItems="center" sx={{ marginLeft: 'auto' }}>
        <MobileNotificationBell />
        <IconButton 
          color="inherit" 
          onClick={() => setMenuOpen(true)}
          sx={{ 
            color: 'white',
            '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
          }}
        >
          <HamburgerIcon />
        </IconButton>
      </Stack>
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
                      src={user.image || undefined}
                      alt={user.name || 'User'}
                      sx={{ width: 32, height: 32 }}
                    >
                      {user.name?.charAt(0) || user.email?.charAt(0) || 'U'}
                    </Avatar>
                  </ListItemIcon>
                  <ListItemText 
                    primary={user.name || user.email} 
                    secondary="Signed in"
                  />
                </ListItemButton>
                <Divider />
                <ListItemButton component={Link} href={Routes.BoosterPacks} onClick={() => setMenuOpen(false)} sx={{ my: 1, borderRadius: 1, backgroundColor: 'primary.main' }}>
                  <ListItemText primary={<Typography fontWeight={700}>Browse Packs</Typography>} />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Creator} onClick={() => setMenuOpen(false)}>
                  <ListItemIcon>
                    <EditIcon />
                  </ListItemIcon>
                  <ListItemText primary="Card Editor" />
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
      <IconButton 
        color="inherit" 
        onClick={() => setMenuOpen(true)}
        sx={{ 
          marginLeft: 'auto',
          color: 'white',
          '&:hover': { backgroundColor: 'rgba(255, 255, 255, 0.1)' }
        }}
      >
        <HamburgerIcon />
      </IconButton>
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
  return <AuthenticatedMobileHeader />;
};

export default MobileHeader;
