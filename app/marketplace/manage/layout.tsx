'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Card, CardActionArea, CardContent, Stack, Typography, useMediaQuery } from '@mui/material';

const NavItem = ({ href, label, active }: { href: string; label: string; active: boolean }) => (
  <Card variant={active ? 'elevation' : 'outlined'} sx={{ mb: 1, borderRadius: 1.5, bgcolor: active ? 'primary.main' : 'background.paper' }}>
    <CardActionArea component={Link} href={href}>
      <CardContent sx={{ py: 1.25, px: 1.75 }}>
        <Typography variant="body2" sx={{ color: active ? 'primary.contrastText' : 'text.primary', fontWeight: active ? 700 : 500 }}>
          {label}
        </Typography>
      </CardContent>
    </CardActionArea>
  </Card>
);

export default function ManageLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isMdUp = useMediaQuery('(min-width:900px)');

  return (
    <Box sx={{ display: 'flex', gap: 2, px: isMdUp ? 2 : 1, py: 2, maxWidth: 1400, mx: 'auto' }}>
      <Box sx={{ width: isMdUp ? 240 : '100%', position: 'sticky', top: 72, alignSelf: 'flex-start' }}>
        <Stack>
          <Typography variant="overline" sx={{ mb: 1, color: 'text.secondary' }}>Seller</Typography>
          <NavItem href="/marketplace/manage/analytics" label="Dashboard Analytics" active={pathname?.startsWith('/marketplace/manage/analytics') ?? false} />
          <NavItem href="/marketplace/manage/listings" label="Manage Listings" active={pathname?.startsWith('/marketplace/manage/listings') ?? false} />
          <NavItem href="/marketplace/manage/create" label="Create Listings" active={pathname?.startsWith('/marketplace/manage/create') ?? false} />
          <Typography variant="overline" sx={{ mt: 2, mb: 1, color: 'text.secondary' }}>Shortcuts</Typography>
          <NavItem href="/marketplace" label="Back to Marketplace" active={false} />
          <NavItem href="/gallery" label="My Collection" active={false} />
        </Stack>
      </Box>
      <Box sx={{ flex: 1, minWidth: 0 }}>{children}</Box>
    </Box>
  );
}


