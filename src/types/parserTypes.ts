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
    | 'heading_3';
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

// Union type for all possible blocks
declare type Block =
  | ParagraphBlock
  | ImageBlock
  | CalloutBlock
  | ColumnListBlock
  | ColumnBlock
  | HeadingBlock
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
  Block,
};
