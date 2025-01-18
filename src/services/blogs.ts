import { getAllAuthors } from './authors';
import { getBlogId } from './notion';
import type {
  AuthorsDbReq,
  BlockTypes,
  BlogDbReq,
  BlogPageResult,
  BlogPost,
  PageContentReq,
  TagsDbReq,
} from '../types/notionTypes';
import { getAllTags } from './tags';
import { parseBlocksToHTML } from './blocksToHtml';
import { retryRequest } from '../utils/retryRequests';
import { Client } from '@notionhq/client';
import { debug } from '..';

function convertToSlug(text: string): string {
  return (
    text
      // Convert to lowercase
      .toLowerCase()
      // Replace all special characters and spaces with hyphens
      .replace(/[^a-z0-9]+/g, '-')
      // Remove hyphens from start and end
      .replace(/^-+|-+$/g, '')
      // Remove consecutive hyphens
      .replace(/-+/g, '-')
  );
}

function structureSingleBlogObject(
  post: BlogPageResult,
  tags: TagsDbReq,
  authors: AuthorsDbReq,
  content?: string
): BlogPost {
  const { properties } = post;

  // Destructure properties to fit the new structure
  const createdDate = properties.createdDate?.created_time ?? '';
  const lastEditedDate = properties.lastEditedDate?.last_edited_time ?? '';
  const publishedDate = properties.publishedDate?.date?.start ?? '';
  const authorIds = properties.author?.relation?.map((relation) => relation.id) || [];
  const tagIds = properties.tags?.relation?.map((relation) => relation.id) || [];

  // Find authors and tags based on IDs
  const postAuthors = authors?.results?.filter((author) => authorIds.includes(author.id)) || [];
  const postTags = tags?.results?.filter((tag) => tagIds.includes(tag.id)) || [];

  return {
    createdDate,
    content,
    author: postAuthors.map((author) => ({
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
    })),
    // @ts-ignore
    slug:
      // @ts-ignore
      properties.slug?.rich_text?.[0]?.plain_text ??
      // @ts-ignore
      convertToSlug(properties.title?.title[0]?.plain_text ?? ''),
    featured: properties.featured?.checkbox ?? false,
    // TODO: Fix this
    // @ts-ignore
    seoDescription: properties.seoDescription?.rich_text?.[0]?.plain_text ?? '',
    lastEditedDate,
    publishedDate,
    coverImage:
      properties.coverImage?.files.map((file) =>
        file.type === 'external' ? file.external.url : file.type === 'file' ? file?.file.url : ''
      ) ?? [],
    ID: properties.ID?.unique_id?.number || 0,
    isPublished: properties.isPublished?.checkbox ?? false,
    tags: postTags.map((tag) => ({
      id: tag.properties.ID?.unique_id?.number || 0,
      // @ts-ignore
      name: tag.properties.name?.title[0]?.plain_text ?? '',
      slug:
        tag.properties.slug?.formula?.type === 'string'
          ? tag.properties.slug.formula.string!
          : '/not-found',
    })),
    // @ts-ignore
    'AI summary': properties['AI summary']?.rich_text[0]?.plain_text ?? '',
    // @ts-ignore
    title: properties.title?.title[0]?.plain_text ?? '',
  };
}

function structureBlogObject(posts: BlogDbReq, tags: TagsDbReq, authors: AuthorsDbReq): BlogPost[] {
  const structuredPosts: BlogPost[] = posts.results.map((post) => {
    return structureSingleBlogObject(post, tags, authors);
  });

  return structuredPosts;
}

// get all the posts
export async function getAllPosts(client: Client) {
  // TODO: Add published -> !!

  // TODO: Get Paginated content -> Fix this later
  const postsPromise = client.databases.query({
    database_id: getBlogId(),
    filter: {
      property: 'isPublished',
      checkbox: {
        equals: true,
      },
    },
  }) as Promise<BlogDbReq>;
  const tagsPromise = getAllTags(client);
  const authorsPromise = getAllAuthors(client);
  const [posts, tags, authors] = await Promise.all([
    postsPromise.catch((error) => {
      console.error('Error fetching posts:', error);
      return { results: [] };
    }),
    tagsPromise.catch((error) => {
      console.error('Error fetching tags:', error);
      return { results: [] };
    }),
    authorsPromise.catch((error) => {
      console.error('Error fetching authors:', error);
      return { results: [] };
    }),
  ]);

  if (!posts || !tags || !authors) {
    throw new Error('Failed to fetch required data');
  }
  const structuredPosts = structureBlogObject(posts, tags, authors);
  return structuredPosts;
}

