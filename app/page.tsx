'use client';
export const dynamic = 'force-dynamic';
export const fetchCache = 'force-no-store';

import { FC, useEffect, useState } from 'react';
import { SEO } from '@layout';
import { AutoAwesome, Speed, Palette, Share, ExpandMore, ExpandLess } from '@mui/icons-material';
import NextDynamic from 'next/dynamic';
import {
  Hero,
  FeatureGrid,
  CreatorSpotlights,
  HowItWorks,
  PricingPreview,
  FAQ,
  FinalCTA,
} from '../src/home';
import type { FeedItem } from '../src/home';

// Lazy-load below-the-fold CommunityFeed to keep critical JS small
const CommunityFeed = NextDynamic(
  () => import('../src/home').then((m) => m.CommunityFeed),
  { ssr: true, loading: () => null },
);

const HomePage: FC = () => {
  const [feed, setFeed] = useState<FeedItem[] | null>(null);
  useEffect(() => {
    let alive = true;
    fetch('/api/home-feed')
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        setFeed(Array.isArray(d?.data) ? d.data : []);
      })
      .catch(() => {
        if (!alive) return;
        setFeed([]);
      });
    return () => {
      alive = false;
    };
  }, []);
  return (
    <>
      <SEO
        title="Create AI-Powered Trading Card Packs | PlayMoreTCG"
        description="Join 50,000+ creators using our intuitive AI tools to generate stunning custom  cards. Start with templates, customize with ease, and share with the community."
        keywords="AI Trading card generator, custom Trading cards, TCG creator tool, booster pack maker, Trading card design, AI card art generator"
        image="https://playmoretcg.com/assets/images/banner.png"
        url="https://playmoretcg.com"
      />

      {/* Hero: clear value prop and dual CTAs */}
      <Hero
        headline="Create AI-powered Pokémon card packs in seconds"
        subhead="Join 50,000+ creators using our intuitive tools to generate stunning custom cards. Start with templates, then unleash your creativity."
        primary={{ label: 'Start creating for free', href: '/gallery/create-pack' }}
        secondary={{ label: 'Sign in to save work', href: '/signin' }}
        media={{
          src: '/assets/images/demoFull.png',
          alt: 'Interactive demo showing Trading card pack opening experience with AI-generated cards',
          width: 480,
          height: 320,
        }}
      />

      {/* Benefits and top features */}
      <FeatureGrid
        title="Why creators choose PlayMoreTCG"
        items={[
          {
            icon: <Speed />,
            title: 'Fast start',
            description: 'Go from idea to first pack in under 60 seconds—no design skills needed.',
          },
          {
            icon: <AutoAwesome />,
            title: 'Quality cards',
            description: 'Styled prompts and templates keep layouts consistent and shareable.',
          },
          {
            icon: <Palette />,
            title: 'Creator tools',
            description: 'Publish packs, track engagement, and grow your audience.',
          },
          {
            icon: <Share />,
            title: 'Share and grow',
            description: 'Easy links and embeds for forums and social posts.',
          },
        ]}
      />

      {/* Creator testimonials replacing trust logos */}
      <CreatorSpotlights
        title="What creators say"
        items={[
          {
            byline: 'Riley M. • Streamer',
            quote: 'I opened a themed pack for my stream—chat loved the pulls.',
            href: '/gallery',
          },
          {
            byline: 'Sam K. • Hobby artist',
            quote: 'The guided prompts helped me get consistent art fast.',
            href: '/gallery',
          },
        ]}
      />

      {/* Community feed with loading skeletons and empty states */}
      <CommunityFeed
        title="See what creators are making right now"
        items={feed ?? []}
        loading={feed === null}
      />

      {/* How it works / onboarding overview */}
      <HowItWorks
        title="How it works"
        steps={[
          { title: 'Pick a theme or template', body: 'Start fast with guided prompts and proven styles.' },
          { title: 'Open a demo pack and generate cards', body: 'Preview results instantly with consistent layouts.' },
          { title: 'Customize and publish your pack', body: 'Tweak art and details, then publish with confidence.' },
          { title: 'Share and get feedback', body: 'Invite your audience, collect reactions, and iterate.' },
        ]}
      />

      {/* Pricing preview with path to full details */}
      <PricingPreview
        title="Start free. Pay only when you generate."
        plans={[
          { name: 'Starter', blurb: 'Pay-as-you-go credits for first-time creators.', href: '/credits' },
          { name: 'Creator', blurb: 'Bundle credits and unlock creator tools.', href: '/credits' },
          { name: 'Pro', blurb: 'High-volume tools and priority resources.', href: '/credits' },
        ]}
      />

      {/* FAQ for customers and creators */}
      <FAQ
        title="Frequently asked questions"
        items={[
          { q: 'Do I need design skills?', a: 'No—templates and guided prompts help you get great results.' },
          { q: 'Can I sell my packs?', a: 'Yes—listings are supported. Fees are shown before you publish.' },
          { q: 'How is AI used?', a: 'We generate art concepts and assist with layouts; you approve before publishing.' },
          { q: 'What about content safety?', a: 'We moderate featured content; see our community standards.' },
          { q: 'Refunds?', a: 'Unused credits are refundable within 14 days in supported regions.' },
          { q: 'Are my cards mine?', a: 'You control distribution of your outputs, subject to our terms.' },
        ]}
      />

      {/* Final conversion block with dual CTAs */}
      <FinalCTA
        headline="Ready to start creating?"
        primary={{ label: 'Sign in to start creating', href: '/signin' }}
        secondary={{ label: 'Try a demo', href: '/gallery/create-pack' }}
      />
    </>
  );
};

export default HomePage;
