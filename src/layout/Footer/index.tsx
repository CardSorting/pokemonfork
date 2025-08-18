import { Box, Typography } from '@mui/material';
import Routes from '@routes';
import NextLink from 'next/link';
import { FC } from 'react';
import FooterDivider from './components/FooterDivider';

const Footer: FC = () => (
  <Box
    component="footer"
    display="flex"
    justifyContent="center"
    p={1}
    flexWrap="wrap"
  >
    <Typography variant="h6" align="center" alignSelf="center">
      © {new Date().getFullYear()} PlayMore TCG
    </Typography>
    <Box ml={2.5} mr={1} py={1}>
      <FooterDivider />
    </Box>
    <Typography
      variant="h6"
      align="center"
      alignSelf="center"
      component={NextLink}
      href={Routes.PrivacyPolicy}
    >
      Privacy Policy
    </Typography>
    <Box mx={2.5} py={1}>
      <FooterDivider />
    </Box>
    <Typography
      variant="h6"
      align="center"
      alignSelf="center"
      component={NextLink}
      href={Routes.TermsOfService}
    >
      Terms of Service
    </Typography>
    <Box mx={2.5} py={1}>
      <FooterDivider />
    </Box>
    <Typography
      variant="h6"
      align="center"
      alignSelf="center"
      component={NextLink}
      href={Routes.CookiePolicy}
    >
      Cookie Policy
    </Typography>
    {process.env.NEXT_PUBLIC_ENVIRONMENT !== 'production' && (
      <>
        <Box mx={2.5} py={1}>
          <FooterDivider />
        </Box>
        <Typography
          variant="h6"
          align="center"
          alignSelf="center"
          fontWeight="bold"
          textTransform="uppercase"
        >
          {process.env.NEXT_PUBLIC_ENVIRONMENT}
        </Typography>
      </>
    )}
  </Box>
);

export default Footer;
