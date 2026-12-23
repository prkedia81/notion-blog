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

test.each(['paragraph', 'heading_2', 'callout', 'quote', 'to_do', 'bulleted_list_item'])(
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
