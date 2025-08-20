import { cardQueries } from '../../../../../src/db/queries/cards';
import { dbUtils } from '../../../../../src/db/utils';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com';

export default async function Head(context: { params: Promise<{ id: string; username: string }> }) {
  const params = await context.params;
  const id = Number(params.id);
  let title = 'Card | PlayMore TCG';
  let description = 'Create and share custom Pokémon cards with PlayMore TCG.';
  let image: string | undefined = undefined;
  let thumb: string | undefined = undefined;
  let width: number | undefined = undefined;
  let height: number | undefined = undefined;

  try {
    dbUtils.validateEnv();
    if (!Number.isNaN(id)) {
      const card = await cardQueries.getById(id);
      if (card && card.isPublic) {
        title = `${card.name} - Pokémon Card | PlayMore TCG`;
        description = card.description || `Check out ${card.name}, a custom ${card.type}-type Pokémon card.`;
        image = (card.imageData as any)?.dataUrl || (Array.isArray((card.imageData as any)?.generated) ? (card.imageData as any).generated?.[0] : undefined);
        thumb = Array.isArray((card.imageData as any)?.thumbs) ? (card.imageData as any).thumbs?.[0] : undefined;
        width = (card.imageData as any)?.width;
        height = (card.imageData as any)?.height;
      }
    }
  } catch {}

  const canonicalUrl = `${SITE_URL}/gallery/${params.id}`;
  const currentUrl = `${SITE_URL}/u/${encodeURIComponent(params.username)}/card/${params.id}`;
  const ogImage = image || thumb || `${SITE_URL}/assets/images/metaImage.png`;
  const twitterCard = 'summary_large_image';
  const oembedUrl = `${SITE_URL}/api/oembed?url=${encodeURIComponent(canonicalUrl)}`;

  return (
    <>
      <title>{title}</title>
      <meta name="description" content={description} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:type" content="article" />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content="PlayMore TCG" />
      <meta property="og:image" content={ogImage} />
      {width ? <meta property="og:image:width" content={String(width)} /> : null}
      {height ? <meta property="og:image:height" content={String(height)} /> : null}
      <meta name="twitter:card" content={twitterCard} />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />
      <link rel="alternate" type="application/json+oembed" href={oembedUrl} />
    </>
  );
}


