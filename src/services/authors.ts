import { getClient, getAuthorId } from './notion';
import type { Authors, AuthorsDbReq, BlogDbReq, BlogPost } from '../types/notionTypes';
import { getAllPosts } from './blogs';
import { Client } from '@notionhq/client';

function structureAuthors(authors: AuthorsDbReq): Authors[] {
  const structuredAuthors: Authors[] = authors.results.map((author) => {
    return {
      uuid: author.id,
      id: author.properties.ID?.unique_id?.number || 0,
      // @ts-ignore
      name: author.properties.name?.title?.[0]?.plain_text ?? '',
      slug:
        author.properties.slug?.formula?.type === 'string'
          ? author.properties.slug.formula.string!
          : '/not-found',
      image:
        author.properties.authorImage?.files?.map((file) =>
          file.type === 'external' ? file.external.url : file.type === 'file' ? file?.file.url : ''
        ) || [],
      // @ts-ignore
      bio: author.properties.authorBio?.rich_text?.[0]?.plain_text || '',
      createdDate: author.properties.createdDate?.created_time ?? '',
      lastEditedDate: author.properties.lastEditedDate?.last_edited_time ?? '',
    };
  });

  return structuredAuthors;
}

export async function getAllAuthors(client: Client) {
  const authorId = getAuthorId();

  // Return empty result if no author ID is configured
  if (!authorId) {
    return structureAuthors({
      results: [],
      type: 'page_or_database',
      page_or_database: {},
      object: 'list',
      next_cursor: null,
      has_more: false,
    } as AuthorsDbReq);
  }

  const myAuthors = (await client.databases.query({
    database_id: authorId,
  })) as AuthorsDbReq;
  return structureAuthors(myAuthors);
}

export async function getPostsByAuthor(
  client: Client,
  authorSlug: string
): Promise<{ author: Authors | null; filteredBlogs: BlogPost[] }> {
  const blogs = await getAllPosts(client);

  const filteredBlogs = blogs.filter((blog) => blog.author.find((a) => a.slug === authorSlug));

  let author: Authors | null;

  if (filteredBlogs.length > 0) {
    const allAuthors = filteredBlogs[0].author;
    author = allAuthors.find((a) => a.slug === authorSlug) || null;
  } else author = null;

  return { author, filteredBlogs };
}
