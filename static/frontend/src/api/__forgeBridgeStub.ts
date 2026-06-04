/**
 * Stub for @forge/bridge when running outside the Forge iframe (local Vite dev).
 * The real @forge/bridge is replaced with this file via vite.config.ts alias
 * when VITE_MOCK_BRIDGE=true. bridge.mock.ts never calls invoke(), so this
 * stub is only a safety net.
 */
export function invoke(name: string, _payload?: unknown): Promise<never> {
  return Promise.reject(
    new Error(
      `[forge-bridge-stub] invoke("${name}") called outside Forge iframe. ` +
        'Is VITE_MOCK_BRIDGE=true missing?',
    ),
  );
}
