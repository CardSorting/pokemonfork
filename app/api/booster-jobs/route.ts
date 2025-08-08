import { NextRequest, NextResponse } from 'next/server';
import { db } from '../../../src/db';
import { boosterJobItems, boosterJobs } from '../../../src/db/schema';
import { eq } from 'drizzle-orm';
import { stackServerApp } from '../../../stack';

type CreateBoosterJobRequest = {
  packSize?: number;
  pokemonNames?: string[];
};

export async function POST(request: NextRequest) {
  try {
    const { packSize = 10, pokemonNames = [] } = (await request.json().catch(() => ({}))) as CreateBoosterJobRequest;

    // Authenticate via Stack session cookie
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const jobInsert = await db.insert(boosterJobs).values({
      userId: currentUser.id,
      status: 'queued',
      totalItems: Math.max(1, Math.min(20, Math.floor(packSize))),
      completedItems: 0,
    }).returning();
    const job = jobInsert[0];

    // Determine names: use provided or pull from configured Pokédex cache
    let pool = pokemonNames;
    if (!pool.length) {
      const sourceUrl = process.env.POKEDEX_SPECIES_URL || `${new URL('/', request.url).origin}/api/pokedex-cache`;
      try {
        const res = await fetch(sourceUrl, { cache: 'no-store' });
        const json = await res.json();
        if (Array.isArray(json.names)) pool = json.names as string[];
      } catch {
        // fallback to a few popular names
        pool = ['Pikachu','Charmander','Bulbasaur','Squirtle','Eevee','Gengar','Mewtwo'];
      }
    }

    const pick = (arr: string[]) => arr[Math.floor(Math.random() * arr.length)];
    const namesForPack = Array.from({ length: job.totalItems }, () => pick(pool));

    // Create placeholder items with assigned names and rarity slots
    const slots = Array.from({ length: job.totalItems }, (_, i) => ({ index: i, slot: i === job.totalItems - 1 ? 'rare' : i >= job.totalItems - 4 ? 'uncommon' : 'common' }));
    await db.insert(boosterJobItems).values(
      slots.map((s) => ({
        jobId: job.id,
        index: s.index,
        slot: s.slot,
        pokemonName: namesForPack[s.index] || 'Pikachu',
        // status omitted -> defaults to 'queued'
      })) as any,
    );

    return NextResponse.json({ success: true, jobId: job.id });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const jobId = Number(searchParams.get('jobId'));
    if (!jobId) return NextResponse.json({ error: 'Missing jobId' }, { status: 400 });

    const [job] = await db.select().from(boosterJobs).where(eq(boosterJobs.id, jobId));
    if (!job) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Ensure the requester is the owner
    const currentUser = await stackServerApp.getUser({ tokenStore: request });
    if (!currentUser) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (job.userId !== currentUser.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

    const items = await db.select().from(boosterJobItems).where(eq(boosterJobItems.jobId, jobId));
    return NextResponse.json({ job, items });
  } catch (e) {
    return NextResponse.json({ error: 'Failed to load job' }, { status: 500 });
  }
}


