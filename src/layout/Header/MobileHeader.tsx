import { FC, useState } from 'react';
import HamburgerIcon from '@mui/icons-material/Menu';
import {
  AppBar,
  Box,
  List,
  ListItemButton,
  ListItemText,
  ListItemIcon,
  SwipeableDrawer,
  Typography,
} from '@mui/material';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';
import Routes from '@routes';
import { HamburgerFab } from './styles';

const MobileHeader: FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const user = useUser();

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
            {!!user ? (
              <>
                <ListItemButton component={Link} href="/">
                  <ListItemText primary="Homepage" />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Creator}>
                  <ListItemText primary="Create Card" />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Booster}>
                  <ListItemText primary="Booster" />
                </ListItemButton>
                <ListItemButton component={Link} href={Routes.Gallery}>
                  <ListItemText primary="My Gallery" />
                </ListItemButton>
              </>
            ) : (
              <>
                <ListItemButton component={Link} href={Routes.Login}>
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

export default MobileHeader;
