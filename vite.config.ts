import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: false,
    // Utilisée par npm run test:coverage (LOOT-375). include fait apparaître les fichiers sans aucun test.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // Hors mesure : tests et outils de test, code généré, page de démonstration (développement seulement),
      // point d'entrée et configuration.
      exclude: [
        'src/**/*.test.{ts,tsx}',
        'src/test/**',
        'src/**/*.d.ts',
        'src/api/schema.gen.ts',
        'src/pages/DemoPage/**',
        'src/main.tsx',
        'src/api/config.ts',
      ],
      reporter: ['text-summary', 'html', 'json-summary'],
      reportsDirectory: 'coverage',
    },
  },
})
