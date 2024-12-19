import {
  CalloutBlockObjectResponse,
  ColumnListBlockObjectResponse,
  Heading1BlockObjectResponse,
  Heading2BlockObjectResponse,
  Heading3BlockObjectResponse,
  ImageBlockObjectResponse,
  ParagraphBlockObjectResponse,
  RichTextItemResponse,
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
      default:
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
}

// HTML Generator class
class HTMLGenerator {
  private parser: NotionBlockParser;

  constructor() {
    this.parser = new NotionBlockParser();
  }

  generateHTML(blocks: any[]): string {
    const parsedBlocks = this.parser.parseBlocks(blocks);
    // return "here";
    return this.blocksToHTML(parsedBlocks);
  }

  private blocksToHTML(blocks: Block[]): string {
    return blocks.map((block) => this.blockToHTML(block)).join('\n');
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
}

// Export the parser function
export function parseBlocksToHTML(blocks: any[]): string {
  const generator = new HTMLGenerator();
  return generator.generateHTML(blocks);
}
