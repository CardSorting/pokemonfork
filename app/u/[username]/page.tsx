'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Chip, Container, Grid, Stack, Typography, Alert, Card, CardContent, CardActionArea, CardMedia, Skeleton, Tabs, Tab } from '@mui/material';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { SEO } from '@layout';
import Routes from '@routes';
import Link from 'next/link';
import { 
  CardDisplayWrapper, 
  YugiohCardDisplayWrapper,
  LazyCardRenderer, 
  useCardLoadingState, 
  normalizeCardData,
  type CardData
} from '@components/CardDisplayWrapper';
import PrintOrdersTable from '../../../src/components/PrintOrdersTable';

type Listing = CardData & {
  cardId: number;
  priceCredits: number;
  priceUsd: string;
  sellerUserId: string;
  sellerUsername?: string;
  cardName?: string;
  cardType?: string;
  cardSubtype?: string;
  cardSupertype?: string;
  cardRarity?: string;
  primaryImage?: string;
  primaryThumb?: string;
};

type UserCard = CardData & {
  isPublic: boolean;
  createdAt: string;
};

type YugiohUserCard = {
  id: number;
  cardData: any; // Yugioh card data structure
  imageData?: {
    dataUrl?: string;
    width?: number;
    height?: number;
  };
  createdAt: string;
  isPublic?: boolean;
};

type SpecialCard = {
  id: number;
  cardName: string;
  imageUrl: string;
  rarity: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: string;
  originalSlotNumber: number;
  packClaimId: number;
};

type SpecialPackClaim = {
  id: number;
  packDisplayName: string;
  categoryId?: number | null;
  categoryName?: string | null;
  categoryColor?: string | null;
  claimedAt: string;
  totalCards: number;
  cardsReceived: number;
  status: string;
  cards: SpecialCard[];
};


