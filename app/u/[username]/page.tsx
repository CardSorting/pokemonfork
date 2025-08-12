'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Avatar, Box, Button, Chip, Container, Grid, Stack, Typography, Alert } from '@mui/material';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@stackframe/stack';
import NextDynamic from 'next/dynamic';
import { SEO } from '@layout';
import Routes from '@routes';

const GalleryCard = NextDynamic(() => import('../../../src/components/GalleryCard'), {
  loading: () => null,
});

type PublicCard = {
  id: number;
  name: string;
  type: string;
  subtype: string | null;
  supertype: string;
  rarity: string | null;
  hitpoints: number | null;
  isPublic: boolean | null;
  createdAt: string | null;
  primaryImage?: string | null;
  primaryThumb?: string | null;
};

export default function UserProfilePage() {
  const params = useParams();
  const router = useRouter();
  const authUser = useUser();
  const username = (params?.username as string) || '';

  const [profile, setProfile] = useState<{ userId: string; username: string; createdAt?: string; followers?: number; following?: number; isFollowing?: boolean } | null>(null);
  const [cards, setCards] = useState<PublicCard[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingCards, setLoadingCards] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [redirecting, setRedirecting] = useState(false);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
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

  const avatarSrc = useMemo(() => (isOwnProfile ? (authUser?.profileImageUrl || null) : null), [isOwnProfile, authUser?.profileImageUrl]);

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

  const fetchCards = useCallback(async () => {
    if (redirecting || !profile || !hasMore) return;
    setLoadingCards(true);
    try {
      const limit = 24;
      const res = await fetch(`/api/cards?userId=${encodeURIComponent(profile.userId)}&isPublic=true&limit=${limit}&offset=${page * limit}&view=summary`);
      if (!res.ok) throw new Error('Failed to load cards');
      const json = await res.json();
      setCards(prev => {
        const existing = new Set(prev.map(c => c.id));
        const fresh = (json.data as PublicCard[]).filter(c => !existing.has(c.id));
        return [...prev, ...fresh];
      });
      setHasMore(json.data.length === limit);
      setPage(p => p + 1);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load cards');
    } finally {
      setLoadingCards(false);
    }
  }, [profile, page, hasMore]);

  useEffect(() => {
    if (profile) {
      setCards([]);
      setPage(0);
      setHasMore(true);
    }
  }, [profile?.userId]);

  useEffect(() => {
    if (!redirecting && profile) fetchCards();
  }, [profile, redirecting]);

  // Canonicalize URL: if handle is a userId and username exists, redirect to /u/username
  // Note: canonical redirect is handled immediately after profile load above

  const lastCardRef = useCallback((node: HTMLElement | null) => {
    if (loadingCards) return;
    if (observer.current) observer.current.disconnect();
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        fetchCards();
      }
    });
    if (node) observer.current.observe(node);
  }, [loadingCards, hasMore, fetchCards]);

  return (
    <>
      <SEO title={profile?.username ? `@${profile.username} • Collection` : 'Profile'} description="Explore user collections and cards." />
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
                <Chip label={`${cards.length} cards`} size="small" />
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
            {cards.map((card, index) => {
                const item = (
                <Grid item xs={12} sm={6} md={4} lg={3} key={card.id} ref={index === cards.length - 1 ? lastCardRef : undefined as any}>
                  <GalleryCard 
                    card={card as any} 
                    socialMode={true}
                    detailsHrefOverride={`${Routes.Profile(profile!.username || profile!.userId)}/card/${card.id}`}
                  />
                </Grid>
              );
              return item;
            })}
          </Grid>
          {loadingCards && (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Typography variant="body2" color="text.secondary">Loading…</Typography>
            </Box>
          )}
          {!loadingCards && cards.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" gutterBottom>No public cards yet</Typography>
              <Typography variant="body2" color="text.secondary">Once {profileName || 'this user'} publishes cards, they will appear here.</Typography>
            </Box>
          )}
        </>
      </Container>
    </>
  );
}


