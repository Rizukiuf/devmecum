// Konten uji: teknologi, roadmap, atau istilah bergawalan `uji-`. Hanya ikut
// dibangun bila DEVMECUM_FIXTURES=1 (`pnpm test:e2e`).

export const isFixtureTech = (slug: string): boolean => slug.startsWith('uji-');

export const fixturesEnabled = (): boolean => process.env.DEVMECUM_FIXTURES === '1';
