import { NextRequest, NextResponse } from 'next/server';
import { stackServerApp } from '../../../../stack';
import { notificationService } from '../../../../src/services/notification-service';
import { dbUtils } from '../../../../src/db/utils';

export async function GET(_request: NextRequest) {
  try {
    dbUtils.validateEnv();
    
    const user = await stackServerApp.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const unreadCount = await notificationService.getUnreadCount(user.id);

    return NextResponse.json({
      success: true,
      data: { unreadCount },
    });
  } catch (error) {
    console.error('[notifications/count] GET error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
