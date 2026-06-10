/**
 * In-memory store for OAuth state parameters.
 * Used for CSRF protection during the OAuth flow.
 *
 * Each state token has a TTL (time-to-live) after which it expires.
 * In production, this should be replaced with Redis or a database-backed store.
 */

const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface StateEntry {
  createdAt: number;
}

const stateStore = new Map<string, StateEntry>();

/**
 * Saves an OAuth state token for later verification.
 */
export function saveOAuthState(state: string): void {
  // Clean up expired entries on each save to prevent memory leaks
  cleanupExpiredStates();
  stateStore.set(state, { createdAt: Date.now() });
}

/**
 * Verifies and consumes an OAuth state token.
 * Returns true if the state is valid and not expired.
 * The state is removed after verification (single-use).
 */
export function verifyAndConsumeOAuthState(state: string): boolean {
  const entry = stateStore.get(state);
  if (!entry) {
    return false;
  }

  // Remove the state (single-use token)
  stateStore.delete(state);

  // Check if expired
  const elapsed = Date.now() - entry.createdAt;
  if (elapsed > STATE_TTL_MS) {
    return false;
  }

  return true;
}

/**
 * Removes expired state entries from the store.
 */
function cleanupExpiredStates(): void {
  const now = Date.now();
  for (const [key, entry] of stateStore.entries()) {
    if (now - entry.createdAt > STATE_TTL_MS) {
      stateStore.delete(key);
    }
  }
}
