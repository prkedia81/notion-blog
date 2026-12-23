// Base types for blocks and common properties
declare interface BaseBlock {
  id: string;
  type:
    | 'paragraph'
    | 'image'
    | 'text'
    | 'callout'
    | 'column_list'
    | 'column'
    | 'heading_1'
    | 'heading_2'
    | 'heading_3'
    | 'numbered_list_item'
    | 'bulleted_list_item'
    | 'table'
    | 'table_row'
    | 'table_of_contents'
    | 'divider'
    | 'video'
    | 'embed'
    | 'file'
    | 'to_do'
    | 'quote'
    | 'code'
    | 'toggle';
  hasChildren: boolean;
  children?: Block[] | null;
}

// Rich text types
declare interface RichText {
  // Notion returns three rich-text variants. Only `text` carries a `.text`
  // object natively; `mention` and `equation` are normalised into the same
  // shape by the parser (content from `plain_text`, link from `href`) so that
  // every consumer can read `text.content` / `text.link` unconditionally.
  type: 'text' | 'mention' | 'equation';
  text: {
    content: string;
    link: { url: string } | null;
  };
  annotations: {
    bold: boolean;
    italic: boolean;
    strikethrough: boolean;
    underline: boolean;
    code: boolean;
    color: string;
  };
  plainText: string;
  href: string | null;
}

// Block type definitions
declare interface ParagraphBlock extends BaseBlock {
  type: 'paragraph';
  paragraph: {
    richText: RichText[];
    color: string;
  };
}

declare interface ImageBlock extends BaseBlock {
  type: 'image';
  image: {
    caption: RichText[];
    type: 'external';
    external: {
      url: string;
    };
  };
}

declare interface CalloutBlock extends BaseBlock {
  type: 'callout';
  callout: {
    richText: RichText[];
    icon: {
      type: 'emoji' | 'external' | 'file';
      emoji?: string;
      external?: {
        url: string;
      };
      file?: {
        url: string;
        expiry_time: string;
      };
    } | null;
    color: string;
  };
}

declare interface ColumnListBlock extends BaseBlock {
  type: 'column_list';
  children: Block[] | null;
}

declare interface ColumnBlock extends BaseBlock {
  type: 'column';
  children: Block[];
}

declare interface HeadingBlock extends BaseBlock {
  type: 'heading_1' | 'heading_2' | 'heading_3';
  heading: {
    richText: RichText[];
    color: string;
    isToggleable: boolean;
  };
}

declare interface NumberedListItemBlock extends BaseBlock {
  type: 'numbered_list_item';
  numberedListItem: {
    richText: RichText[];
    color: string;
  };
}

declare interface BulletedListItemBlock extends BaseBlock {
  type: 'bulleted_list_item';
  bulletedListItem: {
    richText: RichText[];
    color: string;
  };
}

// Add new interfaces for tables
declare interface TableBlock extends BaseBlock {
  type: 'table';
  table: {
    tableWidth: number;
    hasColumnHeader: boolean;
    hasRowHeader: boolean;
  };
  children: TableRowBlock[];
}

declare interface TableRowBlock extends BaseBlock {
  type: 'table_row';
  tableRow: {
    cells: RichText[][];
  };
}

// Notion's table_of_contents block carries no heading data — its entire payload
// is a color. The renderer derives the entry list by walking the document's
// headings, so this block only needs to record the color.
declare interface TableOfContentsBlock extends BaseBlock {
  type: 'table_of_contents';
  tableOfContents: {
    color: string;
  };
}

// Add new interface for divider
declare interface DividerBlock extends BaseBlock {
  type: 'divider';
}

// Add new interface for video
declare interface VideoBlock extends BaseBlock {
  type: 'video';
  video: {
    caption: RichText[];
    type: 'external';
    external: {
      url: string;
    };
  };
}

// Add new interface for embed
declare interface EmbedBlock extends BaseBlock {
  type: 'embed';
  embed: {
    caption: RichText[];
    url: string;
  };
}

// Add new interface for file
declare interface FileBlock extends BaseBlock {
  type: 'file';
  file: {
    caption: RichText[];
    type: 'file' | 'external';
    file: {
      url: string;
      expiry_time: string;
      name: string;
    };
  };
}

// Add new interface for todo
declare interface TodoBlock extends BaseBlock {
  type: 'to_do';
  todo: {
    richText: RichText[];
    checked: boolean;
    color: string;
  };
}

// Add new interface for quote
declare interface QuoteBlock extends BaseBlock {
  type: 'quote';
  quote: {
    richText: RichText[];
    color: string;
  };
}

// Add new interface for code
declare interface CodeBlock extends BaseBlock {
  type: 'code';
  code: {
    richText: RichText[];
    caption: RichText[];
    language: string;
  };
}

// Add new interface for toggle
declare interface ToggleBlock extends BaseBlock {
  type: 'toggle';
  toggle: {
    richText: RichText[];
    color: string;
  };
}

// Union type for all possible blocks
declare type Block =
  | ParagraphBlock
  | ImageBlock
  | CalloutBlock
  | ColumnListBlock
  | ColumnBlock
  | HeadingBlock
  | NumberedListItemBlock
  | BulletedListItemBlock
  | TableBlock
  | TableRowBlock
  | TableOfContentsBlock
  | DividerBlock
  | VideoBlock
  | EmbedBlock
  | FileBlock
  | TodoBlock
  | QuoteBlock
  | CodeBlock
  | ToggleBlock
  | null;

export {
  BaseBlock,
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
  Block,
};
