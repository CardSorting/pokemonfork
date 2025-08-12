import { NextRequest, NextResponse } from 'next/server';
import { cardLikeQueries } from '../../../../../src/db/queries';
import { dbUtils } from '../../../../../src/db/utils';
import { stackServerApp } from '../../../../../stack';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    dbUtils.validateEnv();
    const { id } = await params;
    const cardId = parseInt(id, 10);
    if (Number.isNaN(cardId)) return NextResponse.json({ success: false, error: 'Invalid card id' }, { status: 400 });
    const count = await cardLikeQueries.count(cardId);
    const currentUser = await stackServerApp.getUser();
    const isLiked = currentUser ? await cardLikeQueries.isLiked(cardId, currentUser.id) : false;
    return NextResponse.json({ success: true, data: { count, isLiked } });
  } catch (e) {
    console.error('[likes] GET error', e);
    return NextResponse.json({ success: false, error: 'Failed to fetch likes' }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    dbUtils.validateEnv();
    const currentUser = await stackServerApp.getUser();
    if (!currentUser) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    const { id } = await params;
    const cardId = parseInt(id, 10);
    if (Number.isNaN(cardId)) return NextResponse.json({ success: false, error: 'Invalid card id' }, { status: 400 });
    const body = await request.json().catch(() => ({}));
    const action = (body?.action || '').toString();
    if (action === 'like') {
      await cardLikeQueries.like(cardId, currentUser.id);
    } else if (action === 'unlike') {
      await cardLikeQueries.unlike(cardId, currentUser.id);
    } else {
      return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
    const count = await cardLikeQueries.count(cardId);
    const isLiked = await cardLikeQueries.isLiked(cardId, currentUser.id);
    return NextResponse.json({ success: true, data: { count, isLiked } });
  } catch (e) {
    console.error('[likes] POST error', e);
    return NextResponse.json({ success: false, error: 'Failed to update like' }, { status: 500 });
  }
}


