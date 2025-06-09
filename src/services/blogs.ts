import { getAllAuthors } from './authors';
import { getBlogId } from './notion';
import type {
  Authors,
  AuthorsDbReq,
  BlockTypes,
  BlogDbReq,
  BlogPageResult,
  BlogPost,
  PageContentReq,
  Tags,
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
  tags: Tags[],
  authors: Authors[],
  content?: string
): BlogPost {
  const { properties } = post;

  // Destructure properties to fit the new structure
  const createdDate = properties.createdDate?.created_time ?? '';
  const lastEditedDate = properties.lastEditedDate?.last_edited_time ?? '';
  const publishedDate = properties.publishedDate?.date?.start ?? '';
  const authorIds =
    properties.author?.relation?.map((relation: { id: string }) => relation.id) || [];
  const tagIds = properties.tags?.relation?.map((relation: { id: string }) => relation.id) || [];

  // Find authors and tags based on IDs
  const postAuthors = authors?.filter((author) => authorIds.includes(author.id.toString())) || [];
  const postTags = tags?.filter((tag) => tagIds.includes(tag.id.toString())) || [];

  // const authorData = postAuthors.map((author) => ({
  //   id: author.id,
  //   // @ts-ignore
  //   name: author.name,
  //   slug: author.slug,
  //   image: author.image || [],
  //   bio: author.bio || '',
  // }));

  // const tagData = postTags.map((tag) => ({
  //   id: tag.id,
  //   name: tag.name,
  //   slug: tag.slug,
  //   createdDate: tag.createdDate,
  //   lastEditedDate: tag.lastEditedDate,
  // }));

  const slug = //@ts-ignore
    properties.slug?.rich_text?.[0]?.plain_text ??
    // @ts-ignore
    convertToSlug(properties.title?.title[0]?.plain_text ?? '');

  const coverImage =
    properties.coverImage?.files.map((file) =>
      file.type === 'external' ? file.external.url : file.type === 'file' ? file?.file.url : ''
    ) ?? [];

  const structuredPost = {
    createdDate,
    content,
    author: postAuthors,
    tags: postTags,
    slug,
    featured: properties.featured?.checkbox ?? false,
    // @ts-ignore
    seoDescription: properties.seoDescription?.rich_text?.[0]?.plain_text ?? '',
    lastEditedDate,
    publishedDate,
    coverImage,
    ID: properties.ID?.unique_id?.number || 0,
    isPublished: properties.isPublished?.checkbox ?? false,
    // @ts-ignore
    'AI summary': properties['AI summary']?.rich_text[0]?.plain_text ?? '',
    // @ts-ignore
    title: properties.title?.title[0]?.plain_text ?? '',
  };

  return structuredPost;
}

function structureBlogObject(posts: BlogDbReq, tags: Tags[], authors: Authors[]): BlogPost[] {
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
  const [posts, tags, authors] = await Promise.all([postsPromise, tagsPromise, authorsPromise]);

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

export async function getBlogById(
  client: Client,
  id: string,
  includeSimilarBlogs = false
): Promise<BlogPost | null> {
  // TODO: If not found return null
  try {
    const postPromise = client.databases.query({
      database_id: getBlogId(),
      filter: {
        property: 'ID',
        unique_id: {
          equals: parseInt(id) ?? 0,
        },
      },
    }) as Promise<BlogDbReq>;
    const tagsPromise = getAllTags(client);
    const authorsPromise = getAllAuthors(client);
    const [postObject, tags, authors] = await Promise.all([
      postPromise,
      tagsPromise,
      authorsPromise,
    ]);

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

    if (includeSimilarBlogs) {
      const similarPosts = await getSimilarPosts(client, id);
      structuredPost.similarPosts = similarPosts;
    }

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

async function getSimilarPosts(
  client: Client,
  currentBlogId: string,
  limit: number = 5
): Promise<BlogPost[]> {
  try {
    const structuredPosts = await getAllPosts(client);

    if (!Array.isArray(structuredPosts)) {
      console.error('Structured posts data is invalid.');
      return [];
    }

    const currentPost = structuredPosts.find((post) => post.ID === parseInt(currentBlogId));

    if (!currentPost) {
      console.warn(`Blog with ID ${currentBlogId} not found.`);
      return [];
    }

    const currentAuthorIds = currentPost.author?.map((author) => author.id) || [];
    const currentTagIds = currentPost.tags?.map((tag) => tag.id) || [];

    const similarPosts = structuredPosts
      .filter((post) => {
        if (!post.author || !post.tags) return false;

        const postAuthorIds = post.author.map((author) => author.id);
        const postTagIds = post.tags.map((tag) => tag.id);

        const hasSharedAuthor = postAuthorIds.some((authorId) =>
          currentAuthorIds.includes(authorId)
        );
        const hasSharedTag = postTagIds.some((tagId) => currentTagIds.includes(tagId));

        return (hasSharedAuthor || hasSharedTag) && post.ID !== parseInt(currentBlogId);
      })
      .slice(0, limit); // Limit the number of similar posts

    if (similarPosts.length < limit) {
      return structuredPosts.filter((post) => post.ID !== parseInt(currentBlogId)).slice(0, limit);
    }

    return similarPosts;
  } catch (error) {
    console.error(`Error retrieving similar posts for blog ID ${currentBlogId}:`, error);
    return [];
  }
}

export async function getBlogBySlug(
  client: Client,
  slug: string,
  includeSimilarBlogs = false
): Promise<BlogPost | null> {
  try {
    const postPromise = client.databases.query({
      database_id: getBlogId(),
      filter: {
        property: 'slug',
        rich_text: {
          equals: slug,
        },
      },
    }) as Promise<BlogDbReq>;
    const tagsPromise = getAllTags(client);
    const authorsPromise = getAllAuthors(client);
    const [postObject, tags, authors] = await Promise.all([
      postPromise,
      tagsPromise,
      authorsPromise,
    ]);

    if (!postObject || !Array.isArray(postObject.results) || !postObject.results[0]) {
      console.warn(`Blog post with slug ${slug} not found.`);
      return null;
    }

    const postResult = postObject.results[0];

    if (!postResult.id) {
      console.error(`Invalid blog post structure for slug ${slug}.`);
      return null;
    }

    const contentBlocks = await getAllBlocks(client, postResult.id);
    const content = contentBlocks ? parseBlocksToHTML(contentBlocks) : '';
    const structuredPost = structureSingleBlogObject(postResult, tags, authors, content);

    if (includeSimilarBlogs) {
      const similarPosts = await getSimilarPosts(client, structuredPost.ID.toString());
      structuredPost.similarPosts = similarPosts;
    }

    return structuredPost;
  } catch (error) {
    console.error(`Error retrieving blog post with slug ${slug}:`, error);
    return null;
  }
}
