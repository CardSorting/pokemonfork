import { NextRequest, NextResponse } from 'next/server';
import { auth } from '../../../auth';
import { withSpamPrevention, defaultSpamConfig } from '../../../src/middleware/spam-prevention-new';

// Custom spam configuration for MTG card creation
const mtgCardSpamConfig = {
  ...defaultSpamConfig,
  maxRequestsPerMinute: 5, // 5 cards per minute
  maxRequestsPerHour: 30,  // 30 cards per hour
  maxRequestsPerDay: 200,  // 200 cards per day
  minContentLength: 5,     // Minimum name length
  maxContentLength: 2000,  // Maximum total content length (name + text + flavor)
  // Enable all intelligent features
  enableAdaptiveThresholds: true,
  enableUserReputation: true,
  enableContentQualityScoring: true,
  enableBehavioralAnalysis: true,
  enableAnomalyDetection: true,
  // Profanity detection
  enableProfanityFilter: true,
  profanityAction: 'block' as const, // Block submissions with profanity
  profanityThreshold: 0,    // Any profanity triggers action
};

interface MTGCardData {
  name: string;
  manaCost?: string;
  type: string;
  text?: string;
  flavorText?: string;
  power?: string;
  toughness?: string;
  loyalty?: string;
  rarity: string;
  set?: string;
  artist?: string;
  layout: string;
}

async function handleMTGCardPost(req: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await req.json();
    const cardData: MTGCardData = body;

    // Validate required fields
    if (!cardData.name?.trim()) {
      return NextResponse.json({ error: 'Card name is required' }, { status: 400 });
    }

    if (!cardData.type?.trim()) {
      return NextResponse.json({ error: 'Card type is required' }, { status: 400 });
    }

    // Validate card data structure
    if (cardData.type.toLowerCase().includes('creature')) {
      if (!cardData.power || !cardData.toughness) {
        return NextResponse.json({ 
          error: 'Creatures must have power and toughness' 
        }, { status: 400 });
      }
    }

    if (cardData.type.toLowerCase().includes('planeswalker') && !cardData.loyalty) {
      return NextResponse.json({ 
        error: 'Planeswalkers must have starting loyalty' 
      }, { status: 400 });
    }

    // For now, just return success - actual saving logic would go here
    return NextResponse.json({ 
      success: true,
      message: 'MTG card created successfully',
      card: cardData
    }, { status: 200 });

  } catch (error) {
    console.error('MTG card creation error:', error);
    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 });
  }
}

export const POST = withSpamPrevention(handleMTGCardPost, mtgCardSpamConfig);