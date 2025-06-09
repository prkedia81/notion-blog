import { Client } from '@notionhq/client';
import { getPostsByAuthor, getAllAuthors } from './authors';
import { getAllPosts, getBlogById, getBlogBySlug } from './blogs';
import { getPostsByTag, getAllTags } from './tags';
import type { BlogPost, Authors, TagsDbReq, Tags } from '../types/notionTypes';

interface NotionConfig {
  auth?: string;
  blogId?: string;
  tagId?: string;
  authorId?: string;
}

class NotionClientSingleton {
  private static instance: Client | null = null;
  private static blogId: string | null = null;
  private static tagId: string | null = null;
  private static authorId: string | null = null;

  private constructor() {}

  public static getInstance(config?: NotionConfig | string): Client {
    if (!NotionClientSingleton.instance) {
      const auth = config
        ? typeof config === 'string'
          ? config
          : config.auth
        : process.env.NOTION_KEY;

      if (!auth) {
        throw new Error(
          'Notion API key is required. Please provide it through initialization or set NOTION_KEY environment variable.'
        );
      }

      NotionClientSingleton.instance = new Client({ auth });

      // If config includes IDs, set them
      if (typeof config === 'object') {
        if (config.blogId) NotionClientSingleton.blogId = config.blogId;
        if (config.tagId) NotionClientSingleton.tagId = config.tagId;
        if (config.authorId) NotionClientSingleton.authorId = config.authorId;
      }
    }

    return NotionClientSingleton.instance;
  }

  public static setInstance(client: Client): void {
    NotionClientSingleton.instance = client;
  }

  public static setBlogId(id: string): void {
    NotionClientSingleton.blogId = id;
  }

  public static getBlogId(): string {
    if (!NotionClientSingleton.blogId) {
      const envBlogId = process.env.NOTION_BLOG_ID;
      if (!envBlogId) {
        throw new Error(
          'Notion Blog ID is required. Please provide it through initialization or set NOTION_BLOG_ID environment variable.'
        );
      }
      NotionClientSingleton.blogId = envBlogId;
    }
    return NotionClientSingleton.blogId;
  }

  public static setTagId(id: string): void {
    NotionClientSingleton.tagId = id;
  }

  public static getTagId(): string | null {
    if (!NotionClientSingleton.tagId) {
      const envTagId = process.env.NOTION_TAG_ID;
      NotionClientSingleton.tagId = envTagId || null;
    }
    return NotionClientSingleton.tagId;
  }

  public static setAuthorId(id: string): void {
    NotionClientSingleton.authorId = id;
  }

  public static getAuthorId(): string | null {
    if (!NotionClientSingleton.authorId) {
      const envAuthorId = process.env.NOTION_AUTHOR_ID;
      NotionClientSingleton.authorId = envAuthorId || null;
    }
    return NotionClientSingleton.authorId;
  }
}

// Helper functions
export function getClient(): Client {
  return NotionClientSingleton.getInstance();
}

export function getBlogId(): string {
  return NotionClientSingleton.getBlogId();
}

export function getTagId(): string | null {
  return NotionClientSingleton.getTagId();
}

export function getAuthorId(): string | null {
  return NotionClientSingleton.getAuthorId();
}

export class NotionBlog {
  private static instance: NotionBlog;
  private initialized: boolean = false;
  private client: Client;

  public constructor(config?: {
    notionKey?: string;
    blogDatabaseId?: string;
    authorDatabaseId?: string;
    tagDatabaseId?: string;
  }) {
    if (!config) {
      this.client = NotionClientSingleton.getInstance();
    } else {
      this.client = NotionClientSingleton.getInstance({
        auth: config.notionKey,
        blogId: config.blogDatabaseId,
        authorId: config.authorDatabaseId,
        tagId: config.tagDatabaseId,
      });
    }

    this.initialized = true;
    return this;
  }

  private checkInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        'NotionBlog not initialized. Please initiate object first with your configuration.'
      );
    }
  }

  async getAllPosts(): Promise<BlogPost[]> {
    this.checkInitialized();
    return getAllPosts(this.client);
  }

  async getBlogById(id: string, includeSimilarBlogs = false): Promise<BlogPost | null> {
    this.checkInitialized();
    return getBlogById(this.client, id, includeSimilarBlogs);
  }

  async getBlogBySlug(slug: string, includeSimilarBlogs = false): Promise<BlogPost | null> {
    this.checkInitialized();
    return getBlogBySlug(this.client, slug, includeSimilarBlogs);
  }

  async getAllAuthors(): Promise<Authors[]> {
    this.checkInitialized();
    return getAllAuthors(this.client);
  }

  async getPostsByAuthor(authorSlug: string): Promise<{
    author: Authors | null;
    filteredBlogs: BlogPost[];
  }> {
    this.checkInitialized();
    return getPostsByAuthor(this.client, authorSlug);
  }

  async getAllTags(): Promise<Tags[]> {
    this.checkInitialized();
    return getAllTags(this.client);
  }

  async getPostsByTag(tagSlug: string): Promise<BlogPost[]> {
    this.checkInitialized();
    return getPostsByTag(this.client, tagSlug);
  }
}
