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
    | 'divider'
    | 'video'
    | 'embed'
    | 'file'
    | 'to_do';
  hasChildren: boolean;
  children?: Block[] | null;
}

// Rich text types
declare interface RichText {
  type: 'text';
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
  | DividerBlock
  | VideoBlock
  | EmbedBlock
  | FileBlock
  | TodoBlock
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
  DividerBlock,
  VideoBlock,
  EmbedBlock,
  FileBlock,
  TodoBlock,
  Block,
};
