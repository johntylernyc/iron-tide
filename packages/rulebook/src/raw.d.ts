// Vite (vitest) loads any file as text with `?raw`; the drift check uses it to read sources without node types.
declare module "*?raw" { const text: string; export default text; }
interface ImportMeta {
  glob(pattern: string, options: { query: "?raw"; import: "default"; eager: true }): Record<string, string>;
}
