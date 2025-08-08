import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../../../src/db';
import { boosterJobItems, boosterJobs, cards } from '../../../../../src/db/schema';
import { eq } from 'drizzle-orm';
import { stackServerApp } from '../../../../../stack';

// A lightweight worker endpoint: advances one queued item per call.
// Intended to be polled by the client or a background scheduler.

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await params;
    const jobId = Number(id);
    if (!jobId) return NextResponse.json({ error: 'Invalid job id' }, { status: 400 });

    // Load job and next item
    const [job] = await db.select().from(boosterJobs).where(eq(boosterJobs.id, jobId));
    if (!job) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Authn + authz: only the owner can progress their job
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (job.userId !== currentUser.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const items = await db.select().from(boosterJobItems).where(eq(boosterJobItems.jobId, jobId));
    const next = items.find((i) => i.status === 'queued');
    if (!next) {
      // Nothing to do; mark complete if all done
      const allDone = items.every((i) => i.status === 'completed' || i.status === 'failed');
      if (allDone && job.status !== 'completed') {
        await db
          .update(boosterJobs)
          .set({ status: 'completed', updatedAt: new Date() })
          .where(eq(boosterJobs.id, jobId));
      }
      return NextResponse.json({ done: true });
    }

    // 1) Generate card JSON via internal API
    await db
      .update(boosterJobItems)
      .set({ status: 'generating_card', updatedAt: new Date() })
      .where(eq(boosterJobItems.id, next.id));

    const baseUrl = new URL('/', request.url).origin;
    const pokemonName = next.pokemonName || 'Pikachu';
    const cardRes = await fetch(`${baseUrl}/api/generate-simple-card`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pokemonName }),
      cache: 'no-store',
    });
    if (!cardRes.ok) {
      await db
        .update(boosterJobItems)
        .set({ status: 'failed', error: `card ${cardRes.statusText}`, updatedAt: new Date() })
        .where(eq(boosterJobItems.id, next.id));
      return NextResponse.json({ advanced: true });
    }
    const cardJson = await cardRes.json();

    // 2) Generate image via internal API
    await db
      .update(boosterJobItems)
      .set({ status: 'generating_image', cardJson, updatedAt: new Date() })
      .where(eq(boosterJobItems.id, next.id));

    const prompt = `${cardJson.name} in dynamic trading card illustration`;
    const imgRes = await fetch(`${baseUrl}/api/generate-images`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, numberOfImages: 1 }),
      cache: 'no-store',
    });

    let imageDataUrl: string | undefined;
    if (imgRes.ok) {
      const imgJson = await imgRes.json();
      if (Array.isArray(imgJson.images) && imgJson.images[0]) {
        imageDataUrl = imgJson.images[0];
      }
    }

    // 3) Save card to cards table
    await db
      .update(boosterJobItems)
      .set({ status: 'saving', imageDataUrl, updatedAt: new Date() })
      .where(eq(boosterJobItems.id, next.id));

    const typeName = 'Colorless';
    const supertypeName = 'Pokémon';
    const subtypeName = undefined as string | undefined;

    const [created] = await db
      .insert(cards)
      .values({
        name: cardJson.name,
        type: typeName,
        supertype: supertypeName,
        subtype: subtypeName,
        hitpoints: cardJson.hitpoints,
        illustrator: cardJson.illustrator || 'PlayMore TCG',
        dexEntry: cardJson.dexEntry,
        description: 'Opened from Booster Pack',
        imageData: imageDataUrl ? { dataUrl: imageDataUrl } : null,
        isPublic: false,
        userId: job.userId,
      })
      .returning();

    await db
      .update(boosterJobItems)
      .set({ status: 'completed', createdCardId: created.id, updatedAt: new Date() })
      .where(eq(boosterJobItems.id, next.id));

    // Update job progress
    const updatedItems = await db.select().from(boosterJobItems).where(eq(boosterJobItems.jobId, jobId));
    const completed = updatedItems.filter((i) => i.status === 'completed').length;
    await db.update(boosterJobs).set({ completedItems: completed, status: 'processing', updatedAt: new Date() }).where(eq(boosterJobs.id, jobId));

    return NextResponse.json({ advanced: true, itemId: next.id });
  } catch (e) {
    return NextResponse.json({ error: 'Worker failed' }, { status: 500 });
  }
}