export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const { data: session } = useSession();
  const authUser = session?.user;
  const username = (params?.username as string) || '';

  const [profile, setProfile] = useState<{ userId: string; username: string; createdAt?: string; followers?: number; following?: number; isFollowing?: boolean; avatarUrl?: string } | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [collection, setCollection] = useState<UserCard[]>([]);
  const [yugiohCollection, setYugiohCollection] = useState<YugiohUserCard[]>([]);
  const [specialCollection, setSpecialCollection] = useState<SpecialPackClaim[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingListings, setLoadingListings] = useState(false);
  const [loadingCollection, setLoadingCollection] = useState(false);
  const [loadingYugiohCollection, setLoadingYugiohCollection] = useState(false);
  const [loadingSpecialCollection, setLoadingSpecialCollection] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [page, setPage] = useState(0);
  const [collectionPage, setCollectionPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [collectionHasMore, setCollectionHasMore] = useState(true);
  const [totalListings, setTotalListings] = useState(0);
  const [totalCollection, setTotalCollection] = useState(0);
  const [totalYugiohCards, setTotalYugiohCards] = useState(0);
  const [totalSold, setTotalSold] = useState(0);
  const [totalSpecialCards, setTotalSpecialCards] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const observer = useRef<IntersectionObserver>();
  const collectionObserver = useRef<IntersectionObserver>();
  
  // Use the card loading hook for listings
  const { handleCardLoad, isCardLoaded } = useCardLoadingState();

  // Organize special collection by categories
  const specialCategories = useMemo(() => {
    if (!specialCollection.length) return [];
    
    const categoryMap = new Map<string, { 
      id: number | null; 
      name: string; 
      color: string | null; 
      cards: SpecialCard[] 
    }>();
    
    // Add uncategorized category
    categoryMap.set('uncategorized', {
      id: null,
      name: 'Uncategorized',
      color: null,
      cards: []
    });
    
    specialCollection.forEach(pack => {
      pack.cards.forEach(card => {
        const categoryKey = card.categoryId?.toString() || 'uncategorized';
        const categoryName = card.categoryName || 'Uncategorized';
        const categoryColor = card.categoryColor || '#1976d2';
        
        if (!categoryMap.has(categoryKey)) {
          categoryMap.set(categoryKey, {
            id: card.categoryId || null,
            name: categoryName,
            color: categoryColor,
            cards: []
          });
        }
        
        categoryMap.get(categoryKey)!.cards.push(card);
      });
    });
    
    // Remove empty uncategorized category
    if (categoryMap.get('uncategorized')?.cards.length === 0) {
      categoryMap.delete('uncategorized');
    }
    
    return Array.from(categoryMap.values()).sort((a, b) => {
      if (a.name === 'Uncategorized') return 1;
      if (b.name === 'Uncategorized') return -1;
      return a.name.localeCompare(b.name);
    });
  }, [specialCollection]);

  const isOwnProfile = useMemo(() => authUser && profile && authUser.id === profile.userId, [authUser, profile]);

  const profileName = useMemo(() => {
    if (profile?.username) return `@${profile.username}`;
    if (isOwnProfile) return (authUser?.name || authUser?.email || '').toString();
    if (profile?.userId) return `User ${profile.userId.slice(0, 8)}`;
    return '';
  }, [profile, isOwnProfile, authUser?.name, authUser?.email]);

  const avatarLetter = useMemo(() => {
    const letter = isOwnProfile
      ? (authUser?.name?.[0] || authUser?.email?.[0] || profile?.username?.[0] || profile?.userId?.[0])
      : (profile?.username?.[0] || profile?.userId?.[0]);
    return (letter || '?').toUpperCase();
  }, [profile, isOwnProfile, authUser?.name, authUser?.email]);

  const avatarSrc = useMemo(() => {
    // Prefer API-generated avatar URL for consistency, fallback to Stack Auth profile image for own profile
    return profile?.avatarUrl || (isOwnProfile ? authUser?.image : null) || null;
  }, [profile?.avatarUrl, isOwnProfile, authUser?.image]);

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
        const urlFriendlyCanonical = canonical?.replace(/\s+/g, '-').replace(/[^a-zA-Z0-9\-_.]/g, '').toLowerCase();
        if (canonical && username !== urlFriendlyCanonical) {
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
      const rows: Listing[] = Array.isArray(json?.data) ? json.data.map((item: any) => {
        const normalized = normalizeCardData(item);
        // Ensure required fields for CardData compatibility
        return {
          ...normalized,
          id: item.id, // Preserve the original listing ID, not the card ID
          supertype: normalized.supertype || normalized.cardSupertype || 'Pokémon',
          type: normalized.type || normalized.cardType || 'Colorless',
          name: normalized.name || normalized.cardName || 'Unknown Card'
        };
      }) : [];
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

  const fetchCollection = useCallback(async () => {
    if (redirecting || !profile || !collectionHasMore) return;
    setLoadingCollection(true);
    try {
      const limit = 24;
      const res = await fetch(`/api/cards?userId=${encodeURIComponent(profile.userId)}&isPublic=true&limit=${limit}&offset=${collectionPage * limit}&view=summary`);
      if (!res.ok) throw new Error('Failed to load collection');
      const json = await res.json();
      const rows: UserCard[] = Array.isArray(json?.data) ? json.data.map((item: any) => {
        const normalized = normalizeCardData(item);
        return {
          ...normalized,
          id: item.id,
          supertype: normalized.supertype || item.cardSupertype || 'Pokémon',
          type: normalized.type || item.cardType || 'Colorless',
          name: normalized.name || item.cardName || 'Unknown Card',
          isPublic: item.isPublic,
          createdAt: item.createdAt
        };
      }) : [];
      setCollection(prev => {
        const existing = new Set(prev.map(c => c.id));
        const fresh = rows.filter(c => !existing.has(c.id));
        return [...prev, ...fresh];
      });
      setTotalCollection(Number(json?.total || 0));
      setCollectionHasMore(rows.length === limit);
      setCollectionPage(p => p + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load collection');
    } finally {
      setLoadingCollection(false);
    }
  }, [profile, collectionPage, collectionHasMore, redirecting]);

  const fetchYugiohCollection = useCallback(async () => {
    if (redirecting || !profile) return;
    setLoadingYugiohCollection(true);
    try {
      const res = await fetch(`/api/yugioh-cards?userId=${encodeURIComponent(profile.userId)}&limit=100`);
      if (!res.ok) throw new Error('Failed to load Yugioh collection');
      const json = await res.json();
      const cards: YugiohUserCard[] = Array.isArray(json?.cards) ? json.cards : [];
      setYugiohCollection(cards);
      setTotalYugiohCards(cards.length);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load Yugioh collection');
    } finally {
      setLoadingYugiohCollection(false);
    }
  }, [profile, redirecting]);

  const fetchSpecialCollection = useCallback(async () => {
    if (redirecting || !profile) return;
    setLoadingSpecialCollection(true);
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(profile.userId)}/special-collection`);
      if (!res.ok) throw new Error('Failed to load special collection');
      const json = await res.json();
      const specialPacks: SpecialPackClaim[] = Array.isArray(json?.collection) ? json.collection : [];
      setSpecialCollection(specialPacks);
      
      // Calculate total special cards
      const totalCards = specialPacks.reduce((sum, pack) => sum + pack.cards.length, 0);
      setTotalSpecialCards(totalCards);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load special collection');
    } finally {
      setLoadingSpecialCollection(false);
    }
  }, [profile, redirecting]);

  useEffect(() => {
    if (profile) {
      setListings([]);
      setCollection([]);
      setYugiohCollection([]);
      setSpecialCollection([]);
      setPage(0);
      setCollectionPage(0);
      setHasMore(true);
      setCollectionHasMore(true);
      setTotalListings(0);
      setTotalCollection(0);
      setTotalYugiohCards(0);
      setTotalSold(0);
      setTotalSpecialCards(0);
    }
  }, [profile?.userId]);

  useEffect(() => {
    if (!redirecting && profile && activeTab === 0) fetchListings();
  }, [profile, redirecting, fetchListings, activeTab]);

  useEffect(() => {
    if (!redirecting && profile && activeTab === 1) fetchCollection();
  }, [profile, redirecting, fetchCollection, activeTab]);

  useEffect(() => {
    if (!redirecting && profile && activeTab === 2) fetchYugiohCollection();
  }, [profile, redirecting, fetchYugiohCollection, activeTab]);

  useEffect(() => {
    if (!redirecting && profile && activeTab === 3) fetchSpecialCollection();
  }, [profile, redirecting, fetchSpecialCollection, activeTab]);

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

  const collectionLastItemRef = useCallback((node: HTMLElement | null) => {
    if (loadingCollection) return;
    if (collectionObserver.current) collectionObserver.current.disconnect();
    collectionObserver.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && collectionHasMore) {
        fetchCollection();
      }
    });
    if (node) collectionObserver.current.observe(node);
  }, [loadingCollection, collectionHasMore, fetchCollection]);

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
                {profileName || (loadingProfile ? 'Loading…' : username ? `@${username}` : 'Profile')}
              </Typography>
              <Stack direction="row" spacing={1} sx={{ mt: 1 }}>
                <Chip label={`${totalListings} listings`} size="small" />
                <Chip label={`${totalCollection} pokemon cards`} size="small" />
                {totalYugiohCards > 0 && <Chip label={`${totalYugiohCards} yugioh cards`} size="small" color="primary" />}
                {totalSpecialCards > 0 && <Chip label={`${totalSpecialCards} special cards`} size="small" color="secondary" />}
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
            )}
          </Stack>
        </Container>
      </Box>

      {/* Tabs */}
      <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Container maxWidth="xl">
          <Tabs 
            value={activeTab} 
            onChange={(_, newValue) => setActiveTab(newValue)}
            aria-label="profile tabs"
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="Listings" />
            <Tab label="Pokemon Collection" />
            <Tab label="Yu-Gi-Oh Collection" />
            <Tab 
              label={
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  PlayMore Collection
                  {totalSpecialCards > 0 && (
                    <Chip label={totalSpecialCards} size="small" color="secondary" />
                  )}
                </Box>
              }
            />
            {isOwnProfile && <Tab label="Print Orders" />}
          </Tabs>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 4 }}>
        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
        )}

        {/* Listings Tab */}
        {activeTab === 0 && (
          <>
            <Grid container spacing={3}>
              {listings.map((l, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={l.id} ref={index === listings.length - 1 ? (lastItemRef as any) : undefined}>
                  <LazyCardRenderer
                    card={l}
                    isLoaded={isCardLoaded(l.id)}
                    onLoad={() => handleCardLoad(l.id)}
                  >
                    <Card>
                      <CardActionArea component={Link} href={`/marketplace/${l.id}`}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: '#f8f9fa' }}>
                          <CardDisplayWrapper 
                            card={l} 
                            width="responsive"
                            fallbackContent={
                              <Skeleton variant="rectangular" width="100%" height={280} sx={{ borderRadius: 1 }} />
                            }
                          />
                        </Box>
                        <CardContent>
                          <Typography variant="subtitle1" fontWeight={700} noWrap>{l.name || l.cardName}</Typography>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                            <Chip size="small" label={l.type || l.cardType} />
                            <Chip size="small" color="success" label={`$${parseFloat(l.priceUsd || '0').toFixed(2)}`} />
                          </Stack>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </LazyCardRenderer>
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
        )}

        {/* Collection Tab */}
        {activeTab === 1 && (
          <>
            <Grid container spacing={3}>
              {collection.map((c, index) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={c.id} ref={index === collection.length - 1 ? (collectionLastItemRef as any) : undefined}>
                  <LazyCardRenderer
                    card={c}
                    isLoaded={isCardLoaded(c.id)}
                    onLoad={() => handleCardLoad(c.id)}
                  >
                    <Card>
                      <CardActionArea component={Link} href={`/gallery/${c.id}`}>
                        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: '#f8f9fa' }}>
                          <CardDisplayWrapper 
                            card={c} 
                            width="responsive"
                            fallbackContent={
                              <Skeleton variant="rectangular" width="100%" height={280} sx={{ borderRadius: 1 }} />
                            }
                          />
                        </Box>
                        <CardContent>
                          <Typography variant="subtitle1" fontWeight={700} noWrap>{c.name}</Typography>
                          <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                            <Chip size="small" label={c.type} />
                            {c.rarity && <Chip size="small" variant="outlined" label={c.rarity} />}
                          </Stack>
                          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                            Created {new Date(c.createdAt).toLocaleDateString()}
                          </Typography>
                        </CardContent>
                      </CardActionArea>
                    </Card>
                  </LazyCardRenderer>
                </Grid>
              ))}
            </Grid>
            {loadingCollection && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">Loading…</Typography>
              </Box>
            )}
            {!loadingCollection && collection.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" gutterBottom>No public cards</Typography>
                <Typography variant="body2" color="text.secondary">{profileName || 'This user'} hasn't shared any cards publicly yet.</Typography>
              </Box>
            )}
          </>
        )}

        {/* Yu-Gi-Oh Collection Tab */}
        {activeTab === 2 && (
          <>
            <Grid container spacing={3}>
              {yugiohCollection.map((card) => (
                <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
                  <Card>
                    <CardActionArea component={Link} href={`/yugioh-gallery/${card.id}`}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2, bgcolor: '#f8f9fa' }}>
                        <YugiohCardDisplayWrapper 
                          cardData={card.cardData}
                          width={280}
                          height={390}
                          showFrame={true}
                        />
                      </Box>
                      <CardContent>
                        <Typography variant="subtitle1" fontWeight={700} noWrap>
                          {card.cardData?.cardTitle || 'Untitled Card'}
                        </Typography>
                        <Stack direction="row" spacing={1} alignItems="center" sx={{ mt: 0.5 }}>
                          <Chip size="small" label={card.cardData?.cardType || 'Unknown'} />
                          {card.cardData?.cardSubtype && <Chip size="small" variant="outlined" label={card.cardData.cardSubtype} />}
                        </Stack>
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                          Created {new Date(card.createdAt).toLocaleDateString()}
                        </Typography>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
            {loadingYugiohCollection && (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">Loading Yu-Gi-Oh cards…</Typography>
              </Box>
            )}
            {!loadingYugiohCollection && yugiohCollection.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 8 }}>
                <Typography variant="h6" gutterBottom>No Yu-Gi-Oh cards</Typography>
                <Typography variant="body2" color="text.secondary">{profileName || 'This user'} hasn't created any Yu-Gi-Oh cards yet.</Typography>
              </Box>
            )}
          </>
        )}

        {/* PlayMore Collection Tab */}
        {activeTab === 3 && (
          <Box>
            <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', gap: 2 }}>
              <Typography variant="h5" fontWeight={700}>
                PlayMore Collection
              </Typography>
              <Chip label={`${totalSpecialCards} cards`} size="small" color="secondary" />
            </Box>
            
            {loadingSpecialCollection ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body2" color="text.secondary">Loading PlayMore collection…</Typography>
              </Box>
            ) : (
              <>
                {specialCategories.map((category) => (
                  <Box key={category.id || 'uncategorized'} sx={{ mb: 4 }}>
                    <Box sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Typography variant="h6" fontWeight={600}>
                        {category.name}
                      </Typography>
                      {category.color && (
                        <Box
                          sx={{
                            width: 12,
                            height: 12,
                            borderRadius: '50%',
                            backgroundColor: category.color,
                          }}
                        />
                      )}
                      <Chip label={`${category.cards.length} cards`} size="small" variant="outlined" />
                    </Box>
                    
                    <Grid container spacing={2}>
                      {category.cards.map((card) => (
                        <Grid item xs={12} sm={6} md={4} lg={3} key={card.id}>
                          <Card sx={{ height: '100%' }}>
                            <CardActionArea component={Link} href={`/special-collection/card/${card.id}`}>
                              <Box sx={{ position: 'relative' }}>
                                <CardMedia
                                  component="img"
                                  height="200"
                                  image={card.imageUrl}
                                  alt={card.cardName}
                                  sx={{ objectFit: 'cover' }}
                                />
                                {/* Rarity indicator */}
                                <Box
                                  sx={{
                                    position: 'absolute',
                                    top: 8,
                                    right: 8,
                                    backgroundColor: 'rgba(0, 0, 0, 0.7)',
                                    borderRadius: 1,
                                    px: 1,
                                    py: 0.5,
                                  }}
                                >
                                  <Typography variant="caption" color="white" fontWeight={600}>
                                    {card.rarity}
                                  </Typography>
                                </Box>
                              </Box>
                              <CardContent sx={{ pb: 1 }}>
                                <Typography variant="subtitle2" fontWeight={700} noWrap>
                                  {card.cardName}
                                </Typography>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                                  Claimed {new Date(card.claimedAt).toLocaleDateString()}
                                </Typography>
                              </CardContent>
                            </CardActionArea>
                          </Card>
                        </Grid>
                      ))}
                    </Grid>
                    
                    {category.cards.length === 0 && (
                      <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                        <Typography variant="body2">
                          No {category.name.toLowerCase()} cards claimed yet.
                        </Typography>
                      </Box>
                    )}
                  </Box>
                ))}
                
                {specialCategories.length === 0 && !loadingSpecialCollection && (
                  <Box sx={{ textAlign: 'center', py: 8 }}>
                    <Typography variant="h6" gutterBottom>No PlayMore Collection Cards</Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                      {isOwnProfile 
                        ? "You haven't claimed any special PlayMore collection cards yet." 
                        : `${profileName || 'This user'} hasn't claimed any PlayMore collection cards yet.`
                      }
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      PlayMore collection cards are special limited cards that can be claimed through special pack openings and events.
                    </Typography>
                  </Box>
                )}
              </>
            )}
          </Box>
        )}

        {/* Print Orders Tab */}
        {isOwnProfile && activeTab === 4 && (
          <Box>
            <PrintOrdersTable />
          </Box>
        )}
      </Container>
    </>
  );
}
