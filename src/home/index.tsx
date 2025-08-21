'use client';

import { FC, ReactNode, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Box, Button, Container, Stack, Typography, Grid, Card, CardContent, Divider, useTheme, Skeleton, Fade, useMediaQuery, Chip } from '@mui/material';
import { TrendingUp } from '@mui/icons-material';
import OpenPackButton from '../components/OpenPackButton';

type Cta = { label: string; href?: string; onClick?: () => void };
type Media = { src?: string; alt?: string; width?: number; height?: number };

function track(event: string, payload?: Record<string, unknown>) {
  if (typeof window !== 'undefined') {
    try {
      // GTM dataLayer
      // @ts-ignore
      window.dataLayer?.push({ event, ...payload });
      // GoatCounter basic
      // @ts-ignore
      window.goatcounter?.count({ path: location.pathname + '#' + event, title: document.title });
      // Custom analytics endpoint (non-blocking, ignored if unavailable)
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({
          event,
          ...payload,
          ts: new Date().toISOString(),
        }),
      }).catch(() => {});
    } catch (e) {
      // no-op
    }
  }
}

/* ------------------------------ Hero ------------------------------ */

export const Hero: FC<{
  headline: string;
  subhead: string;
  primary: Cta;
  secondary: Cta;
  media?: Media;
  variantId?: string;
}> = ({ headline, subhead, primary, secondary, media, variantId = 'v1' }) => {
  const theme = useTheme();
  const onPrimary = useCallback(() => {
    track('hero_cta_click', { cta: 'primary', variantId, label: primary.label });
    primary.onClick?.();
  }, [primary, variantId]);
  const onSecondary = useCallback(() => {
    track('hero_cta_click', { cta: 'secondary', variantId, label: secondary.label });
    secondary.onClick?.();
  }, [secondary, variantId]);

  return (
    <Box component="section" role="banner" sx={{ py: { xs: 6, md: 10 } }}>
      <Container maxWidth="lg">
        <Grid container spacing={6} alignItems="center">
          <Grid item xs={12} md={6}>
            <Typography component="h1" variant="h1" sx={{
              fontSize: { xs: '2rem', md: '3rem' },
              fontWeight: 800,
              lineHeight: 1.1,
              mb: 2,
              background: `linear-gradient(45deg, ${theme.palette.primary.main}, ${theme.palette.secondary.main})`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}>
              {headline}
            </Typography>
            <Typography variant="h6" color="text.secondary" sx={{ mb: 3, maxWidth: 640 }}>
              {subhead}
            </Typography>

            <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
              {primary.href ? (
                <Button
                  component={Link}
                  href={primary.href}
                  onClick={onPrimary}
                  variant="contained"
                  size="large"
                >
                  {primary.label}
                </Button>
              ) : (
                <OpenPackButton label={primary.label} variant="contained" size="large" onClick={onPrimary as any} />
              )}
              <Button
                component={secondary.href ? Link : 'button'}
                href={secondary.href as any}
                onClick={!secondary.href ? onSecondary : undefined}
                variant="text"
                size="large"
                color="secondary"
              >
                {secondary.label}
              </Button>
            </Stack>
          </Grid>

          <Grid item xs={12} md={6}>
            <Box sx={{ position: 'relative', textAlign: 'center' }}>
              <Box
                sx={{
                  position: 'relative',
                  display: 'inline-block',
                  maxWidth: 480,
                  width: '100%',
                  aspectRatio: media?.src ? `${media.width || 480}/${media.height || 320}` : '3/2',
                  borderRadius: 2,
                  overflow: 'hidden',
                  bgcolor: 'grey.100',
                }}
              >
                <Image
                  src={media?.src || '/assets/images/demoFull.png'}
                  alt={media?.alt || 'Interactive demo showing Pokemon card pack opening experience with AI-generated cards'}
                  width={media?.width || 480}
                  height={media?.height || 320}
                  priority
                  sizes="(max-width: 768px) 100vw, 480px"
                  style={{
                    borderRadius: 16,
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                  }}
                />
                <Chip
                  label={media?.src ? 'Live Demo' : 'Interactive Demo'}
                  size="small"
                  sx={{
                    position: 'absolute',
                    top: 16,
                    right: 16,
                    bgcolor: 'success.main',
                    color: 'white',
                    fontWeight: 600,
                    zIndex: 2,
                  }}
                />
                {!media?.src && (
                  <Box
                    sx={{
                      position: 'absolute',
                      bottom: 16,
                      left: 16,
                      right: 16,
                      bgcolor: 'rgba(255, 255, 255, 0.9)',
                      backdropFilter: 'blur(10px)',
                      borderRadius: 2,
                      p: 2,
                      zIndex: 2,
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <TrendingUp color="primary" fontSize="small" />
                      <Typography variant="caption" fontWeight={600}>
                        50,000+ cards created this month
                      </Typography>
                    </Stack>
                  </Box>
                )}
              </Box>
            </Box>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
};

/* ----------------------------- ProofBar ---------------------------- */

export const ProofBar: FC<{
  logos?: { src: string; alt: string; width?: number; height?: number }[];
  metrics?: { label: string; value: string }[];
}> = ({ logos = [], metrics = [] }) => {
  return (
    <Box component="section" aria-label="Trusted by" sx={{ py: 3, borderTop: '1px solid', borderBottom: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}>
      <Container maxWidth="lg">
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={3} alignItems="center" justifyContent="center" sx={{ flexWrap: 'wrap' }}>
            {logos.map((l, i) => (
              <Box key={i} sx={{ opacity: 0.8 }}>
                <Image src={l.src} alt={l.alt} width={l.width || 88} height={l.height || 28} />
              </Box>
            ))}
          </Stack>
          {metrics.length > 0 && (
            <Stack direction="row" spacing={3} sx={{ flexWrap: 'wrap' }}>
              {metrics.map((m, i) => (
                <Stack key={i} alignItems="center">
                  <Typography variant="h6" fontWeight={700}>{m.value}</Typography>
                  <Typography variant="body2" color="text.secondary">{m.label}</Typography>
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      </Container>
    </Box>
  );
};

/* --------------------------- FeatureGrid --------------------------- */

export const FeatureGrid: FC<{
  title: string;
  items: { icon?: ReactNode; title: string; description: string }[];
}> = ({ title, items }) => {
  return (
    <Box component="section" aria-labelledby="features-heading" sx={{ py: { xs: 6, md: 8 }, bgcolor: 'grey.50' }}>
      <Container maxWidth="lg">
        <Typography
          id="features-heading"
          component="h2"
          variant="h2"
          textAlign="center"
          sx={{ mb: { xs: 4, md: 6 } }}
        >
          {title}
        </Typography>
        <Grid container spacing={{ xs: 2, md: 3 }}>
          {items.map((f, i) => (
            <Grid item xs={12} sm={6} lg={3} key={i}>
              <Card
                sx={{
                  height: '100%',
                  p: { xs: 2, md: 3 },
                  display: 'flex',
                  flexDirection: 'column',
                  border: '1px solid',
                  borderColor: 'divider',
                  transition: 'all 0.2s ease-in-out',
                  '&:hover': {
                    borderColor: 'primary.main',
                    transform: 'translateY(-4px)',
                  },
                }}
              >
                <CardContent sx={{ p: 0, '&:last-child': { pb: 0 }, flex: 1, display: 'flex', flexDirection: 'column' }}>
                  <Box
                    sx={{
                      color: 'primary.main',
                      mb: 2,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 48,
                      height: 48,
                      bgcolor: 'primary.light',
                      borderRadius: 2,
                      opacity: 0.8,
                    }}
                  >
                    {f.icon}
                  </Box>
                  <Typography
                    component="h3"
                    variant="h6"
                    sx={{ fontWeight: 600, mb: 1 }}
                  >
                    {f.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ lineHeight: 1.6, flex: 1 }}
                  >
                    {f.description}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

/* ------------------------ CreatorSpotlights ------------------------ */

export const CreatorSpotlights: FC<{
  title: string;
  items: { avatarUrl?: string; byline: string; quote: string; metric?: string; href?: string }[];
}> = ({ title, items }) => {
  return (
    <Box component="section" aria-labelledby="spotlights-heading" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="lg">
        <Typography id="spotlights-heading" component="h2" variant="h2" textAlign="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Grid container spacing={3}>
          {items.map((s, i) => (
            <Grid item xs={12} md={4} key={i}>
              <Card sx={{ height: '100%' }}>
                <CardContent>
                  <Stack direction="row" spacing={2} alignItems="center" sx={{ mb: 2 }}>
                    <Box
                      sx={{
                        width: 40,
                        height: 40,
                        borderRadius: '50%',
                        backgroundColor: 'grey.200',
                        overflow: 'hidden',
                        flex: '0 0 auto',
                      }}
                      aria-label={s.byline}
                      role="img"
                    >
                      {s.avatarUrl && (
                        <Image src={s.avatarUrl} alt={s.byline} width={40} height={40} />
                      )}
                    </Box>
                    <Typography variant="subtitle2">{s.byline}</Typography>
                  </Stack>
                  <Typography component="blockquote" variant="body1" sx={{ mb: 1 }}>
                    “{s.quote}”
                  </Typography>
                  {s.metric && (
                    <Typography variant="caption" color="text.secondary">{s.metric}</Typography>
                  )}
                  {s.href && (
                    <Box sx={{ mt: 2 }}>
                      <Button
                        component={Link}
                        href={s.href}
                        variant="text"
                        onClick={() => track('spotlight_profile_click', { byline: s.byline })}
                      >
                        View profile
                      </Button>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

/* -------------------------- CommunityFeed -------------------------- */

export type FeedItem = {
  id: string;
  type: 'pack' | 'card' | 'listing';
  title: string;
  creator: { handle: string; avatarUrl?: string };
  metrics?: { likes?: number; views?: number; priceUsd?: number };
  ts?: string;
  href: string;
  allowlisted?: boolean;
};

export const CommunityFeed: FC<{
  title: string;
  items?: FeedItem[];
  empty?: ReactNode;
  loading?: boolean;
}> = ({ title, items = [], empty, loading = false }) => {
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  return (
    <Box component="section" aria-labelledby="community-feed-heading" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="lg">
        <Typography id="community-feed-heading" component="h2" variant="h2" textAlign="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        {loading ? (
          <Grid container spacing={3} role="status" aria-label="Loading recent community items">
            {Array.from({ length: 6 }, (_, i) => (
              <Grid item xs={12} sm={6} md={4} key={`skeleton-${i}`}>
                <Card
                  sx={{
                    height: 200, // Fixed height to prevent layout shift
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Skeleton
                        variant="circular"
                        width={28}
                        height={28}
                        animation={prefersReducedMotion ? false : 'pulse'}
                        sx={{ flexShrink: 0 }}
                      />
                      <Skeleton
                        variant="text"
                        width={120}
                        height={16}
                        animation={prefersReducedMotion ? false : 'pulse'}
                      />
                    </Stack>
                    <Skeleton
                      variant="text"
                      width="85%"
                      height={22}
                      animation={prefersReducedMotion ? false : 'pulse'}
                      sx={{ mt: 0.5 }}
                    />
                    <Skeleton
                      variant="text"
                      width="45%"
                      height={14}
                      animation={prefersReducedMotion ? false : 'pulse'}
                    />
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        ) : items.length === 0 ? (
          <Box textAlign="center" sx={{ py: 6 }}>
            {empty || (
              <Stack spacing={3} alignItems="center" sx={{ maxWidth: 480, mx: 'auto' }}>
                <Box
                  sx={{
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    bgcolor: 'primary.light',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: 0.7,
                  }}
                >
                  <TrendingUp sx={{ fontSize: 40, color: 'primary.main' }} />
                </Box>
                <Stack spacing={1} textAlign="center">
                  <Typography variant="h6" color="text.primary">
                    No community creations yet
                  </Typography>
                  <Typography color="text.secondary">
                    Be the first to share your Pokemon card creations with the community
                  </Typography>
                </Stack>
                <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap', justifyContent: 'center' }}>
                  <Button
                    component={Link}
                    href="/gallery/create-pack"
                    variant="contained"
                    size="large"
                  >
                    Create your first pack
                  </Button>
                  <Button
                    component={Link}
                    href="/gallery"
                    variant="outlined"
                    size="large"
                  >
                    Explore gallery
                  </Button>
                </Stack>
              </Stack>
            )}
          </Box>
        ) : (
          <Fade in timeout={300}>
            <Grid container spacing={3}>
              {items.map((it) => (
                <Grid item xs={12} sm={6} md={4} key={it.id}>
                  <Card
                    component={Link as any}
                    href={it.href}
                    onClick={() => track('community_item_click', { type: it.type, id: it.id })}
                    sx={{
                      textDecoration: 'none',
                      height: 200, // Fixed height to prevent layout shift
                      display: 'flex',
                      flexDirection: 'column',
                      cursor: 'pointer',
                      position: 'relative',
                      '&:focus-visible': {
                        outline: '2px solid',
                        outlineColor: 'primary.main',
                        outlineOffset: 2,
                      },
                    }}
                  >
                    <CardContent sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
                        <Box
                          sx={{
                            width: 28,
                            height: 28,
                            borderRadius: '50%',
                            bgcolor: 'grey.200',
                            overflow: 'hidden',
                            flexShrink: 0,
                          }}
                          role="img"
                          aria-label={`${it.creator.handle}'s avatar`}
                        >
                          {it.creator.avatarUrl && (
                            <Image
                              src={it.creator.avatarUrl}
                              alt={`${it.creator.handle}'s avatar`}
                              width={28}
                              height={28}
                            />
                          )}
                        </Box>
                        <Typography variant="body2" color="text.secondary">@{it.creator.handle}</Typography>
                        {it.allowlisted === false && (
                          <Chip
                            label="Pending review"
                            size="small"
                            variant="outlined"
                            color="warning"
                            sx={{ ml: 'auto', fontSize: '0.7rem', height: 20 }}
                          />
                        )}
                      </Stack>
                      <Typography
                        variant="subtitle1"
                        sx={{
                          mb: 1,
                          flex: 1,
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                          fontWeight: 500,
                        }}
                      >
                        {it.title}
                      </Typography>
                      {it.metrics && (
                        <Stack direction="row" spacing={1} sx={{ mt: 'auto' }}>
                          {it.metrics.views && (
                            <Typography variant="caption" color="text.secondary">
                              {it.metrics.views.toLocaleString()} views
                            </Typography>
                          )}
                          {it.metrics.likes && (
                            <Typography variant="caption" color="text.secondary">
                              {it.metrics.likes.toLocaleString()} likes
                            </Typography>
                          )}
                          {it.metrics.priceUsd && (
                            <Typography variant="caption" color="primary.main" fontWeight={600}>
                              ${it.metrics.priceUsd.toFixed(2)}
                            </Typography>
                          )}
                        </Stack>
                      )}
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Fade>
        )}
      </Container>
    </Box>
  );
};

/* -------------------------- HowItWorks ----------------------------- */

export const HowItWorks: FC<{
  title: string;
  steps: { title: string; body: string; icon?: ReactNode }[];
}> = ({ title, steps }) => {
  return (
    <Box component="section" aria-labelledby="how-heading" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="lg">
        <Typography id="how-heading" component="h2" variant="h2" textAlign="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Grid container spacing={3}>
          {steps.map((s, i) => (
            <Grid item xs={12} md={3} key={i}>
              <Stack spacing={1}>
                <Box sx={{ color: 'primary.main' }}>{s.icon}</Box>
                <Typography component="h3" variant="h6">{s.title}</Typography>
                <Typography variant="body2" color="text.secondary">{s.body}</Typography>
              </Stack>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

/* -------------------------- PricingPreview ------------------------- */

export const PricingPreview: FC<{
  title: string;
  plans: { name: string; blurb: string; href: string }[];
}> = ({ title, plans }) => {
  return (
    <Box component="section" aria-labelledby="pricing-heading" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="lg">
        <Typography id="pricing-heading" component="h2" variant="h2" textAlign="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Grid container spacing={3}>
          {plans.map((p, i) => (
            <Grid item xs={12} md={4} key={i}>
              <Card>
                <CardContent>
                  <Typography component="h3" variant="h6" sx={{ mb: 1 }}>{p.name}</Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{p.blurb}</Typography>
                  <Button component={Link} href={p.href} variant="contained" onClick={() => track('pricing_preview_click', { plan: p.name })}>
                    View details
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
};

/* -------------------------------- FAQ ------------------------------ */

export const FAQ: FC<{
  title: string;
  items: { q: string; a: string }[];
}> = ({ title, items }) => {
  return (
    <Box component="section" aria-labelledby="faq-heading" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="md">
        <Typography id="faq-heading" component="h2" variant="h2" textAlign="center" sx={{ mb: 4 }}>
          {title}
        </Typography>
        <Divider />
        <Stack sx={{ mt: 2 }}>
          {items.map((f, i) => (
            <Box key={i} sx={{ py: 2, borderBottom: '1px solid', borderColor: 'divider' }}>
              <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 600 }}>{f.q}</Typography>
              <Typography variant="body2" color="text.secondary">{f.a}</Typography>
            </Box>
          ))}
        </Stack>
      </Container>
    </Box>
  );
};

/* ----------------------------- FinalCTA ---------------------------- */

export const FinalCTA: FC<{
  headline: string;
  primary: Cta;
  secondary: Cta;
}> = ({ headline, primary, secondary }) => {
  return (
    <Box component="section" aria-label="Get started" sx={{ py: { xs: 6, md: 8 } }}>
      <Container maxWidth="md">
        <Stack spacing={2} alignItems="center" textAlign="center">
          <Typography component="h2" variant="h3">{headline}</Typography>
          <Stack direction="row" spacing={2} sx={{ flexWrap: 'wrap' }}>
            {primary.href ? (
              <Button component={Link} href={primary.href} variant="contained" size="large" onClick={() => track('final_cta_primary_click', { label: primary.label })}>
                {primary.label}
              </Button>
            ) : (
              <OpenPackButton label={primary.label} variant="contained" size="large" onClick={() => track('final_cta_primary_click', { label: primary.label })} />
            )}
            <Button component={Link} href={secondary.href || '#'} variant="text" size="large" onClick={() => track('final_cta_secondary_click', { label: secondary.label })}>
              {secondary.label}
            </Button>
          </Stack>
        </Stack>
      </Container>
    </Box>
  );
};

export default {};