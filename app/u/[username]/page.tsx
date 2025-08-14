'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Chip, Container, Grid, Stack, Typography, Alert, Card, CardContent, CardActionArea } from '@mui/material';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@stackframe/stack';
import { SEO } from '@layout';
import Routes from '@routes';
import Link from 'next/link';
import { CardOptionsProvider } from '@cardEditor/cardOptions';
import { CardStylesProvider } from '@cardEditor/cardStyles/Context';
import CardDisplay from '@cardEditor/cardStyles/components/CardDisplay';
import { cardImgWidth, cardImgHeight } from '@cardEditor/cardStyles';

type Listing = {
  id: number;
  cardId: number;
  priceCredits: number;
  sellerUserId: string;
  sellerUsername?: string;
  createdAt: string;
  cardName: string;
  cardType: string;
  cardSubtype?: string;
  cardSupertype?: string;
  cardRarity?: string;
  primaryImage?: string;
  primaryThumb?: string;
};

// Helper function to create card state from listing data
const createCardStateFromListing = (listing: Listing): any | null => {
  if (!listing.cardName || !listing.cardType) return null;

  // Create basic state from available listing data
  const getTypeIdFromName = (typeName: string): number => {
    const typeMap: Record<string, number> = {
      'Grass': 1, 'Fire': 2, 'Water': 3, 'Lightning': 4, 'Psychic': 5,
      'Fighting': 6, 'Dark': 7, 'Metal': 8, 'Dragon': 9, 'Fairy': 10, 'Colorless': 11
    };
    return typeMap[typeName] || 1;
  };
  
  const getSupertypeIdFromName = (supertypeName?: string): number => {
    const supertypeMap: Record<string, number> = {
      'Pokémon': 1, 'Pokemon': 1, 'Trainer': 2, 'Energy': 3
    };
    return supertypeMap[supertypeName || 'Pokemon'] || 1;
  };
  
  const getSubtypeIdFromName = (subtypeName?: string): number => {
    if (!subtypeName) return 1; // Basic
    const subtypeMap: Record<string, number> = {
      'Basic': 1, 'Stage 1': 2, 'Stage 2': 3, 'Item': 4, 'Supporter': 5, 'Stadium': 6
    };
    return subtypeMap[subtypeName] || 1;
  };
  
  const getRarityIdFromName = (rarityName?: string): number => {
    if (rarityName === 'Character Rare') return 8;
    if (rarityName === 'Rare') return 3;
    if (rarityName === 'Uncommon') return 2;
    return 1; // Default to common
  };
  
  const typeId = getTypeIdFromName(listing.cardType);
  const supertypeId = getSupertypeIdFromName(listing.cardSupertype);
  const subtypeId = getSubtypeIdFromName(listing.cardSubtype);
  const rarityId = getRarityIdFromName(listing.cardRarity);
  
  return {
    name: listing.cardName,
    hitpoints: 100, // Default HP since not available in marketplace API
    supertypeId: supertypeId,
    typeId: typeId,
    subtypeId: subtypeId,
    rarityId: rarityId,
    rarityIconId: rarityId,
    typeImgId: typeId,
    hasAbility: false,
    hasMove2: false,
    baseSetId: 1,
    illustrator: 'PlayMore TCG',
    cardNumber: '001',
    totalInSet: '150',
    dexEntry: '',
    dexStats: '',
    setIconId: 1,
    rotationIconId: 1,
    ...(listing.primaryImage && {
      backgroundImg: {
        src: listing.primaryImage
      }
    })
  };
};

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const authUser = useUser();
  const username = (params?.username as string) || '';

  const [profile, setProfile] = useState<{ userId: string; username: string; createdAt?: string; followers?: number; following?: number; isFollowing?: boolean; avatarUrl?: string } | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [totalListings, setTotalListings] = useState(0);
  const [totalSold, setTotalSold] = useState(0);
  const observer = useRef<IntersectionObserver>();

  const isOwnProfile = useMemo(() => authUser && profile && authUser.id === profile.userId, [authUser, profile]);

  const profileName = useMemo(() => {
    if (profile?.username) return `@${profile.username}`;
    if (isOwnProfile) return (authUser?.displayName || authUser?.primaryEmail || '').toString();
    if (profile?.userId) return `User ${profile.userId.slice(0, 8)}`;
    return '';
  }, [profile, isOwnProfile, authUser?.displayName, authUser?.primaryEmail]);

  const avatarLetter = useMemo(() => {
    const letter = isOwnProfile
      ? (authUser?.displayName?.[0] || authUser?.primaryEmail?.[0] || profile?.username?.[0] || profile?.userId?.[0])
      : (profile?.username?.[0] || profile?.userId?.[0]);
    return (letter || '?').toUpperCase();
  }, [profile, isOwnProfile, authUser?.displayName, authUser?.primaryEmail]);

  const avatarSrc = useMemo(() => (isOwnProfile ? (authUser?.profileImageUrl || null) : (profile?.avatarUrl || null)), [isOwnProfile, authUser?.profileImageUrl, profile?.avatarUrl]);

  const shareUrl = useMemo(() => {
    if (!profile) return '';
    const handle = profile.username || profile.userId;
    if (!handle) return '';
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return base ? `${base}${Routes.Profile(handle)}` : Routes.Profile(handle);
  }, [profile?.username, profile?.userId]);

  const shareProfile = useCallback(async () => {
    if (!shareUrl) return;
    const title = profile?.username ? `@${profile.username} on PlayMoreTCG` : 'My PlayMoreTCG profile';
    const text = 'Check out my collection on PlayMoreTCG';
    try {
      if (navigator.share) {
        await navigator.share({ title, text, url: shareUrl });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(shareUrl);
        alert('Profile link copied to clipboard');
      } else {
        // Last resort fallback
        window.prompt('Copy this profile link:', shareUrl);
      }
    } catch {
      // Ignore user cancel or share errors silently
    }
  }, [shareUrl, profile?.username]);

  // Fetch profile by username or id
  useEffect(() => {
    let active = true;
    async function loadProfile() {
      setLoadingProfile(true);
      setError(null);
      try {
        const res = await fetch(`/api/users/profile/${encodeURIComponent(username)}`);
        if (!res.ok) {
          throw new Error(res.status === 404 ? 'User not found' : 'Failed to load user');
        }
        const data = await res.json();
        if (!active) return;
        // Canonicalize: if handle is userId and a username exists, redirect before doing anything else
        const canonical = data?.data?.username as string | null;
        if (canonical && username !== canonical) {
          setRedirecting(true);
          router.replace(Routes.Profile(canonical));
          return;
        }
        setProfile(data.data);
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Failed to load user');
      } finally {
        if (active) setLoadingProfile(false);
      }
    }
    if (username) loadProfile();
    return () => { active = false; };
  }, [username]);

  const fetchListings = useCallback(async () => {
    if (redirecting || !profile || !hasMore) return;
    setLoadingListings(true);
    try {
      const limit = 24;
      const res = await fetch(`/api/marketplace?seller=${encodeURIComponent(profile.userId)}&limit=${limit}&offset=${page * limit}`);
      if (!res.ok) throw new Error('Failed to load listings');
      const json = await res.json();
      const rows: Listing[] = Array.isArray(json?.data) ? json.data : [];
      setListings(prev => {
        const existing = new Set(prev.map(l => l.id));
        const fresh = rows.filter(l => !existing.has(l.id));
        return [...prev, ...fresh];
      });
      setTotalListings(Number(json?.total || 0));
      setHasMore(rows.length === limit);
      setPage(p => p + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load listings');
    } finally {
      setLoadingListings(false);
    }
  }, [profile, page, hasMore, redirecting]);

  useEffect(() => {
    if (profile) {
      setListings([]);
      setPage(0);
      setHasMore(true);
      setTotalListings(0);
      setTotalSold(0);
    }
  }, [profile?.userId]);

  useEffect(() => {
    if (!redirecting && profile) fetchListings();
  }, [profile, redirecting, fetchListings]);

  // Fetch sold count metric
  useEffect(() => {
    let active = true;
    async function loadSold() {
      if (!profile?.userId) return;
      try {
        const res = await fetch(`/api/marketplace?seller=${encodeURIComponent(profile.userId)}&status=sold&limit=1&offset=0`);
        if (!res.ok) return;
        const json = await res.json();
        if (active) setTotalSold(Number(json?.total || 0));
      } catch {}
    }
    loadSold();
    return () => { active = false; };
  }, [profile?.userId]);

  // Canonicalize URL: if handle is a userId and username exists, redirect to /u/username
  // Note: canonical redirect is handled immediately after profile load above

  const lastItemRef = useCallback((node: HTMLElement | null) => {
    if (loadingListings) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchListings();
      }
    });
    if (node) observer.current.observe(node);
  }, [loadingListings, hasMore, fetchListings]);

  return (
    <>
      <SEO title={profile?.username ? `@${profile.username} • Store` : 'Seller Store'} description="Browse this seller's active marketplace listings." />
      <Box sx={{ background: 'linear-gradient(135deg, #f6f9fc, #eef2f7)', borderBottom: '1px solid #e5eaf2' }}>
        <Container maxWidth="xl" sx={{ py: 4 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} alignItems={{ xs: 'flex-start', md: 'center' }} spacing={3}>
            <Avatar sx={{ width: 80, height: 80, fontSize: 32 }} src={avatarSrc || undefined}>
              {avatarLetter}
            </Avatar>
            <Box sx={{ flex: 1 }}>
              <Typography variant="h4" sx={{ fontWeight: 800 }}>
                {profileName || (loadingProfile ? 'Loading…' : 'Profile')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Chip label={`${totalListings} listings`} size="small" />
                <Chip label={`${totalSold} sold`} size="small" />
                {isOwnProfile && <Chip color="primary" label="Your profile" size="small" />}
                {profile?.followers !== undefined && <Chip label={`${profile.followers} followers`} size="small" />}
                {profile?.following !== undefined && <Chip label={`${profile.following} following`} size="small" />}
              </Stack>
            </Box>
            {isOwnProfile ? (
              <Button variant="contained" onClick={shareProfile}>
                Share Profile
              </Button>
            ) : (
              <Stack direction="row" spacing={1}>
                <Button 
                  variant={profile?.isFollowing ? 'outlined' : 'contained'}
                  onClick={async () => {
                    if (!profile) return;
                    try {
                      const res = await fetch(`/api/users/profile/${encodeURIComponent(profile.username || profile.userId)}`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ action: profile.isFollowing ? 'unfollow' : 'follow' }),
                      });
                      if (!res.ok) return;
                      const data = await res.json();
                      setProfile((p) => p ? ({ ...p, followers: data?.data?.followers ?? p.followers, following: data?.data?.following ?? p.following, isFollowing: data?.data?.isFollowing ?? p.isFollowing }) : p);
                    } catch {}
                  }}
                >
                  {profile?.isFollowing ? 'Following' : 'Follow'}
                </Button>
                <Button variant="outlined" onClick={() => router.push(Routes.BoosterPacks)}>Open Packs</Button>
                <Button variant="contained" onClick={() => router.push(Routes.Creator)}>Create Card</Button>
              </Stack>
            )}
          </Stack>
          {/* Tabs removed; profile shows collection only */}
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        )}

        <>
          <Grid container spacing={3}>
            {listings.map((l, index) => (
              <Grid item xs={12} sm={6} md={4} lg={3} key={l.id} ref={index === listings.length - 1 ? (lastItemRef as any) : undefined}>
                <Card>
                  <CardActionArea component={Link} href={`/marketplace/${l.id}`}>
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: '#f8f9fa' }}>
                      {(() => {
                        // Prioritize static images for now to ensure compatibility
                        if (l.primaryImage) {
                          return <img src={l.primaryImage} alt={l.cardName} style={{ width: 200, height: 'auto', borderRadius: 8 }} />;
                        }
                        
                        // Try CardDisplay as fallback
                        const cardState = createCardStateFromListing(l);
                        if (cardState) {
                          return (
                            <div style={{ 
                              width: 200, 
                              aspectRatio: `${cardImgWidth}/${cardImgHeight}`,
                              position: 'relative'
                            }}>
                              <CardOptionsProvider initialState={cardState}>
                                <CardStylesProvider>
                                  <CardDisplay showFrame={true} disableParallax={true} />
                                </CardStylesProvider>
                              </CardOptionsProvider>
                            </div>
                          );
                        }
                        
                        return <Box sx={{ width: 200, height: 280, bgcolor: '#eee', borderRadius: 1 }} />;
                      })()}
                    </Box>
                    <CardContent>
                      <Typography variant="subtitle1" fontWeight={700} noWrap>{l.cardName}</Typography>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                        <Chip size="small" label={l.cardType} />
                        <Chip size="small" color="success" label={`${l.priceCredits} credits`} />
                      </Stack>
                    </CardContent>
                  </CardActionArea>
                </Card>
              </Grid>
            ))}
          </Grid>
          {loadingListings && (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">Loading…</Typography>
            </Box>
          )}
          {!loadingListings && listings.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" gutterBottom>No active listings</Typography>
              <Typography variant="body2" color="text.secondary">Once {profileName || 'this user'} lists items for sale, they will appear here.</Typography>
            </Box>
          )}
        </>
      </Container>
    </>
  );
}


