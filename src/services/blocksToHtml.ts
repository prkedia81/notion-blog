import {
  CalloutBlockObjectResponse,
  ColumnListBlockObjectResponse,
  Heading1BlockObjectResponse,
  Heading2BlockObjectResponse,
  Heading3BlockObjectResponse,
  ImageBlockObjectResponse,
  ParagraphBlockObjectResponse,
  RichTextItemResponse,
  NumberedListItemBlockObjectResponse,
  BulletedListItemBlockObjectResponse,
  TableBlockObjectResponse,
  TableRowBlockObjectResponse,
  TableOfContentsBlockObjectResponse,
  DividerBlockObjectResponse,
  VideoBlockObjectResponse,
  EmbedBlockObjectResponse,
  FileBlockObjectResponse,
  ToDoBlockObjectResponse,
  QuoteBlockObjectResponse,
  CodeBlockObjectResponse,
  ToggleBlockObjectResponse,
} from '@notionhq/client/build/src/api-endpoints';
import type { BlockTypes } from '../types/notionTypes';
import type {
  Block,
  RichText,
  ParagraphBlock,
  ImageBlock,
  CalloutBlock,
  ColumnListBlock,
  ColumnBlock,
  HeadingBlock,
  NumberedListItemBlock,
  BulletedListItemBlock,
  TableBlock,
  TableRowBlock,
  TableOfContentsBlock,
  DividerBlock,
  VideoBlock,
  EmbedBlock,
  FileBlock,
  TodoBlock,
  QuoteBlock,
  CodeBlock,
  ToggleBlock,
} from '../types/parserTypes';
import { escapeAttr, escapeHtml, safeUrl } from '../utils/escapeHtml';
import { convertToSlug } from '../utils/slugify';

/**
 * A heading discovered during the pre-pass, used to build table-of-contents
 * entries. Intentionally not exported — it is an internal render detail.
 */
interface HeadingEntry {
  blockId: string;
  level: 1 | 2 | 3;
  plainText: string;
  anchor: string;
}

class NotionBlockParser {
  // Main parsing method
  parseBlocks(blocks: BlockTypes[]): Block[] {
    return blocks.map((block) => this.parseBlock(block));
  }

  // Individual block parser
  private parseBlock(block: BlockTypes): Block {
    switch (block.type) {
      case 'paragraph':
        return this.parseParagraph(block);
      case 'image':
        return this.parseImage(block);
      case 'callout':
        return this.parseCallout(block);
      case 'column_list':
        return this.parseColumnList(block);
      case 'column':
        // @ts-ignore
        return this.parseColumn(block);
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
        return this.parseHeading(block);
      case 'numbered_list_item':
        return this.parseNumberedListItem(block);
      case 'bulleted_list_item':
        return this.parseBulletedListItem(block);
      case 'table':
        return this.parseTable(block);
      case 'table_row':
        return this.parseTableRow(block);
      case 'table_of_contents':
        return this.parseTableOfContents(block);
      case 'divider':
        return this.parseDivider(block);
      case 'video':
        return this.parseVideo(block);
      case 'embed':
        return this.parseEmbed(block);
      case 'file':
        return this.parseFile(block);
      case 'to_do':
        return this.parseTodo(block);
      case 'quote':
        return this.parseQuote(block);
      case 'code':
        return this.parseCode(block);
      case 'toggle':
        return this.parseToggle(block);
      default:
        // console.log(block, block.type);
        return null;
    }
  }

