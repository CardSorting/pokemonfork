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

  // Related listings: same type (best-effort)
  const [related, setRelated] = useState<any[]>([]);
  useEffect(() => {
    let active = true;
    async function loadRelated() {
      if (!listing?.cardType) return;
      const params = new URLSearchParams({ limit: '12', type: listing.cardType });
      const res = await fetch(`/api/marketplace?${params.toString()}`);
      const data = await res.json();
      const rows = Array.isArray(data?.data) ? data.data.filter((x: any) => x.id !== listing.id) : [];
      if (active) setRelated(rows);
    }
    loadRelated();
    return () => { active = false; };
  }, [listing?.cardType, listing?.id]);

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

      {related.length > 0 && (
        <>
          <Typography variant="h6" sx={{ mt: 3, mb: 1 }}>Related Listings</Typography>
          <div style={{ display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8 }}>
            {related.map((l) => (
              <div key={l.id} style={{ minWidth: 200 }}>
                <Card>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 8, backgroundColor: '#f8f9fa' }}>
                    {l.primaryImage ? (
                      <img src={l.primaryImage} alt={l.cardName} style={{ width: 160, height: 'auto', borderRadius: 8 }} />
                    ) : (
                      <div style={{ width: 160, height: 220, background: '#eee', borderRadius: 8 }} />
                    )}
                  </div>
                  <CardContent>
                    <Typography variant="body2" fontWeight={700} noWrap>{l.cardName}</Typography>
                    <Typography variant="caption" color="text.secondary">{l.priceCredits} credits</Typography>
                    <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                      <Button href={`/marketplace/${l.id}`} size="small" variant="outlined">View</Button>
                    </Stack>
                  </CardContent>
                </Card>
              </div>
            ))}
          </div>
        </>
      )}
    </Container>
  );
}


