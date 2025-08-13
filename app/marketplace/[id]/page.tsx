'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Container, Stack, Typography, Button, Card, CardContent, Chip } from '@mui/material';

export default function ListingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const [listing, setListing] = useState<any | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      const res = await fetch(`/api/marketplace/${id}`);
      const data = await res.json();
      if (active) setListing(data?.data || null);
    }
    if (id) load();
    return () => { active = false; };
  }, [id]);

  return (
    <Container maxWidth="md" sx={{ py: 4 }}>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 3 }}>
        <Typography variant="h4" fontWeight={800}>Listing</Typography>
        <Button onClick={() => router.back()}>Back</Button>
      </Stack>
      {listing && (
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backgroundColor: '#f8f9fa' }}>
            {listing.primaryImage ? (
              <img src={listing.primaryImage} alt={listing.cardName} style={{ width: 240, height: 'auto', borderRadius: 8 }} />
            ) : (
              <div style={{ width: 240, height: 320, background: '#eee', borderRadius: 8 }} />
            )}
          </div>
          <CardContent>
            <Stack spacing={1}>
              <Typography variant="h6">{listing.cardName}</Typography>
              <Chip size="small" label={listing.cardType} />
              <Chip size="small" color="success" label={`${listing.priceCredits} credits`} />
              <Stack direction="row" spacing={1}>
                <Button href={`/gallery/${listing.cardId}`} variant="contained">View Card</Button>
              </Stack>
            </Stack>
          </CardContent>
        </Card>
      )}
    </Container>
  );
}