  // Rich text parser
  //
  // Notion's RichTextItemResponse is a three-way union — text | mention |
  // equation — and only the `text` variant has a `.text` property. Reading
  // `text.text.content` unconditionally used to throw a TypeError on any
  // @-mention, date, page link or inline equation. Mentions and equations are
  // normalised here into the same shape (content from `plain_text`, link from
  // `href`) so every downstream consumer can keep reading `text.content`.
  private parseRichText(richText: RichTextItemResponse[] | any[]): RichText[] {
    if (!Array.isArray(richText)) return [];

    return richText.map((item: any) => {
      const plainText: string = item?.plain_text ?? '';
      const href: string | null = item?.href ?? null;
      const isTextItem = item?.type === 'text' && item.text;

      return {
        // Unknown/future variants degrade to 'text' rather than throwing.
        type: item?.type === 'mention' || item?.type === 'equation' ? item.type : 'text',
        text: {
          content: isTextItem ? item.text.content ?? plainText : plainText,
          link: isTextItem && item.text.link ? item.text.link : href ? { url: href } : null,
        },
        annotations: item?.annotations ?? {
          bold: false,
          italic: false,
          strikethrough: false,
          underline: false,
          code: false,
          color: 'default',
        },
        plainText,
        href,
      };
    });
  }

