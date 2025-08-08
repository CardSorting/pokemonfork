import { Link, Typography, styled } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC } from 'react';
import DesktopHeader from './DesktopHeader';
import MobileHeader from './MobileHeader';

const HeaderContainer = styled('header')(({ theme }) => ({
  position: 'relative',
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  display: 'flex',
  alignItems: 'center',
  minHeight: '64px',
  paddingLeft: theme.spacing(3),
  paddingRight: theme.spacing(10),
  [theme.breakpoints.up('md')]: {
    paddingRight: theme.spacing(3),
  },
}));

const DesktopOnly = styled('div')(({ theme }) => ({
  display: 'none',
  [theme.breakpoints.up('md')]: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginLeft: 'auto',
  },
}));

const MobileOnly = styled('div')(({ theme }) => ({
  display: 'block',
  [theme.breakpoints.up('md')]: {
    display: 'none',
  },
}));

const Header: FC = () => (
  <HeaderContainer>
    <Link
      component={NextLink}
      href={Routes.Home}
      color="white"
      underline="none"
    >
      <Typography variant="h1" component="h1" color="inherit" noWrap sx={{ flexShrink: 0 }}>
        PlayMore TCG
      </Typography>
    </Link>
    <DesktopOnly>
      <DesktopHeader />
    </DesktopOnly>
    <MobileOnly>
      <MobileHeader />
    </MobileOnly>
  </HeaderContainer>
);

export default Header;
