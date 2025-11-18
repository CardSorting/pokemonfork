'use client';

import {
  Container,
  Typography,
  Grid,
  Card,
  CardContent,
  CardActionArea,
  Box,
  Chip,
  Stack,
} from '@mui/material';
import { useRouter } from 'next/navigation';
import AccountBalanceIcon from '@mui/icons-material/AccountBalance';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import PeopleIcon from '@mui/icons-material/People';
import InventoryIcon from '@mui/icons-material/Inventory';
import PrintIcon from '@mui/icons-material/Print';
import StyleIcon from '@mui/icons-material/Style';
import GavelIcon from '@mui/icons-material/Gavel';

export default function AdminDashboard() {
  const router = useRouter();

  const adminSections = [
    {
      title: 'Manual Pack Creation',
      description: 'Create custom card packs with specific cards for users',
      icon: <StyleIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/manual-packs',
      status: 'Active',
      statusColor: 'success' as const,
    },
    {
      title: 'Print Orders',
      description: 'Manage physical card print orders and fulfillment',
      icon: <PrintIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/print-orders',
      status: 'Active',
      statusColor: 'success' as const,
    },
    {
      title: 'Withdrawal Management',
      description: 'Review and process seller withdrawal requests',
      icon: <AccountBalanceIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/withdrawals',
      status: 'Active',
      statusColor: 'success' as const,
    },
    {
      title: 'Listings Management',
      description: 'Manage all marketplace listings',
      icon: <InventoryIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/listings',
      status: 'Active',
      statusColor: 'success' as const,
    },
    {
      title: 'Marketplace Moderation',
      description: 'Review and approve ATC card marketplace listings',
      icon: <GavelIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/marketplace-moderations',
      status: 'Active',
      statusColor: 'success' as const,
    },
    {
      title: 'Analytics Dashboard',
      description: 'View platform performance metrics and insights',
      icon: <TrendingUpIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/analytics',
      status: 'Coming Soon',
      statusColor: 'warning' as const,
    },
    {
      title: 'User Management',
      description: 'Manage user accounts and permissions',
      icon: <PeopleIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/users',
      status: 'Coming Soon',
      statusColor: 'warning' as const,
    },
    {
      title: 'Content Management',
      description: 'Moderate cards, booster packs, and marketplace listings',
      icon: <InventoryIcon sx={{ fontSize: 40, color: 'primary.main' }} />,
      path: '/admin/content',
      status: 'Coming Soon',
      statusColor: 'warning' as const,
    },
  ];

  const handleSectionClick = (path: string, status: string) => {
    if (status === 'Active') {
      router.push(path);
    }
  };

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Stack spacing={4}>
        <Box>
          <Typography variant="h4" fontWeight={800} gutterBottom>
            Admin Dashboard
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Welcome to the PlayMore TCG administration panel. Select a section
            below to get started.
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {adminSections.map(section => (
            <Grid item xs={12} sm={6} md={6} key={section.title}>
              <Card
                sx={{
                  height: '100%',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover':
                    section.status === 'Active'
                      ? {
                          transform: 'translateY(-2px)',
                          boxShadow: 3,
                          cursor: 'pointer',
                        }
                      : {
                          cursor: 'not-allowed',
                          opacity: 0.7,
                        },
                }}
              >
                <CardActionArea
                  onClick={() =>
                    handleSectionClick(section.path, section.status)
                  }
                  disabled={section.status !== 'Active'}
                  sx={{ height: '100%', p: 0 }}
                >
                  <CardContent sx={{ p: 3, height: '100%' }}>
                    <Stack spacing={2} sx={{ height: '100%' }}>
                      <Box
                        sx={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                        }}
                      >
                        {section.icon}
                        <Chip
                          label={section.status}
                          color={section.statusColor}
                          size="small"
                        />
                      </Box>

                      <Box sx={{ flexGrow: 1 }}>
                        <Typography variant="h6" fontWeight={700} gutterBottom>
                          {section.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {section.description}
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grid>
          ))}
        </Grid>

        <Box
          sx={{
            mt: 4,
            p: 3,
            bgcolor: 'background.paper',
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Typography variant="h6" fontWeight={600} gutterBottom>
            Quick Stats
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={700} color="primary">
                  —
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Active Users
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={700} color="primary">
                  —
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Total Cards Created
                </Typography>
              </Box>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Box sx={{ textAlign: 'center' }}>
                <Typography variant="h4" fontWeight={700} color="primary">
                  —
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Revenue This Month
                </Typography>
              </Box>
            </Grid>
          </Grid>
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 2, display: 'block' }}
          >
            * Statistics will be implemented in future updates
          </Typography>
        </Box>
      </Stack>
    </Container>
  );
}
