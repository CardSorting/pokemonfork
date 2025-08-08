'use client';

import { FC, useEffect, useMemo, useState } from 'react';
import { Box, Button, Card as MuiCard, CardActions, CardContent, CardMedia, Chip, CircularProgress, Container, Grid, Stack, Typography, Alert } from '@mui/material';
import { SEO } from '@layout';
import Routes from '@routes';
import Link from 'next/link';
import { useUser } from '@stackframe/stack';

type UserCard = {
  id: number;
  name: string;
  type: string;
  subtype?: string;
  supertype: string;
  rarity?: string;
  hitpoints?: number;
  imageData?: { dataUrl?: string };
  createdAt: string;
  isPublic: boolean;
};

const BoosterCollectionPage: FC = () => {
  const user = useUser();
  const [cards, setCards] = useState<UserCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const boosterOnly = useMemo(() => cards, [cards]);

  useEffect(() => {
    const run = async () => {
      if (!user?.id) {
        setLoading(false);
        return;
      }
      try {
        const res = await fetch(`/api/cards?userId=${user.id}&isPublic=false`, { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to load cards');
        const json = await res.json();
        const list: UserCard[] = (json.data || []) as UserCard[];
        // Heuristic: booster-opened cards we saved are private (isPublic=false) and have description set to 'Opened from Booster Pack'
        const filtered = list.filter((c) => (c as any).description === 'Opened from Booster Pack' || c.isPublic === false);
        setCards(filtered);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load collection');
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [user?.id]);

  if (!user) {
    return (
      <Container maxWidth="md" sx={{ py: 8, textAlign: 'center' }}>
        <SEO title="Booster Collection - Login Required" description="View cards opened from booster packs" />
        <Typography variant="h4" gutterBottom>Login Required</Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mb: 3 }}>
          You need to log in to view your booster collection.
        </Typography>
        <Button component={Link} href={Routes.Creator} variant="contained">Go to Creator</Button>
      </Container>
    );
  }

  return (
    <>
      <SEO title="My Booster Collection" description="Cards opened from booster packs" />
      <Container maxWidth="lg" sx={{ py: 4 }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
          <Typography variant="h4">My Booster Collection</Typography>
          <Stack direction="row" spacing={1}>
            <Button component={Link} href="/booster" variant="outlined">Back to Booster</Button>
            <Button component={Link} href={Routes.Gallery} variant="text">All My Cards</Button>
          </Stack>
        </Stack>

        {loading && (
          <Box display="flex" justifyContent="center" py={4}><CircularProgress /></Box>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        )}

        {!loading && !error && boosterOnly.length === 0 && (
          <Box textAlign="center" py={8}>
            <Typography variant="h6" color="text.secondary" gutterBottom>
              No booster-opened cards yet
            </Typography>
            <Button component={Link} href="/booster" variant="contained">Open a Booster</Button>
          </Box>
        )}

        {!loading && boosterOnly.length > 0 && (
          <Grid container spacing={3}>
            {boosterOnly.map((card) => (
              <Grid item xs={12} sm={6} md={4} key={card.id}>
                <MuiCard>
                  {card.imageData?.dataUrl && (
                    <CardMedia component="img" height="240" image={card.imageData.dataUrl} alt={card.name} sx={{ objectFit: 'contain', backgroundColor: '#f5f5f5' }} />
                  )}
                  <CardContent>
                    <Typography variant="h6" gutterBottom>{card.name}</Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: 1, flexWrap: 'wrap' }}>
                      <Chip label={card.supertype} size="small" />
                      <Chip label={card.type} size="small" color="secondary" variant="outlined" />
                      {card.subtype && <Chip label={card.subtype} size="small" variant="outlined" />}
                      <Chip label={card.isPublic ? 'Public' : 'Private'} size="small" color={card.isPublic ? 'success' : 'default'} variant={card.isPublic ? 'filled' : 'outlined'} />
                    </Box>
                    <Typography variant="caption" color="text.secondary">Opened: {new Date(card.createdAt).toLocaleString()}</Typography>
                  </CardContent>
                  <CardActions>
                    <Button component={Link} href={Routes.Gallery} size="small" fullWidth>View in Gallery</Button>
                  </CardActions>
                </MuiCard>
              </Grid>
            ))}
          </Grid>
        )}
      </Container>
    </>
  );
};

export default BoosterCollectionPage;


