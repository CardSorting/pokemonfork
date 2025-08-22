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
        headline="Create AI-powered Trading card packs in seconds"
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
        title="Everything you need to know"
        items={[
          { 
            q: 'How quickly can I start creating professional cards?', 
            a: 'Start creating in under 60 seconds! Our AI-powered templates and guided prompts mean you can produce studio-quality cards immediately—no design skills, software, or learning curve required. Perfect for beginners and professionals alike.' 
          },
          { 
            q: 'What makes PlayMoreTCG the ultimate card creation platform?', 
            a: 'We\'re the only platform that combines enterprise-grade AI art generation, professional templates, built-in monetization, and a thriving creator community. You get the speed of AI with the quality of professional design studios, plus tools to build your audience and income.' 
          },
          { 
            q: 'How much can I earn from my card creations?', 
            a: 'Our top creators earn $500-2000+ monthly! Sell individual cards ($2-15 each) or complete packs ($10-50). We handle all payments, licensing, and distribution while you keep 85% of sales. Plus, earn from community engagement and brand partnerships.' 
          },
          { 
            q: 'Is the AI-generated art truly original and safe to use?', 
            a: '100% original and copyright-safe! Our AI creates completely unique artwork based on your specifications. No stock images or copyrighted content—every piece is generated fresh for your project. We also provide licensing certificates for commercial use.' 
          },
          { 
            q: 'What support and resources do you provide creators?', 
            a: 'Full creator support ecosystem: 24/7 help desk, video tutorials, creator workshops, community challenges, and one-on-one mentoring. Plus, access to our exclusive creator network with 50,000+ active members for collaboration and growth.' 
          },
          { 
            q: 'Can I use my cards for commercial projects and branding?', 
            a: 'Absolutely! You own full commercial rights to your creations. Use them for merchandise, branding, content creation, or resale. We provide licensing tools, trademark protection, and even help you establish your own card brand or business.' 
          },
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
