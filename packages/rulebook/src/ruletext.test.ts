// The drift check (#270): the in-game text, rules/RULES.md and the engine are one rule set. This fails if
//   - rules/RULES.md is out of date with its template and the engine's values (fix: `pnpm rules:md`);
//   - a number is typed into the template or the in-game text instead of read from the engine;
//   - a rule ID is missing from a source that must carry it, or a source names an unknown ID.
// The numbers themselves are checked against engine behaviour in packages/engine/src/ruleConstants.test.ts.
import { describe, expect, it } from "vitest";
import ts from "typescript";
import { CAPITAL_RULE, ENGINE_TEST_PENDING, OPTION_INFO, POWER_ABILITIES, RULE_IDS, TECH_INFO } from "@game/engine";
import { buildRulebook } from "./index";
import { renderRulesMd, strayDigits } from "./rulesMd";
import template from "../../../rules/RULES.template.md?raw";
import rulesMd from "../../../rules/RULES.md?raw";
import infoSrc from "../../engine/src/info.ts?raw";
import revealSrc from "../../engine/src/reveal.ts?raw";
import chaptersSrc from "./chapters.ts?raw";

const engineTests = import.meta.glob("../../engine/src/*.test.ts", { query: "?raw", import: "default", eager: true });
const ID = /\b(R04\d-\d{2}|RULE-[A-Z0-9]+(?:-[A-Z0-9]+)*)\b/g;
const known = new Set(RULE_IDS.map((r) => r.id));

/** Rule IDs the in-game text carries: rulebook block metadata plus the engine's text tables. */
function gameIds(): Set<string> {
  const ids = new Set<string>();
  for (const c of buildRulebook().chapters) for (const b of c.blocks) for (const id of b.rules ?? []) ids.add(id);
  for (const o of OPTION_INFO) for (const id of o.rules) ids.add(id);
  for (const a of Object.values(POWER_ABILITIES)) for (const id of a.rules) ids.add(id);
  for (const id of CAPITAL_RULE.rules) ids.add(id);
  for (const t of Object.values(TECH_INFO)) ids.add(t.rule);
  return ids;
}

/** Digits inside string and template-literal text in a TypeScript source (interpolations are code, so they're fine). */
function typedDigits(src: string, file: string): string[] {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const check = (node: ts.Node, text: string) => {
    const bare = text.replace(ID, "").replace(/#\d+/g, "");
    if (/\d/.test(bare)) out.push(`${file}:${sf.getLineAndCharacterOfPosition(node.getStart()).line + 1}: ${JSON.stringify(text)}`);
  };
  const walk = (node: ts.Node) => {
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) check(node, node.text);
    else if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) check(node, node.text);
    else if (ts.isImportDeclaration(node)) return;
    ts.forEachChild(node, walk);
  };
  walk(sf);
  return out;
}

describe("rules/RULES.md", () => {
  it("is generated from its template and the engine (run `pnpm rules:md`)", () => {
    expect(rulesMd).toBe(renderRulesMd(template));
  });
  it("has no number typed into the template", () => {
    expect(strayDigits(template)).toEqual([]);
  });
  it("has a heading for every rule ID, once, and names no unknown ID", () => {
    const heads = [...rulesMd.matchAll(/^### (\S+) · /gm)].map((m) => m[1]!);
    expect([...heads].sort()).toEqual(RULE_IDS.map((r) => r.id).sort());
    const named = [...rulesMd.matchAll(ID)].map((m) => m[1]!);
    expect(named.filter((id) => !known.has(id))).toEqual([]);
  });
});

describe("in-game text", () => {
  it("carries every rule ID marked for the game, and only known IDs", () => {
    const ids = gameIds();
    expect(RULE_IDS.filter((r) => r.game && !ids.has(r.id)).map((r) => r.id)).toEqual([]);
    expect([...ids].filter((id) => !known.has(id))).toEqual([]);
  });
  it("the number lints catch a typed number", () => {
    expect(typedDigits("const a = `costs 3 ${x} R042-01`; const b = \"rule RULE-X2\";", "t.ts")).toHaveLength(1);
    expect(strayDigits("costs 3\n{{n.x}} R042-01 #271 0.4.2\n## 2. Map")).toEqual(["line 1: costs 3"]);
  });
  it("types no numbers: every number is read from the engine", () => {
    expect([...typedDigits(infoSrc, "info.ts"), ...typedDigits(revealSrc, "reveal.ts"), ...typedDigits(chaptersSrc, "chapters.ts")]).toEqual([]);
  });
});

/**
 * The titles of the tests in a test source: the string first argument of every `it(...)`, `describe(...)` or `test(...)`
 * call (and `.skip`/`.only`/`.each` forms). An ID in a comment or a test body doesn't count: RULES.md says each rule has
 * a test that carries its ID, so the ID must be in the test's name.
 */
function testTitles(src: string, file: string): string[] {
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true);
  const out: string[] = [];
  const root = (e: ts.Expression): string | null => {
    if (ts.isIdentifier(e)) return e.text;
    if (ts.isPropertyAccessExpression(e)) return root(e.expression);
    if (ts.isCallExpression(e)) return root(e.expression); // it.each(table)("title", ...)
    return null;
  };
  const walk = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ["it", "describe", "test"].includes(root(node.expression) ?? "")) {
      const a = node.arguments[0];
      if (a && (ts.isStringLiteral(a) || ts.isNoSubstitutionTemplateLiteral(a))) out.push(a.text);
      else if (a && ts.isTemplateExpression(a)) out.push(a.head.text + a.templateSpans.map((x) => x.literal.text).join(" "));
    }
    ts.forEachChild(node, walk);
  };
  walk(sf);
  return out;
}

describe("engine tests", () => {
  const titles = Object.entries(engineTests).flatMap(([f, src]) => testTitles(src as string, f)).join("\n");
  const named = new Set([...titles.matchAll(ID)].map((m) => m[1]!));
  it("the title reader counts IDs in test names only, not in comments or bodies", () => {
    const src = "// RULE-A1\ndescribe(\"RULE-B2 x\", () => { it(`R042-01 y`, () => { expect(\"RULE-C3\").toBe(1); }); it.skip(\"RULE-D4\", () => {}); });";
    expect(testTitles(src, "x.test.ts")).toEqual(["RULE-B2 x", "R042-01 y", "RULE-D4"]);
  });
  it("name every rule ID marked as engine-tested in a test title, except the pending 0.4.2 items", () => {
    expect(RULE_IDS.filter((r) => r.test && !ENGINE_TEST_PENDING.includes(r.id) && !named.has(r.id)).map((r) => r.id)).toEqual([]);
  });
  it("ratchet: an ID an engine test now names must come off ENGINE_TEST_PENDING (packages/engine/src/ruleIds.ts)", () => {
    expect(ENGINE_TEST_PENDING.filter((id) => named.has(id))).toEqual([]);
  });
  it("name only known rule IDs", () => {
    expect([...named].filter((id) => !known.has(id))).toEqual([]);
  });
});
