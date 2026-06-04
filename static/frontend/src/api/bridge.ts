/**
 * Bridge entry point — всегда импортируй отсюда.
 *
 * Forge runtime  : реальный @forge/bridge invoke()
 * Local dev mock : VITE_MOCK_BRIDGE=true → мок с фикстурами
 *                  Запуск: npm run dev:mock
 *
 * Оба модуля импортируются статически; Vite заменяет
 * import.meta.env.VITE_MOCK_BRIDGE на константу при сборке
 * и tree-shaking выбрасывает неиспользуемую ветку.
 */
import { bridge as mockBridge } from './bridge.mock';
import { bridge as realBridge } from './bridgeImpl';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const bridge: typeof realBridge =
  (import.meta.env.VITE_MOCK_BRIDGE === 'true' ? mockBridge : realBridge) as any;
