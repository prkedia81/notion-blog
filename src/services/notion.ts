import { Client } from '@notionhq/client';
import { getPostsByAuthor, getAllAuthors } from './authors';
import { getAllPosts, getBlogById } from './blogs';
import { getPostsByTag, getAllTags } from './tags';
import { getAllSubscribers, getSubscriberFromEmail, getSubscriberFromId, /*createNewSubscriber*/ } from './newsletter';
import type { BlogPost, Authors, TagsDbReq, Tags, Newsletter, NewsletterPageProperties } from '../types/notionTypes';

interface NotionConfig {
  auth?: string;
  blogId?: string;
  tagId?: string;
  authorId?: string;
  newsletterId?: string;
}

class NotionClientSingleton {
  private static instance: Client | null = null;
  private static blogId: string | null = null;
  private static tagId: string | null = null;
  private static authorId: string | null = null;
  private static newsletterId: string | null = null;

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
        if (config.newsletterId) NotionClientSingleton.newsletterId = config.newsletterId;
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

  public static setNewsletterId(id: string): void {
    NotionClientSingleton.newsletterId = id;
  }

  public static getNewsletterId(): string | null {
    if (!NotionClientSingleton.newsletterId) {
      const envNewsletterId = process.env.NOTION_NEWSLETTER_ID;
      NotionClientSingleton.newsletterId = envNewsletterId || null;
    }
    return NotionClientSingleton.newsletterId;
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

export function getNewsletterId(): string | null {
  return NotionClientSingleton.getNewsletterId();
}

// Newsletter functions
export async function getAllNewsletterSubscribers(client: Client) {
  return await getAllSubscribers(client);
}

export async function getSubscriberByEmail(client: Client, email: string) {
  return await getSubscriberFromEmail(client, email);
}

export async function getSubscriberById(client: Client, subscriberId: number) {
  return await getSubscriberFromId(client, subscriberId);
}

// export async function createNewsletterSubscriber(client: Client, name: string, email: string) {
//   return await createNewSubscriber(client, name, email);
// }

export class NotionNewsletter {
  private static instance: NotionNewsletter;
  private initialized: boolean = false;
  private client: Client;

  public constructor(config?: { notionKey?: string; newsletterDatabaseId?: string }) {
    if (!config) {
      this.client = NotionClientSingleton.getInstance();
    } else {
      this.client = NotionClientSingleton.getInstance({
        auth: config.notionKey,
        newsletterId: config.newsletterDatabaseId,
      });
    }

    this.initialized = true;
    return this;
  }

  private checkInitialized(): void {
    if (!this.initialized) {
      throw new Error(
        'NotionNewsletter not initialized. Please initiate the object first with your configuration.'
      );
    }
  }

  async getAllSubscribers(): Promise<Newsletter[]> {
    this.checkInitialized();
    return getAllSubscribers(this.client);
  }

  async getSubscriberFromEmail(emailId: string): Promise<Newsletter | null> {
    this.checkInitialized();
    return getSubscriberFromEmail(this.client, emailId);
  }

  async getSubscriberFromId(subscriberId: number): Promise<Newsletter | null> {
    this.checkInitialized();
    return getSubscriberFromId(this.client, subscriberId);
  }

  // async createNewSubscriber(name: string, email: string): Promise<NewsletterPageProperties> {
  //   this.checkInitialized();
  //   return createNewSubscriber(this.client, name, email);
  // }
}

// Existing NotionBlog Class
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

  async getAllNewsletterSubscribers(): Promise<Newsletter[]> {
    this.checkInitialized();
    return getAllSubscribers(this.client);
  }

  async getSubscriberByEmail(email: string): Promise<Newsletter | null> {
    this.checkInitialized();
    return getSubscriberFromEmail(this.client, email);
  }

  async getSubscriberById(subscriberId: number): Promise<Newsletter | null> {
    this.checkInitialized();
    return getSubscriberFromId(this.client, subscriberId);
  }

  // async createNewsletterSubscriber(name: string, email: string): Promise<NewsletterPageProperties> {
  //   this.checkInitialized();
  //   return createNewSubscriber(this.client, name, email);
  // }
}
