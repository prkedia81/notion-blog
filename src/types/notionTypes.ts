import {
  BlockObjectResponse,
  CheckboxPropertyItemObjectResponse,
  CreatedTimePropertyItemObjectResponse,
  DatePropertyItemObjectResponse,
  FilesPropertyItemObjectResponse,
  FormulaPropertyItemObjectResponse,
  LastEditedTimePropertyItemObjectResponse,
  ListBlockChildrenResponse,
  PageObjectResponse,
  QueryDatabaseResponse,
  RelationPropertyItemObjectResponse,
  RichTextPropertyItemObjectResponse,
  TitlePropertyItemObjectResponse,
  UniqueIdPropertyItemObjectResponse,
} from '@notionhq/client/build/src/api-endpoints';

declare interface RelationProperty {
  id: string;
  type: 'relation';
  relation: {
    id: string;
  }[];
  has_more: boolean;
}

declare interface BlogPageProperties extends Record<string, any> {
  createdDate: CreatedTimePropertyItemObjectResponse;
  author: RelationProperty;
  slug: RichTextPropertyItemObjectResponse;
  featured: CheckboxPropertyItemObjectResponse;
  seoDescription: RichTextPropertyItemObjectResponse;
  lastEditedDate: LastEditedTimePropertyItemObjectResponse;
  publishedDate: DatePropertyItemObjectResponse;
  coverImage: FilesPropertyItemObjectResponse;
  ID: UniqueIdPropertyItemObjectResponse;
  isPublished: CheckboxPropertyItemObjectResponse;
  tags: RelationProperty;
  'AI summary': RichTextPropertyItemObjectResponse;
  title: TitlePropertyItemObjectResponse;
}

export declare interface BlogPageResult extends PageObjectResponse {
  properties: BlogPageProperties;
}

export declare interface BlogDbReq extends QueryDatabaseResponse {
  results: BlogPageResult[];
}

declare interface AuthorPageProperties extends Record<string, any> {
  ID: UniqueIdPropertyItemObjectResponse;
  authorBio: RichTextPropertyItemObjectResponse;
  authorImage: FilesPropertyItemObjectResponse;
  createdDate: CreatedTimePropertyItemObjectResponse;
  lastEditedDate: LastEditedTimePropertyItemObjectResponse;
  name: TitlePropertyItemObjectResponse;
  slug: FormulaPropertyItemObjectResponse;
}

export declare interface AuthorsPageResult extends PageObjectResponse {
  properties: AuthorPageProperties;
}

export declare interface AuthorsDbReq extends QueryDatabaseResponse {
  results: AuthorsPageResult[];
}

declare interface TagsPageProperties extends Record<string, any> {
  ID: UniqueIdPropertyItemObjectResponse;
  createdDate: CreatedTimePropertyItemObjectResponse;
  lastEditedDate: LastEditedTimePropertyItemObjectResponse;
  name: TitlePropertyItemObjectResponse;
  slug: FormulaPropertyItemObjectResponse;
}

export declare interface TagsPageResult extends PageObjectResponse {
  properties: TagsPageProperties;
}

export declare interface TagsDbReq extends QueryDatabaseResponse {
  results: TagsPageResult[];
}

declare interface BlogRelations {
  id: number;
  name: string;
  slug: string;
  lastEditedDate: string;
  createdDate: string;
}

export declare interface Tags extends BlogRelations {}

export declare interface Authors extends BlogRelations {
  image: string[];
  bio: string;
}

export declare interface BlogPost {
  createdDate: string;
  author: Authors[];
  slug: string;
  featured: boolean;
  seoDescription: string;
  lastEditedDate: string;
  publishedDate: string;
  coverImage: string[];
  ID: number;
  isPublished: boolean;
  tags: BlogRelations[];
  'AI summary': string;
  title: string;
  content?: string;
  similarPosts?: BlogPost[];
}

export declare interface PageContentReq extends ListBlockChildrenResponse {}

export declare type BlockTypes = BlockObjectResponse & {
  children?: BlockObjectResponse[];
};

export declare interface NewsletterPageProperties extends Record<string, any> {
  ID: UniqueIdPropertyItemObjectResponse;
  emailId: TitlePropertyItemObjectResponse;
  createdDate: CreatedTimePropertyItemObjectResponse;
  lastEditedDate: LastEditedTimePropertyItemObjectResponse;
  name?: RichTextPropertyItemObjectResponse;
}

export declare interface NewsletterPageResult extends PageObjectResponse {
  properties: NewsletterPageProperties;
}

export declare interface NewsletterDbReq extends QueryDatabaseResponse {
  results: NewsletterPageResult[];
}

export declare interface Newsletter {
  ID: number;
  emailId: string;
  createdDate: string;
  lastEditedDate: string;
  name?: string;
}