  // Specific block parsers
  private parseParagraph(block: ParagraphBlockObjectResponse): ParagraphBlock {
    return {
      id: block.id,
      type: 'paragraph',
      hasChildren: block.has_children,
      paragraph: {
        richText: this.parseRichText(block.paragraph.rich_text),
        color: block.paragraph.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }
  //
  private parseImage(block: ImageBlockObjectResponse): ImageBlock {
    return {
      id: block.id,
      type: 'image',
      hasChildren: block.has_children,
      image: {
        caption: this.parseRichText(block.image.caption),
        type: block.image.type === 'file' ? 'external' : block.image.type,
        external: {
          url: block.image.type === 'external' ? block.image.external.url : block.image.file.url,
        },
      },
    };
  }

  private parseCallout(block: CalloutBlockObjectResponse): CalloutBlock {
    const icon = block.callout.icon;
    return {
      id: block.id,
      type: 'callout',
      hasChildren: block.has_children,
      callout: {
        richText: this.parseRichText(block.callout.rich_text),
        // Any other kind, such as a custom emoji, leaves the callout without an icon.
        icon:
          icon?.type === 'emoji'
            ? { type: 'emoji', emoji: icon.emoji }
            : icon?.type === 'external'
            ? { type: 'external', external: { url: icon.external.url } }
            : icon?.type === 'file'
            ? { type: 'file', file: { url: icon.file.url, expiry_time: icon.file.expiry_time } }
            : null,
        color: block.callout.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseColumnList(block: BlockTypes): ColumnListBlock {
    return {
      id: block.id,
      type: 'column_list',
      hasChildren: true,
      children: block.children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseColumn(block: ColumnBlock): ColumnBlock {
    return {
      id: block.id,
      type: 'column',
      hasChildren: true,
      children: block.children.map((child: any) => this.parseBlock(child)),
    };
  }

  private parseHeading(
    block: Heading1BlockObjectResponse | Heading2BlockObjectResponse | Heading3BlockObjectResponse
  ): HeadingBlock {
    // Type guard to narrow down the block type
    let richText;
    let color;
    let isToggleable;
    if (block.type === 'heading_1') {
      richText = this.parseRichText(block.heading_1.rich_text);
      color = block.heading_1.color;
      isToggleable = block.heading_1.is_toggleable;
    } else if (block.type === 'heading_2') {
      richText = this.parseRichText(block.heading_2.rich_text);
      color = block.heading_2.color;
      isToggleable = block.heading_2.is_toggleable;
    } else if (block.type === 'heading_3') {
      richText = this.parseRichText(block.heading_3.rich_text);
      color = block.heading_3.color;
      isToggleable = block.heading_3.is_toggleable;
    }

    return {
      id: block.id,
      type: block.type,
      hasChildren: block.has_children,
      heading: {
        richText: richText || [],
        color: color || 'black',
        isToggleable: !!isToggleable,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseNumberedListItem(block: NumberedListItemBlockObjectResponse): NumberedListItemBlock {
    return {
      id: block.id,
      type: 'numbered_list_item',
      hasChildren: block.has_children,
      numberedListItem: {
        richText: this.parseRichText(block.numbered_list_item.rich_text),
        color: block.numbered_list_item.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseBulletedListItem(block: BulletedListItemBlockObjectResponse): BulletedListItemBlock {
    return {
      id: block.id,
      type: 'bulleted_list_item',
      hasChildren: block.has_children,
      bulletedListItem: {
        richText: this.parseRichText(block.bulleted_list_item.rich_text),
        color: block.bulleted_list_item.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseTable(block: TableBlockObjectResponse): TableBlock {
    return {
      id: block.id,
      type: 'table',
      hasChildren: block.has_children,
      table: {
        tableWidth: block.table.table_width,
        hasColumnHeader: block.table.has_column_header,
        hasRowHeader: block.table.has_row_header,
      },
      children:
        // @ts-ignore
        (block.children?.map((child: any) => this.parseBlock(child)) as TableRowBlock[]) || [],
    };
  }

  private parseTableRow(block: TableRowBlockObjectResponse): TableRowBlock {
    return {
      id: block.id,
      type: 'table_row',
      hasChildren: block.has_children,
      tableRow: {
        cells: block.table_row.cells.map((cell) => this.parseRichText(cell)),
      },
    };
  }

  private parseTableOfContents(
    block: TableOfContentsBlockObjectResponse
  ): TableOfContentsBlock {
    return {
      id: block.id,
      type: 'table_of_contents',
      hasChildren: block.has_children,
      tableOfContents: {
        color: block.table_of_contents.color,
      },
    };
  }

  private parseDivider(block: DividerBlockObjectResponse): DividerBlock {
    return {
      id: block.id,
      type: 'divider',
      hasChildren: false,
    };
  }

  private parseVideo(block: VideoBlockObjectResponse): VideoBlock {
    return {
      id: block.id,
      type: 'video',
      hasChildren: block.has_children,
      video: {
        caption: this.parseRichText(block.video.caption),
        type: block.video.type === 'file' ? 'external' : block.video.type,
        external: {
          url: block.video.type === 'external' ? block.video.external.url : block.video.file.url,
        },
      },
    };
  }

  private parseEmbed(block: EmbedBlockObjectResponse): EmbedBlock {
    return {
      id: block.id,
      type: 'embed',
      hasChildren: block.has_children,
      embed: {
        caption: this.parseRichText(block.embed.caption),
        url: block.embed.url,
      },
    };
  }

  private parseFile(block: FileBlockObjectResponse): FileBlock {
    return {
      id: block.id,
      type: 'file',
      hasChildren: block.has_children,
      file: {
        caption: this.parseRichText(block.file.caption),
        type: block.file.type,
        file: {
          url: block.file.type === 'external' ? block.file.external.url : block.file.file.url,
          expiry_time: block.file.type === 'external' ? '' : block.file.file.expiry_time,
          name: block.file.name,
        },
      },
    };
  }

  private parseTodo(block: ToDoBlockObjectResponse): TodoBlock {
    return {
      id: block.id,
      type: 'to_do',
      hasChildren: block.has_children,
      todo: {
        richText: this.parseRichText(block.to_do.rich_text),
        checked: block.to_do.checked,
        color: block.to_do.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseQuote(block: QuoteBlockObjectResponse): QuoteBlock {
    return {
      id: block.id,
      type: 'quote',
      hasChildren: block.has_children,
      quote: {
        richText: this.parseRichText(block.quote.rich_text),
        color: block.quote.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }

  private parseCode(block: CodeBlockObjectResponse): CodeBlock {
    return {
      id: block.id,
      type: 'code',
      hasChildren: block.has_children,
      code: {
        richText: this.parseRichText(block.code.rich_text),
        caption: this.parseRichText(block.code.caption),
        language: block.code.language,
      },
    };
  }

  private parseToggle(block: ToggleBlockObjectResponse): ToggleBlock {
    return {
      id: block.id,
      type: 'toggle',
      hasChildren: block.has_children,
      toggle: {
        richText: this.parseRichText(block.toggle.rich_text),
        color: block.toggle.color,
      },
      children: (block as any).children?.map((child: any) => this.parseBlock(child)) || null,
    };
  }
}

// HTML Generator class
class HTMLGenerator {
  private parser: NotionBlockParser;

  // Headings in document order, used to build table-of-contents entries.
  private headings: HeadingEntry[] = [];
  // blockId -> anchor. `headingToHTML` looks anchors up here rather than
  // re-slugifying, so heading ids can never disagree with the ToC's hrefs.
  //
  // A plain object rather than a Map: tsconfig targets es5 without
  // `downlevelIteration`, which makes iterating a Map a compile error.
  private headingAnchors: Record<string, string> = {};

  constructor() {
    this.parser = new NotionBlockParser();
  }

  generateHTML(blocks: any[]): string {
    const parsedBlocks = this.parser.parseBlocks(blocks);
    // Must run after parsing (so plain text is available) and before rendering:
    // a table_of_contents block normally sits *above* the headings it lists, so
    // a single forward pass would reach it before seeing any of them.
    this.collectHeadings(parsedBlocks);
    return this.blocksToHTML(parsedBlocks);
  }

  // Walks the whole parsed tree once, recording every heading and assigning it
  // a unique anchor.
  private collectHeadings(blocks: Block[]): void {
    this.headings = [];
    this.headingAnchors = {};
    this.walkForHeadings(blocks, {});
  }

  private walkForHeadings(
    blocks: Block[] | null | undefined,
    taken: Record<string, boolean>
  ): void {
    if (!blocks || blocks.length === 0) return;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (!block) continue;

      if (block.type === 'heading_1' || block.type === 'heading_2' || block.type === 'heading_3') {
        const plainText = this.plainTextOf(block.heading.richText).trim();
        const anchor = this.uniqueAnchor(plainText, block.id, taken);
        this.headingAnchors[block.id] = anchor;

        // An entry with no label would render an unclickable empty link, so the
        // heading still gets its anchor but is left out of the ToC listing.
        if (plainText) {
          this.headings.push({
            blockId: block.id,
            level: block.type === 'heading_1' ? 1 : block.type === 'heading_2' ? 2 : 3,
            plainText,
            anchor,
          });
        }
      }

      // Recurse generically so headings nested inside columns, list items or
      // any future container block are picked up too.
      this.walkForHeadings((block as any).children as Block[] | null, taken);
    }
  }

  private uniqueAnchor(
    plainText: string,
    blockId: string,
    taken: Record<string, boolean>
  ): string {
    // Non-ASCII or emoji-only headings slugify to '', so fall back to the block
    // id — which is what Notion's own in-app anchors use.
    const base = convertToSlug(plainText) || blockId.replace(/-/g, '');

    if (!Object.prototype.hasOwnProperty.call(taken, base)) {
      taken[base] = true;
      return base;
    }

    // Probe rather than blindly appending a counter: a document containing
    // "Setup", "Setup" and "Setup 2" must not hand `setup-2` to two elements.
    let n = 2;
    while (Object.prototype.hasOwnProperty.call(taken, `${base}-${n}`)) n++;
    const anchor = `${base}-${n}`;
    taken[anchor] = true;
    return anchor;
  }

  // Flattens rich text to its plain string — used for ToC labels and image alt
  // text, where nested markup would be wrong.
  private plainTextOf(richText: RichText[]): string {
    if (!richText || richText.length === 0) return '';
    return richText.map((t) => t.plainText ?? t.text?.content ?? '').join('');
  }

  // Recursive method to render any blocks as children
  private renderChildrenRecursively(children: Block[] | null): string {
    if (!children || children.length === 0) {
      return '';
    }

    return this.blocksToHTML(children);
  }

  // Grouped block types that need to be wrapped in a shared container.
  private static readonly LIST_CONTAINERS = {
    ol: { open: '<ol>', close: '</ol>' },
    ul: { open: '<ul>', close: '</ul>' },
    todo: { open: '<div class="notion-todo-list">', close: '</div>' },
  } as const;

  private containerFor(block: Block): keyof typeof HTMLGenerator.LIST_CONTAINERS | null {
    if (!block) return null;
    switch (block.type) {
      case 'numbered_list_item':
        return 'ol';
      case 'bulleted_list_item':
        return 'ul';
      case 'to_do':
        return 'todo';
      default:
        return null;
    }
  }

  private blocksToHTML(blocks: Block[]): string {
    let html = '';
    // The list container currently open ('ol' | 'ul' | 'todo'), or null if none.
    let openContainer: keyof typeof HTMLGenerator.LIST_CONTAINERS | null = null;

    for (let i = 0; i < blocks.length; i++) {
      const block = blocks[i];
      if (!block) continue;

      const wanted = this.containerFor(block);

      // Close the previous container BEFORE opening a new one so transitions
      // between list types (e.g. bullet -> numbered) never produce malformed
      // HTML like `<ol></ul>`.
      if (openContainer !== wanted) {
        if (openContainer) html += HTMLGenerator.LIST_CONTAINERS[openContainer].close;
        if (wanted) html += HTMLGenerator.LIST_CONTAINERS[wanted].open;
        openContainer = wanted;
      }

      html += this.blockToHTML(block);
    }

    if (openContainer) html += HTMLGenerator.LIST_CONTAINERS[openContainer].close;

    return html;
  }

  private blockToHTML(block: Block): string {
    if (block === null) return '';

    switch (block.type) {
      case 'paragraph':
        return this.paragraphToHTML(block);
      case 'image':
        return this.imageToHTML(block);
      case 'callout':
        return this.calloutToHTML(block);
      case 'column_list':
        return this.columnListToHTML(block);
      case 'column':
        return this.columnToHTML(block);
      case 'heading_1':
      case 'heading_2':
      case 'heading_3':
        return this.headingToHTML(block);
      case 'numbered_list_item':
        return this.numberedListItemToHTML(block);
      case 'bulleted_list_item':
        return this.bulletedListItemToHTML(block);
      case 'table':
        return this.tableToHTML(block);
      case 'table_row':
        // Rows are rendered by tableToHTML, which alone knows the row index and
        // the parent's header flags. A bare <tr> outside a <table> would be
        // invalid HTML anyway; Notion never returns a top-level table_row.
        return '';
      case 'table_of_contents':
        return this.tableOfContentsToHTML(block);
      case 'divider':
        return this.dividerToHTML(block);
      case 'video':
        return this.videoToHTML(block);
      case 'embed':
        return this.embedToHTML(block);
      case 'file':
        return this.fileToHTML(block);
      case 'to_do':
        return this.todoToHTML(block);
      case 'quote':
        return this.quoteToHTML(block);
      case 'code':
        return this.codeToHTML(block);
      case 'toggle':
        return this.toggleToHTML(block);
      default:
        return '';
    }
  }

  private richTextToHTML(richText: RichText[]): string {
    if (!richText || richText.length === 0) return '';

    return richText
      .map((text) => {
        // Escaped exactly once, here at the source. Everything below wraps this
        // value in markup, so no later step may escape again.
        let content = escapeHtml(text.text.content ?? '');

        if (text.type === 'equation' && !text.annotations.code) {
          // Skipped when the code annotation is set, to avoid <code><code>.
          content = `<code class="notion-equation">${content}</code>`;
        } else if (text.type === 'mention') {
          content = `<span class="notion-mention">${content}</span>`;
        }

        // Apply annotations
        if (text.annotations.bold) content = `<strong>${content}</strong>`;
        if (text.annotations.italic) content = `<em>${content}</em>`;
        if (text.annotations.strikethrough) content = `<del>${content}</del>`;
        if (text.annotations.underline) content = `<u>${content}</u>`;
        if (text.annotations.code) content = `<code>${content}</code>`;

        // Apply link. parseRichText backfills `link` from `href`, so page and
        // link-preview mentions become anchors here with no extra branch.
        if (text.text.link) {
          const url = safeUrl(text.text.link.url);
          if (url) {
            content = `<a href="${escapeAttr(
              url
            )}" target="_blank" rel="noopener noreferrer">${content}</a>`;
          }
        }

        // Apply color
        if (text.annotations.color !== 'default') {
          content = `<span class="color-${escapeAttr(text.annotations.color)}">${content}</span>`;
        }

        return content;
      })
      .join('');
  }

  private paragraphToHTML(block: ParagraphBlock): string {
    const content = this.richTextToHTML(block.paragraph.richText);
    const colorClass =
      block.paragraph.color !== 'default'
        ? ` class="color-${escapeAttr(block.paragraph.color)}"`
        : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);
    return `<p${colorClass}>${content}</p>${childrenHTML}`;
  }

  private imageToHTML(block: ImageBlock): string {
    const caption =
      block.image.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.image.caption)}</figcaption>`
        : '';
    // `alt` gets the *plain text* caption. It previously received the whole
    // <figcaption> element, injecting markup into an attribute.
    const alt = escapeAttr(this.plainTextOf(block.image.caption));
    const src = escapeAttr(safeUrl(block.image.external.url));
    return `
      <figure class="notion-image">
        <img src="${src}" alt="${alt}" loading="lazy" />
        ${caption}
      </figure>
    `;
  }

  private calloutToHTML(block: CalloutBlock): string {
    const icon =
      block.callout.icon && block.callout.icon.type === 'emoji'
        ? escapeHtml(block.callout.icon.emoji ?? '')
        : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);
    return `
      <div class="notion-callout color-${escapeAttr(block.callout.color)}">
        <div class="notion-callout-icon">${icon}</div>
        <div class="notion-callout-content">
          ${this.richTextToHTML(block.callout.richText)}${childrenHTML}
        </div>
      </div>
    `;
  }

  private columnListToHTML(block: ColumnListBlock): string {
    if (!block.children) return '';
    const columns = block.children.map((column) => this.blockToHTML(column)).join('');
    return `<div class="notion-column-list">${columns}</div>`;
  }

  private columnToHTML(block: ColumnBlock): string {
    const content = block.children.map((child) => this.blockToHTML(child)).join('');
    return `<div class="notion-column">${content}</div>`;
  }

  private headingToHTML(block: HeadingBlock): string {
    const headingTag = block.type === 'heading_1' ? 'h1' : block.type === 'heading_2' ? 'h2' : 'h3';
    // Looked up, never recomputed. Re-slugifying here would restart the dedupe
    // counter for each heading, so duplicate titles would silently emit ids
    // that no longer match the table of contents' hrefs.
    const anchor = this.headingAnchors[block.id];
    const idAttr = anchor ? ` id="${escapeAttr(anchor)}"` : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);
    const heading = `<${headingTag}${idAttr} class="notion-heading color-${escapeAttr(
      block.heading.color
    )}">
        ${this.richTextToHTML(block.heading.richText)}
      </${headingTag}>`;
    if (block.heading.isToggleable) {
      return `<details class="notion-toggle"><summary>${heading}</summary>${childrenHTML}</details>`;
    }
    return `
      ${heading}${childrenHTML}
    `;
  }

  private numberedListItemToHTML(block: NumberedListItemBlock): string {
    const content = this.richTextToHTML(block.numberedListItem.richText);
    const colorClass =
      block.numberedListItem.color !== 'default'
        ? ` class="color-${escapeAttr(block.numberedListItem.color)}"`
        : '';

    // Render children recursively if they exist
    const childrenHTML = this.renderChildrenRecursively(block.children || null);

    return `<li${colorClass}>${content}${childrenHTML}</li>`;
  }

  private bulletedListItemToHTML(block: BulletedListItemBlock): string {
    const content = this.richTextToHTML(block.bulletedListItem.richText);
    const colorClass =
      block.bulletedListItem.color !== 'default'
        ? ` class="color-${escapeAttr(block.bulletedListItem.color)}"`
        : '';

    // Render children recursively if they exist
    const childrenHTML = this.renderChildrenRecursively(block.children || null);

    return `<li${colorClass}>${content}${childrenHTML}</li>`;
  }

  // Rows are rendered here rather than delegated through blockToHTML, because
  // emitting <th> vs <td> needs the row index and the table's header flags —
  // neither of which a lone table_row block carries.
  private tableToHTML(block: TableBlock): string {
    const rows = (block.children || []).filter(
      (row): row is TableRowBlock => !!row && row.type === 'table_row'
    );
    if (rows.length === 0) return '';

    const { hasColumnHeader, hasRowHeader, tableWidth } = block.table;

    // Notion always returns full-width rows; taking the max with the widest
    // actual row just keeps ragged input from dropping cells.
    let width = tableWidth || 0;
    for (let i = 0; i < rows.length; i++) {
      width = Math.max(width, rows[i].tableRow.cells.length);
    }

    let head = '';
    let bodyRows = rows;
    if (hasColumnHeader) {
      head = `<thead>${this.tableRowToHTML(rows[0], 0, true, hasRowHeader, width)}</thead>`;
      bodyRows = rows.slice(1);
    }

    const body = bodyRows
      .map((row, i) =>
        this.tableRowToHTML(
          row,
          hasColumnHeader ? i + 1 : i,
          hasColumnHeader,
          hasRowHeader,
          width
        )
      )
      .join('');

    // No whitespace directly inside <table>: the HTML parser hoists stray text
    // nodes out of table elements. <tbody> is always emitted so that
    // `.notion-table tbody tr` is a stable selector.
    return `<div class="notion-table-container"><table class="notion-table">${head}<tbody>${body}</tbody></table></div>`;
  }

  private tableRowToHTML(
    block: TableRowBlock,
    rowIndex: number,
    hasColumnHeader: boolean,
    hasRowHeader: boolean,
    width: number
  ): string {
    let cells = '';
    for (let col = 0; col < width; col++) {
      const cell = block.tableRow.cells[col];
      const content = cell ? this.richTextToHTML(cell) : '';

      if (hasColumnHeader && rowIndex === 0) {
        cells += `<th scope="col">${content}</th>`;
      } else if (hasRowHeader && col === 0) {
        cells += `<th scope="row">${content}</th>`;
      } else {
        cells += `<td>${content}</td>`;
      }
    }
    return `<tr>${cells}</tr>`;
  }

  private tableOfContentsToHTML(block: TableOfContentsBlock): string {
    // Nothing to link to — render nothing rather than an empty <nav>.
    if (this.headings.length === 0) return '';

    const colorClass =
      block.tableOfContents.color && block.tableOfContents.color !== 'default'
        ? ` color-${escapeAttr(block.tableOfContents.color)}`
        : '';

    // Labels are plain text: reusing richTextToHTML could nest an <a> inside
    // the ToC's own <a>, which browsers un-nest, breaking the link.
    const items = this.headings
      .map(
        (heading) =>
          `<li class="notion-toc-item notion-toc-level-${heading.level}">` +
          `<a href="#${escapeAttr(heading.anchor)}">${escapeHtml(heading.plainText)}</a></li>`
      )
      .join('');

    return `<nav class="notion-toc${colorClass}"><ul>${items}</ul></nav>`;
  }

  private dividerToHTML(block: DividerBlock): string {
    return '<hr class="notion-hr" />';
  }

  private videoToHTML(block: VideoBlock): string {
    const url = block.video.external.url;
    const caption =
      block.video.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.video.caption)}</figcaption>`
        : '';

    // Handle YouTube videos
    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      const videoId = this.getYouTubeVideoId(url);
      if (videoId) {
        return `
          <figure class="notion-video">
            <div class="notion-video-container">
              <iframe
                src="https://www.youtube.com/embed/${escapeAttr(videoId)}"
                frameborder="0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowfullscreen
                loading="lazy"
              ></iframe>
            </div>
            ${caption}
          </figure>
        `;
      }
    }

    // Default video embed
    return `
      <figure class="notion-video">
        <div class="notion-video-container">
          <video controls src="${escapeAttr(safeUrl(url))}"></video>
        </div>
        ${caption}
      </figure>
    `;
  }

  // Helper method to extract YouTube video ID
  private getYouTubeVideoId(url: string): string | null {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[7].length === 11 ? match[7] : null;
  }

  private embedToHTML(block: EmbedBlock): string {
    const url = block.embed.url;
    const caption =
      block.embed.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.embed.caption)}</figcaption>`
        : '';
    // The same URL is used as both an attribute and visible text, so it needs
    // both escapers — never reuse one escaped string for the other slot.
    const sourceLink = `<a class="notion-embed-source" href="${escapeAttr(
      safeUrl(url)
    )}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`;

    // YouTube URLs pasted as an Embed block reuse the existing responsive iframe.
    const youTubeId = this.getYouTubeVideoId(url);
    const iframeSrc = youTubeId
      ? `https://www.youtube.com/embed/${escapeAttr(youTubeId)}`
      : escapeAttr(safeUrl(url));
    // Screen readers announce a frame by its title.
    const title = escapeAttr(this.plainTextOf(block.embed.caption) || 'Embedded content');

    return `
      <figure class="notion-embed">
        <div class="notion-embed-container">
          <iframe
            src="${iframeSrc}"
            title="${title}"
            frameborder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowfullscreen
            loading="lazy"
          ></iframe>
        </div>
        ${sourceLink}
        ${caption}
      </figure>
    `;
  }

  private fileToHTML(block: FileBlock): string {
    const caption =
      block.file.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.file.caption)}</figcaption>`
        : '';

    return `
      <figure class="notion-file">
        <div class="notion-file-link">
          <a href="${escapeAttr(
            safeUrl(block.file.file.url)
          )}" target="_blank" rel="noopener noreferrer">
            <span class="notion-file-icon">📎</span>
            <span class="notion-file-name">${escapeHtml(block.file.file.name ?? '')}</span>
          </a>
        </div>
        ${caption}
      </figure>
    `;
  }

  private todoToHTML(block: TodoBlock): string {
    const content = this.richTextToHTML(block.todo.richText);
    const colorClass =
      block.todo.color !== 'default' ? ` color-${escapeAttr(block.todo.color)}` : '';
    const checkedClass = block.todo.checked ? ' checked' : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);

    return `
      <div class="notion-todo-item${colorClass}${checkedClass}">
        <div class="notion-todo-checkbox">
          <input type="checkbox" ${block.todo.checked ? 'checked' : ''} disabled />
        </div>
        <div class="notion-todo-text">${content}${childrenHTML}</div>
      </div>
    `;
  }

  private quoteToHTML(block: QuoteBlock): string {
    const content = this.richTextToHTML(block.quote.richText);
    const colorClass =
      block.quote.color !== 'default' ? ` color-${escapeAttr(block.quote.color)}` : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);
    return `<blockquote class="notion-quote${colorClass}"><p>${content}</p>${childrenHTML}</blockquote>`;
  }

  private codeToHTML(block: CodeBlock): string {
    const caption =
      block.code.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.code.caption)}</figcaption>`
        : '';
    // Notion's names can hold spaces ("plain text"), which would split the class in two.
    const language = escapeAttr(block.code.language.replace(/\s+/g, '-'));
    const content = this.richTextToHTML(block.code.richText);
    // Kept on one line: whitespace inside <pre> shows up on the page.
    return `<figure class="notion-code"><pre><code class="language-${language}">${content}</code></pre>${caption}</figure>`;
  }

  private toggleToHTML(block: ToggleBlock): string {
    const content = this.richTextToHTML(block.toggle.richText);
    const colorClass =
      block.toggle.color !== 'default' ? ` color-${escapeAttr(block.toggle.color)}` : '';
    const childrenHTML = this.renderChildrenRecursively(block.children || null);
    return `<details class="notion-toggle${colorClass}"><summary>${content}</summary>${childrenHTML}</details>`;
  }
}

// Export the parser function
export function parseBlocksToHTML(blocks: any[]): string {
  const generator = new HTMLGenerator();
  return generator.generateHTML(blocks);
}
