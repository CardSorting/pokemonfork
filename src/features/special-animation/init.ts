import PgBoss from 'pg-boss';
import { SpecialAnimationWorker } from './worker';

let animationWorkerInstance: SpecialAnimationWorker | null = null;

export async function initSpecialAnimationWorker(
  boss: PgBoss,
): Promise<SpecialAnimationWorker> {
  if (!animationWorkerInstance) {
    console.log('[Special Animation] Initializing animation worker...');

    animationWorkerInstance = SpecialAnimationWorker.getInstance(boss);
    await animationWorkerInstance.start();

    console.log(
      '[Special Animation] Animation worker initialized successfully',
    );
  }

  return animationWorkerInstance;
}

export async function stopSpecialAnimationWorker(): Promise<void> {
  if (animationWorkerInstance) {
    console.log('[Special Animation] Stopping animation worker...');
    await animationWorkerInstance.stop();
    animationWorkerInstance = null;
    console.log('[Special Animation] Animation worker stopped');
  }
}

export function getSpecialAnimationWorker(): SpecialAnimationWorker | null {
  return animationWorkerInstance;
}
