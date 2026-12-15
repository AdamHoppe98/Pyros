import { fileKeyFromPath } from './files';

// Every PNG under assets/sprites/ (subfolders too), by art key (the file name).
// Vite finds them at build time; adding a file reloads the dev server's page.
const found = import.meta.glob('/assets/sprites/**/*.png', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;

export const ART_FILES: Record<string, string> = Object.fromEntries(
  Object.entries(found).map(([path, url]) => [fileKeyFromPath(path), url]),
);
