import { NextRequest, NextResponse } from 'next/server';
import { cardQueries } from '../../../../src/db/queries/cards';
import { dbUtils } from '../../../../src/db/utils';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const url = searchParams.get('url');
    const maxwidth = Number(searchParams.get('maxwidth') || '0') || undefined;
    const maxheight = Number(searchParams.get('maxheight') || '0') || undefined;

    if (!url) {
      return NextResponse.json({ error: 'Missing url' }, { status: 400 });
    }

    const parsed = new URL(url);
    // Accept `/gallery/:id` and `/u/:username/card/:id`
    const parts = parsed.pathname.split('/').filter(Boolean);
    let id: number | null = null;
    if (parts[0] === 'gallery' && parts[1]) {
      id = Number(parts[1]);
    } else if (parts[0] === 'u' && parts[2] === 'card' && parts[3]) {
      id = Number(parts[3]);
    }

    if (!id || Number.isNaN(id)) {
      return NextResponse.json({ error: 'Unsupported url' }, { status: 400 });
    }

    dbUtils.validateEnv();
    const card = await cardQueries.getById(id);
    if (!card || !card.isPublic) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const title = `${card.name} - Pokémon Card`;
    const primaryImage = (card.imageData as any)?.dataUrl || (Array.isArray((card.imageData as any)?.generated) ? (card.imageData as any).generated?.[0] : undefined);
    const thumb = Array.isArray((card.imageData as any)?.thumbs) ? (card.imageData as any).thumbs?.[0] : undefined;
    const embedUrl = `${SITE_URL}/embed/card/${card.id}`;

    const width = Math.min(maxwidth || 420, 600);
    const height = Math.min(maxheight || 680, 1000);

    const html = `<iframe src="${embedUrl}" width="${width}" height="${height}" frameborder="0" allowfullscreen loading="lazy" style="max-width:100%;border:0;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,0.15);"></iframe>`;

    const response = {
      version: '1.0',
      type: 'rich',
      provider_name: 'PlayMore TCG',
      provider_url: SITE_URL,
      title,
      author_name: card.illustrator || 'PlayMore TCG',
      thumbnail_url: thumb || primaryImage || `${SITE_URL}/assets/images/metaImage.png`,
      thumbnail_width: (card.imageData as any)?.width || 800,
      thumbnail_height: (card.imageData as any)?.height || 1100,
      cache_age: 60 * 60,
      width,
      height,
      html,
    };

    return NextResponse.json(response, {
      headers: {
        'Cache-Control': 'public, max-age=300, s-maxage=600, stale-while-revalidate=1200',
        Vary: 'Accept-Encoding'
      },
    });
  } catch (error) {
    console.error('oEmbed error', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}


