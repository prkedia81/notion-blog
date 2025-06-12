import { Client } from '@notionhq/client';
import type { BlogPost, Tags, TagsDbReq } from '../types/notionTypes';
import { getAllPosts } from './blogs';
import { getTagId } from './notion';

function structureTags(tags: TagsDbReq): Tags[] {
  const structuredTags: Tags[] = tags.results.map((tag) => {
    return {
      uuid: tag.id,
      id: tag.properties.ID?.unique_id?.number || 0,
      // @ts-ignore
      name: tag.properties.name?.title?.[0]?.plain_text ?? '',
      slug:
        tag.properties.slug?.formula?.type === 'string'
          ? tag.properties.slug.formula.string!
          : '/not-found',
      createdDate: tag.properties.createdDate?.created_time ?? '',
      lastEditedDate: tag.properties.lastEditedDate?.last_edited_time ?? '',
    };
  });

  return structuredTags;
}

export async function getAllTags(client: Client) {
  const tagId = getTagId();

  // Return empty result if no tag ID is configured
  if (!tagId) {
    return structureTags({
      results: [],
      type: 'page_or_database',
      page_or_database: {},
      object: 'list',
      next_cursor: null,
      has_more: false,
    } as TagsDbReq);
  }

  const myPosts = (await client.databases.query({
    database_id: tagId,
  })) as TagsDbReq;
  return structureTags(myPosts);
}

export async function getPostsByTag(client: Client, slug: string): Promise<BlogPost[]> {
  const blogs = await getAllPosts(client);

  const filteredBlogs = blogs.filter((blog) => blog.tags.find((t) => t.slug === slug));

  return filteredBlogs;
}
