import { initializeB24Frame } from '@bitrix24/b24jssdk';

let b24Instance: Awaited<ReturnType<typeof initializeB24Frame>> | null = null;

/**
 * Get or initialize the B24 instance
 * This ensures a single instance is used across all API routes
 */
export async function getB24() {
  if (!b24Instance) {
    b24Instance = await initializeB24Frame();
  }
  return b24Instance;
}

/**
 * Reset the B24 instance (useful for testing or re-initialization)
 */
export function resetB24() {
  b24Instance = null;
}
