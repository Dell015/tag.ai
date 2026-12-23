import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { libraryCards } from '@/lib/data/card-pool';
import { DECKS } from '@/lib/game/decks';
import { WILD_CARD_DEFINITIONS } from '@/lib/game/wild-cards';
import { INFO } from '../info';

/** Reads the words players see straight from the source, so an old word or a long helper line cannot come back (docs/COPY_GUIDE.md). */
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.name === '__tests__' ? [] : e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : []);
const ADMIN = /[\\/]admin[\\/]|lib[\\/]audit\.ts/;
const all = files('src').filter((f) => !ADMIN.test(f));

const parse = (f: string) => ts.createSourceFile(f, readFileSync(f, 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
const walk = (n: ts.Node, visit: (n: ts.Node) => void) => { visit(n); n.forEachChild((c) => walk(c, visit)); };
const clean = (t: string) => t.replace(/&apos;|&#39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ').trim();

/** Every run of text with a space in it: that is a sentence or a label, not a code value like kind: 'pot'. */
function sentences(f: string): string[] {
  const out: string[] = [];
  walk(parse(f), (n) => {
    if (ts.isImportDeclaration(n.parent ?? n)) return;
    if (ts.isJsxText(n) || ts.isStringLiteralLike(n) || ts.isTemplateHead(n) || ts.isTemplateMiddle(n) || ts.isTemplateTail(n)) {
      const t = clean(n.text);
      if (t && (ts.isJsxText(n) || (/\s/.test(n.text) && !/className/.test(n.parent.getText().slice(0, 9))))) out.push(t);
    }
  });
  return out;
}

/** The fixed words of a JSX element, with {values} counted as two characters. */
const words = (n: ts.JsxElement): string => clean(n.children.map((c) => (ts.isJsxText(c) ? c.text : ts.isJsxElement(c) ? words(c) : ts.isJsxExpression(c) ? (c.expression && ts.isStringLiteralLike(c.expression) ? c.expression.text : c.expression ? '00' : '') : '')).join(''));

/** Payment, age check, delete warnings, Help, legal pages and full-page messages may run longer. Hidden screens are not checked. */
const LONG_OK = /legal|help[\\/]|PayBySheet|PaymentReturn|AgeForm|AgeGate|welcome|copy[\\/]info|lobby[\\/]|friends[\\/]|[\\/]join[\\/]|talk|library[\\/](Discover|MyDecks|Browse|CardEditor|AddToDeck)|InstallPrompt/;

describe('player text', () => {
  it('never says pot or heat', () => {
    const bad = all.flatMap((f) => sentences(f).filter((t) => /\b(pot|heat)\b/i.test(t)).map((t) => `${f}: ${t}`));
    expect(bad).toEqual([]);
    const game = [...libraryCards(true).flatMap((c) => [c.text, c.rule ?? '', ...(c.outcomes ?? []), ...(c.tool?.labels ?? [])]), ...DECKS.map((d) => d.blurb), ...Object.values(WILD_CARD_DEFINITIONS).map((w) => w.description), ...Object.values(INFO).flat()];
    expect(game.filter((t) => /\b(pot|heat)\b/i.test(t))).toEqual([]);
  });

  it('keeps helper text to 60 characters', () => {
    const long: string[] = [];
    all.filter((f) => f.endsWith('.tsx') && !LONG_OK.test(f)).forEach((f) => walk(parse(f), (n) => {
      if (ts.isJsxAttribute(n) && ['hint', 'helper', 'subtitle'].includes(n.name.getText()) && n.initializer) {
        const t = ts.isStringLiteral(n.initializer) ? n.initializer.text : '';
        if (t.length > 60) long.push(`${f}: ${t}`);
      }
      if (ts.isJsxElement(n) && /^p$/.test(n.openingElement.tagName.getText()) && /text-muted/.test(n.openingElement.attributes.getText())) {
        const t = words(n);
        if (t.length > 60) long.push(`${f}: ${t}`);
      }
    }));
    expect(long).toEqual([]);
  });

  it('keeps button labels to 3 words', () => {
    const long: string[] = [];
    all.filter((f) => f.endsWith('.tsx') && !LONG_OK.test(f)).forEach((f) => walk(parse(f), (n) => {
      if (ts.isJsxElement(n) && n.openingElement.tagName.getText() === 'Button') {
        const t = words(n);
        if (!/00/.test(t) && t.split(' ').length > 3) long.push(`${f}: ${t}`);
      }
    }));
    expect(long).toEqual([]);
  });

  it('info buttons have a title of 4 words or fewer', () => {
    Object.values(INFO).forEach(([title]) => expect(title.split(' ').length, title).toBeLessThanOrEqual(4));
  });
});
