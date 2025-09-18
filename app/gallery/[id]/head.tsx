import type { Metadata } from 'next';
import { cardQueries } from '../../../src/db/queries/cards';
import { dbUtils } from '../../../src/db/utils';
import { generateCardStructuredData, generateBreadcrumbStructuredData } from '../../../src/utils/seo';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com';

export default async function Head(context: { params: Promise<{ id: string }> }) {
  const params = await context.params;
  const id = Number(params.id);
  let title = 'Card | PlayMore TCG';
  let description = 'Create and share custom Pokémon cards with PlayMore TCG.';
  let image: string | undefined = undefined;
  let thumb: string | undefined = undefined;
  let width: number | undefined = undefined;
  let height: number | undefined = undefined;
  let card: any = null;
  let structuredData: any = null;

  try {
    dbUtils.validateEnv();
    if (!Number.isNaN(id)) {
      card = await cardQueries.getById(id);
      if (card && card.isPublic) {
        title = `${card.name} - Pokémon Card | PlayMore TCG`;
        description = card.description || `Check out ${card.name}, a custom ${card.type}-type Pokémon card created with AI.`;
        image = (card.imageData as any)?.dataUrl || (Array.isArray((card.imageData as any)?.generated) ? (card.imageData as any).generated?.[0] : undefined);
        thumb = Array.isArray((card.imageData as any)?.thumbs) ? (card.imageData as any).thumbs?.[0] : undefined;
        width = (card.imageData as any)?.width;
        height = (card.imageData as any)?.height;

        // Generate structured data for the card
        structuredData = generateCardStructuredData({
          name: card.name,
          description: card.description || `Custom ${card.type}-type Pokémon card`,
          image: image || thumb || `${SITE_URL}/assets/images/metaImage.png`,
          cardId: String(card.id),
          type: card.type || 'Pokemon',
          rarity: card.rarity,
          illustrator: card.illustrator,
          creator: card.creatorName || 'PlayMore TCG',
          dateCreated: card.createdAt || new Date().toISOString()
        });

        // Generate breadcrumb structured data
        const breadcrumbData = generateBreadcrumbStructuredData({
          items: [
            { name: 'Home', url: SITE_URL },
            { name: 'Gallery', url: `${SITE_URL}/monster-gallery` },
            { name: card.name, url: `${SITE_URL}/monster-gallery/${params.id}` }
          ]
        });

        structuredData = [structuredData, breadcrumbData];
      }
    }
  } catch {}

  const url = `${SITE_URL}/monster-gallery/${params.id}`;
  const ogImage = image || thumb || `${SITE_URL}/assets/images/metaImage.png`;
  const twitterCard = 'summary_large_image';
  const oembedUrl = `${SITE_URL}/api/oembed?url=${encodeURIComponent(url)}`;

  // Enhanced keywords based on card data
  const keywords = card ? [
    card.name,
    'Monster card',
    'custom card',
    card.type,
    card.rarity,
    'AI generated',
    'digital trading card',
    'PlayMore TCG'
  ].filter(Boolean).join(', ') : 'Monster cards, custom cards, AI generated, digital trading cards, PlayMore TCG';

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={card?.creatorName || 'PlayMore TCG'} />
      <meta name="robots" content="index, follow" />
      <meta name="language" content="English" />
      
      <link rel="canonical" href={url} />
      
      {/* Open Graph */}
      <meta property="og:type" content="article" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:site_name" content="PlayMore TCG" />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content={width ? String(width) : "1200"} />
      <meta property="og:image:height" content={height ? String(height) : "630"} />
      <meta property="og:image:alt" content={`${card?.name || 'Monster'} card - PlayMore TCG`} />
      <meta property="og:locale" content="en_US" />
      
      {/* Article-specific Open Graph tags */}
      {card && (
        <>
          <meta property="article:published_time" content={card.createdAt || new Date().toISOString()} />
          <meta property="article:modified_time" content={card.updatedAt || card.createdAt || new Date().toISOString()} />
          <meta property="article:author" content={card.creatorName || 'PlayMore TCG'} />
          <meta property="article:section" content="Trading Cards" />
          <meta property="article:tag" content="Pokemon" />
          <meta property="article:tag" content={card.type || 'Card'} />
          {card.rarity && <meta property="article:tag" content={card.rarity} />}
        </>
      )}
      
      {/* Twitter */}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <meta name="twitter:image:alt" content={`${card?.name || 'Pokemon'} card - PlayMore TCG`} />
      <meta name="twitter:site" content="@playmoretcg" />
      <meta name="twitter:creator" content="@playmoretcg" />
      
      <link rel="alternate" type="application/json+oembed" href={oembedUrl} />
      
      {/* Structured Data */}
      {structuredData && (
        <>
          {Array.isArray(structuredData) ? (
            structuredData.map((data, index) => (
              <script
                key={index}
                type="application/ld+json"
                dangerouslySetInnerHTML={{
                  __html: JSON.stringify(data)
                }}
              />
            ))
          ) : (
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify(structuredData)
              }}
            />
          )}
        </>
      )}
    </>
  );
}


