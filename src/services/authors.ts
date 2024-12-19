import { getClient, getAuthorId } from './notion';
import type { AuthorProperty, AuthorsDbReq, BlogPost } from '../types/notionTypes';
import { getAllPosts } from './blogs';
import { Client } from '@notionhq/client';

export async function getAllAuthors(client: Client) {
  const authorId = getAuthorId();

  // Return empty result if no author ID is configured
  if (!authorId) {
    return {
      results: [],
      type: 'page_or_database',
      page_or_database: {},
      object: 'list',
      next_cursor: null,
      has_more: false,
    } as AuthorsDbReq;
  }

  const myPosts = (await client.databases.query({
    database_id: authorId,
  })) as AuthorsDbReq;
  return myPosts;
}

export async function getPostsByAuthor(
  client: Client,
  authorSlug: string
): Promise<{ author: AuthorProperty | null; filteredBlogs: BlogPost[] }> {
  const blogs = await getAllPosts(client);

  const filteredBlogs = blogs.filter((blog) => blog.author.find((a) => a.slug === authorSlug));

  let author: AuthorProperty | null;

  if (filteredBlogs.length > 0) {
    const allAuthors = filteredBlogs[0].author;
    author = allAuthors.find((a) => a.slug === authorSlug) || null;
  } else author = null;

  return { author, filteredBlogs };
}
