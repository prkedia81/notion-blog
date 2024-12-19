import { Client } from '@notionhq/client';
import type { BlogPost, TagsDbReq } from '../types/notionTypes';
import { getAllPosts } from './blogs';
import { getTagId } from './notion';

export async function getAllTags(client: Client) {
  const tagId = getTagId();

  // Return empty result if no tag ID is configured
  if (!tagId) {
    return {
      results: [],
      type: 'page_or_database',
      page_or_database: {},
      object: 'list',
      next_cursor: null,
      has_more: false,
    } as TagsDbReq;
  }

  const myPosts = (await client.databases.query({
    database_id: tagId,
  })) as TagsDbReq;
  return myPosts;
}

export async function getPostsByTag(client: Client, slug: string): Promise<BlogPost[]> {
  const blogs = await getAllPosts(client);

  const filteredBlogs = blogs.filter((blog) => blog.tags.find((t) => t.slug === slug));

  return filteredBlogs;
}
