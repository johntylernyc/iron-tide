/** Text may use **bold** only. Everything else is plain text, so web and iOS render it the same way.
 * `rules` names the rule IDs (rules/RULES.md) a block states; the apps don't show it, the drift check reads it. */
export type Block =
  | { k: "p"; text: string; rules?: string[] }
  | { k: "h"; text: string; rules?: string[] }
  | { k: "list"; items: string[]; rules?: string[] }
  | { k: "table"; head: string[]; rows: string[][]; rules?: string[] }
  | { k: "note"; tone: "tip" | "warn"; text: string; rules?: string[] };
export interface Chapter { id: string; title: string; summary: string; blocks: Block[] }
export interface Rulebook { chapters: Chapter[] }
