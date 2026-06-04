import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// VITE_MOCK_BRIDGE=true → stub out @forge/bridge (unavailable outside Forge iframe).
// bridge.ts selects the mock implementation at runtime via import.meta.env.
const useMock = process.env.VITE_MOCK_BRIDGE === 'true';

export default defineConfig({
  base: './',
  plugins: [react()],
  resolve: {
    alias: useMock
      ? {
          '@forge/bridge': path.resolve(
            __dirname,
            'src/api/__forgeBridgeStub.ts',
          ),
        }
      : {},
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
});
