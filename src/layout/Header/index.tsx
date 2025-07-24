import { Link, Typography, styled } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC } from 'react';
import DesktopHeader from './DesktopHeader';

const HeaderContainer = styled('header')(({ theme }) => ({
  position: 'relative',
  backgroundColor: theme.palette.primary.main,
  color: theme.palette.primary.contrastText,
  display: 'flex',
  alignItems: 'center',
  minHeight: '64px',
  paddingLeft: theme.spacing(3),
  paddingRight: theme.spacing(3),
  [theme.breakpoints.up('sm')]: {
    minHeight: '64px',
  },
}));

const DesktopOnly = styled('div')(({ theme }) => ({
  display: 'none',
  [theme.breakpoints.up('md')]: {
    display: 'block',
  },
}));

const Header: FC = () => (
  <HeaderContainer>
    <NextLink href={Routes.Home} passHref legacyBehavior>
      <Link color="white" underline="none">
        <Typography variant="h1" component="h1" color="inherit">
          Pokécardmaker.net
        </Typography>
      </Link>
    </NextLink>
    <DesktopOnly>
      <DesktopHeader />
    </DesktopOnly>
  </HeaderContainer>
);

export default Header;
