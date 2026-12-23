// Runs against the built package: `npm run build` first.
const { parseBlocksToHTML } = require('../dist');

const block = (type, text, extra = {}) => ({
  id: text,
  type,
  has_children: !!extra.children,
  [type]: {
    rich_text: [{ type: 'text', text: { content: text }, plain_text: text }],
    color: 'default',
    ...extra.data,
  },
  children: extra.children,
});

test('quotes render as a blockquote', () => {
  expect(parseBlocksToHTML([block('quote', 'Hello')])).toBe(
    '<blockquote class="notion-quote"><p>Hello</p></blockquote>'
  );
});

test.each(['paragraph', 'heading_2', 'callout', 'quote', 'to_do', 'bulleted_list_item', 'toggle'])(
  'content indented under a %s is kept',
  (type) => {
    const html = parseBlocksToHTML([
      block(type, 'Outer', { children: [block('paragraph', 'Inner')] }),
    ]);
    expect(html).toContain('Outer');
    expect(html).toContain('<p>Inner</p>');
  }
);

test('a callout with a custom emoji keeps its text', () => {
  const icon = {
    type: 'custom_emoji',
    custom_emoji: { id: '1', name: 'x', url: 'https://example.com/x.png' },
  };
  expect(parseBlocksToHTML([block('callout', 'Note', { data: { icon } })])).toContain('Note');
});

test('code keeps its line breaks and shows tags as text', () => {
  const data = { language: 'plain text', caption: [] };
  expect(parseBlocksToHTML([block('code', 'if (a < b) {\n  run();\n}', { data })])).toBe(
    '<figure class="notion-code"><pre><code class="language-plain-text">' +
      'if (a &lt; b) {\n  run();\n}</code></pre></figure>'
  );
});

test('a toggle opens and closes, with its title as the handle', () => {
  const children = [block('bulleted_list_item', 'Inner')];
  expect(parseBlocksToHTML([block('toggle', 'Outer', { children })])).toBe(
    '<details class="notion-toggle"><summary>Outer</summary><ul><li>Inner</li></ul></details>'
  );
});

test('only a toggle heading collapses, and it keeps its anchor', () => {
  const heading = (is_toggleable) =>
    parseBlocksToHTML([
      block('heading_2', 'Outer', {
        data: { is_toggleable },
        children: [block('paragraph', 'Inner')],
      }),
    ]);
  expect(heading(true)).toMatch(
    /^<details class="notion-toggle"><summary><h2 id="outer"[^]*<\/h2><\/summary><p>Inner<\/p><\/details>$/
  );
  expect(heading(false)).not.toContain('<details');
});
