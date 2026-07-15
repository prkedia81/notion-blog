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
  DividerBlockObjectResponse,
  VideoBlockObjectResponse,
  EmbedBlockObjectResponse,
  FileBlockObjectResponse,
  ToDoBlockObjectResponse,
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
  DividerBlock,
  VideoBlock,
  EmbedBlock,
  FileBlock,
  TodoBlock,
} from '../types/parserTypes';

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
      default:
        // console.log(block, block.type);
        return null;
    }
  }

  // Rich text parser
  private parseRichText(richText: any[]): RichText[] {
    return richText.map((text) => ({
      type: text.type,
      text: {
        content: text.text.content,
        link: text.text.link,
      },
      annotations: text.annotations,
      plainText: text.plain_text,
      href: text.href,
    }));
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
    return {
      id: block.id,
      type: 'callout',
      hasChildren: block.has_children,
      callout: {
        richText: this.parseRichText(block.callout.rich_text),
        icon: block.callout.icon
          ? {
              type: block.callout.icon.type,
              ...(block.callout.icon.type === 'emoji'
                ? { emoji: block.callout.icon.emoji }
                : block.callout.icon.type === 'external'
                ? { external: { url: block.callout.icon.external.url } }
                : {
                    file: {
                      url: block.callout.icon.file.url,
                      expiry_time: block.callout.icon.file.expiry_time,
                    },
                  }),
            }
          : null,
        color: block.callout.color,
      },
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
    if (block.type === 'heading_1') {
      richText = this.parseRichText(block.heading_1.rich_text);
      color = block.heading_1.color;
    } else if (block.type === 'heading_2') {
      richText = this.parseRichText(block.heading_2.rich_text);
      color = block.heading_2.color;
    } else if (block.type === 'heading_3') {
      richText = this.parseRichText(block.heading_3.rich_text);
      color = block.heading_3.color;
    }

    return {
      id: block.id,
      type: block.type,
      hasChildren: block.has_children,
      heading: {
        richText: richText || [],
        color: color || 'black',
      },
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
    };
  }
}

// HTML Generator class
class HTMLGenerator {
  private parser: NotionBlockParser;

  constructor() {
    this.parser = new NotionBlockParser();
  }

  generateHTML(blocks: any[]): string {
    const parsedBlocks = this.parser.parseBlocks(blocks);
    return this.blocksToHTML(parsedBlocks);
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
        return this.tableRowToHTML(block);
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
      default:
        return '';
    }
  }

  private richTextToHTML(richText: RichText[]): string {
    return richText
      .map((text) => {
        let content = text.text.content;

        // Apply annotations
        if (text.annotations.bold) content = `<strong>${content}</strong>`;
        if (text.annotations.italic) content = `<em>${content}</em>`;
        if (text.annotations.strikethrough) content = `<del>${content}</del>`;
        if (text.annotations.underline) content = `<u>${content}</u>`;
        if (text.annotations.code) content = `<code>${content}</code>`;

        // Apply link
        if (text.text.link) {
          content = `<a href="${text.text.link.url}" target="_blank" rel="noopener noreferrer">${content}</a>`;
        }

        // Apply color
        if (text.annotations.color !== 'default') {
          content = `<span class="color-${text.annotations.color}">${content}</span>`;
        }

        return content;
      })
      .join('');
  }

  private paragraphToHTML(block: ParagraphBlock): string {
    const content = this.richTextToHTML(block.paragraph.richText);
    const colorClass =
      block.paragraph.color !== 'default' ? ` class="color-${block.paragraph.color}"` : '';
    return `<p${colorClass}>${content}</p>`;
  }

  private imageToHTML(block: ImageBlock): string {
    const caption =
      block.image.caption.length > 0
        ? `<figcaption>${this.richTextToHTML(block.image.caption)}</figcaption>`
        : '';
    return `
      <figure class="notion-image">
        <img src="${block.image.external.url}" alt="${caption}" loading="lazy" />
        ${caption}
      </figure>
    `;
  }

  private calloutToHTML(block: CalloutBlock): string {
    const icon =
      block.callout.icon && block.callout.icon.type === 'emoji' ? block.callout.icon.emoji : '';
    return `
      <div class="notion-callout color-${block.callout.color}">
        <div class="notion-callout-icon">${icon}</div>
        <div class="notion-callout-content">
          ${this.richTextToHTML(block.callout.richText)}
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
    return `
      <${headingTag} class="notion-heading color-${block.heading.color}">
        ${this.richTextToHTML(block.heading.richText)}
      </${headingTag}>
    `;
  }

  private numberedListItemToHTML(block: NumberedListItemBlock): string {
    const content = this.richTextToHTML(block.numberedListItem.richText);
    const colorClass =
      block.numberedListItem.color !== 'default'
        ? ` class="color-${block.numberedListItem.color}"`
        : '';

    // Render children recursively if they exist
    const childrenHTML = this.renderChildrenRecursively(block.children || null);

    return `<li${colorClass}>${content}${childrenHTML}</li>`;
  }

  private bulletedListItemToHTML(block: BulletedListItemBlock): string {
    const content = this.richTextToHTML(block.bulletedListItem.richText);
    const colorClass =
      block.bulletedListItem.color !== 'default'
        ? ` class="color-${block.bulletedListItem.color}"`
        : '';

    // Render children recursively if they exist
    const childrenHTML = this.renderChildrenRecursively(block.children || null);

    return `<li${colorClass}>${content}${childrenHTML}</li>`;
  }

  private tableToHTML(block: TableBlock): string {
    const rows = block.children.map((row) => this.blockToHTML(row)).join('');
    return `
      <div class="notion-table-container">
        <table class="notion-table">
          ${rows}
        </table>
      </div>
    `;
  }

  private tableRowToHTML(block: TableRowBlock): string {
    const cells = block.tableRow.cells
      .map((cell) => `<td>${this.richTextToHTML(cell)}</td>`)
      .join('');
    return `<tr>${cells}</tr>`;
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
                src="https://www.youtube.com/embed/${videoId}"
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
          <video controls src="${url}"></video>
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
    const sourceLink = `<a class="notion-embed-source" href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`;

    // YouTube URLs pasted as an Embed block reuse the existing responsive iframe.
    const youTubeId = this.getYouTubeVideoId(url);
    const iframeSrc = youTubeId ? `https://www.youtube.com/embed/${youTubeId}` : url;

    return `
      <figure class="notion-embed">
        <div class="notion-embed-container">
          <iframe
            src="${iframeSrc}"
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
          <a href="${block.file.file.url}" target="_blank" rel="noopener noreferrer">
            <span class="notion-file-icon">📎</span>
            <span class="notion-file-name">${block.file.file.name}</span>
          </a>
        </div>
        ${caption}
      </figure>
    `;
  }

  private todoToHTML(block: TodoBlock): string {
    const content = this.richTextToHTML(block.todo.richText);
    const colorClass = block.todo.color !== 'default' ? ` color-${block.todo.color}` : '';
    const checkedClass = block.todo.checked ? ' checked' : '';

    return `
      <div class="notion-todo-item${colorClass}${checkedClass}">
        <div class="notion-todo-checkbox">
          <input type="checkbox" ${block.todo.checked ? 'checked' : ''} disabled />
        </div>
        <div class="notion-todo-text">${content}</div>
      </div>
    `;
  }
}

// Export the parser function
export function parseBlocksToHTML(blocks: any[]): string {
  const generator = new HTMLGenerator();
  return generator.generateHTML(blocks);
}