async function getAllBlocks(client: Client, blockId: string) {
  let allBlocks: BlockTypes[] = [];

  try {
    let hasMore = true;
    let startCursor: any = undefined;

    while (hasMore) {
      const response = (await retryRequest(() =>
        client.blocks.children.list({
          block_id: blockId,
          start_cursor: startCursor,
          page_size: 100,
        })
      )) as PageContentReq;

      if (!response || !Array.isArray(response.results)) {
        console.warn(`Invalid response for block ID ${blockId}. Skipping.`);
        break;
      }

      const blocks = response.results as BlockTypes[];
      allBlocks = allBlocks.concat(blocks);
      hasMore = response.has_more ?? false;
      startCursor = response.next_cursor;

      const childPromises = blocks
        .filter((block) => block.has_children)
        .map((block) =>
          getAllBlocks(client, block.id)
            .then((childBlocks) => {
              if (Array.isArray(childBlocks)) {
                block.children = childBlocks;
              } else {
                console.warn(`Unexpected child block data for block ID ${block.id}`);
                block.children = [];
              }
            })
            .catch((error) => {
              console.error(`Error retrieving children for block ID ${block.id}:`, error);
              block.children = [];
            })
        );

      await Promise.all(childPromises);
    }
  } catch (error) {
    console.error(`Error retrieving block content for block ID ${blockId}:`, error);
  }

  return allBlocks;
}

export async function getBlogById(client: Client, id: string): Promise<BlogPost | null> {
  // TODO: If not found return null
  try {
    const postPromise = client.databases.query({
      database_id: getBlogId(),
      filter: {
        property: 'ID',
        unique_id: {
          equals: parseInt(id),
        },
      },
    }) as Promise<BlogDbReq>;
    const tagsPromise = getAllTags(client);
    const authorsPromise = getAllAuthors(client);
    const [postObject, tags, authors] = await Promise.all([postPromise, tagsPromise, authorsPromise]);

    if (!postObject || !Array.isArray(postObject.results) || !postObject.results[0]) {
      console.warn(`Blog post with ID ${id} not found.`);
      return null;
    }

    const postResult = postObject.results[0];

    if (!postResult.id) {
      console.error(`Invalid blog post structure for ID ${id}.`);
      return null;
    }

    const contentBlocks = await getAllBlocks(client, postResult.id);
    const content = contentBlocks ? parseBlocksToHTML(contentBlocks) : '';
    const structuredPost = structureSingleBlogObject(postResult, tags, authors, content);

    return structuredPost;
  } catch (error) {
    console.error(`Error retrieving blog post with ID ${id}:`, error);
    return null;
  }
}

export async function getPageById(client: Client, id: string) {
  const myPost = await client.pages.retrieve({
    page_id: id,
  });
  return myPost;
}

export async function getSimilarPosts(client: Client, currentBlogId: string): Promise<BlogPost[]> {
  try {
    const structuredPosts = await getAllPosts(client);
    const currentPost = structuredPosts.find(
      (post) => post.ID === parseInt(currentBlogId)
    );

    if (!currentPost) {
      console.warn(`Blog with ID ${currentBlogId} not found.`);
      return [];
    }

    const currentAuthorIds = currentPost.properties?.author?.relation?.map((relation) => relation.id) || [];
    const currentTagIds = currentPost.properties?.tags?.relation?.map((relation) => relation.id) || [];

    if (!Array.isArray(structuredPosts)) {
      console.error('Structured posts data is invalid.');
      return [];
    }

    const similarPosts = structuredPosts.filter((post) => {
      const postAuthorIds = post.properties?.author?.relation?.map((relation) => relation.id) || [];
      const postTagIds = post.properties?.tags?.relation?.map((relation) => relation.id) || [];

      const hasSharedAuthor = postAuthorIds.some((authorId) => currentAuthorIds.includes(authorId));
      const hasSharedTag = postTagIds.some((tagId) => currentTagIds.includes(tagId));

      //exclude the current post from the results
      return (
        (hasSharedAuthor || hasSharedTag) &&
        post.properties?.ID?.unique_id?.number !== parseInt(currentBlogId)
      );
    });

    return similarPosts;
  } catch (error) {
    console.error(`Error retrieving similar posts for blog ID ${currentBlogId}:`, error);
    return [];
  }
}
