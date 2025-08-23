import Head from 'next/head';
import { FC, useMemo } from 'react';

interface SEOProps {
  description: string;
  title?: string;
  siteTitle?: string;
  fullTitle?: string;
  image?: string;
  url?: string;
  type?: string;
  keywords?: string;
}

const SEO: FC<SEOProps> = ({
  description,
  title,
  siteTitle = 'PlayMoreTCG.com',
  fullTitle,
  image = 'https://playmoretcg.com/assets/images/banner.png',
  url,
  type = 'website',
  keywords = 'Pokemon cards, AI card generator, custom Pokemon cards, TCG creator, card maker, booster packs',
}) => {
  const finalTitle = useMemo<string>(
    () => fullTitle ?? `${title} | ${siteTitle}`,
    [fullTitle, title, siteTitle],
  );

  return (
    <Head>
      <title>{finalTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta
        name="viewport"
        content="width=device-width, initial-scale=1, shrink-to-fit=no"
      />
      <meta name="theme-color" content="#007AFF" />
      <meta name="color-scheme" content="light dark" />

      {/* Canonical URL */}
      {url && <link rel="canonical" href={url} />}

      {/* Open Graph */}
      <meta property="og:type" content={type} />
      <meta property="og:title" content={finalTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:site_name" content={siteTitle} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta
        property="og:image:alt"
        content="PlayMoreTCG - AI-powered Pokemon card creator"
      />
      {url && <meta property="og:url" content={url} />}

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:title" content={finalTitle} />
      <meta property="twitter:description" content={description} />
      <meta property="twitter:image" content={image} />
      <meta
        property="twitter:image:alt"
        content="PlayMoreTCG - AI-powered Pokemon card creator"
      />

      {/* Apple */}
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content={siteTitle} />

      {/* PWA */}
      <link rel="icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
      <link rel="manifest" href="/manifest.json" />
    </Head>
  );
};

export { SEO };
export default SEO;
