import { Client } from '@notionhq/client';
import type { Newsletter, NewsletterDbReq, NewsletterPageResult, NewsletterPageProperties } from '../types/notionTypes';

function structureNewsletterEmails(newsletterData: { results: NewsletterPageResult[] }): Newsletter[] {
  const structuredEmails: Newsletter[] = newsletterData.results.map((newsletter) => {
    const { properties } = newsletter;

    return {
      ID: properties.ID?.unique_id?.number || 0,
      // @ts-ignore
      emailId: properties.emailId?.title?.[0]?.plain_text ?? '',
      createdDate: properties.createdDate?.created_time ?? '',
      lastEditedDate: properties.lastEditedDate?.last_edited_time ?? '',
      // @ts-ignore
      name: properties.name?.rich_text?.[0]?.plain_text ?? undefined,
    };
  });

  return structuredEmails;
}

export async function getAllSubscribers(client: Client): Promise<Newsletter[]> {
  const newsletterId = process.env.NOTION_NEWSLETTER_DB_ID || '';
  if (!newsletterId) {
    throw new Error('Newsletter Database ID is required.');
  }

  try {
    const response = await client.databases.query({
      database_id: newsletterId,
    }) as NewsletterDbReq;

    return structureNewsletterEmails(response);
  } catch (error) {
    console.error('Error fetching all subscribers:', error);
    throw error;
  }
}

export async function getSubscriberFromEmail(client: Client, emailId: string): Promise<Newsletter | null> {
  const newsletterId = process.env.NOTION_NEWSLETTER_DB_ID || ''; 
  if (!newsletterId) {
    throw new Error('Newsletter Database ID is required.');
  }

  try {
    const response = await client.databases.query({
      database_id: newsletterId,
      filter: {
        property: 'emailId',
        title: {
          equals: emailId,
        },
      },
    }) as NewsletterDbReq;

    const { results } = response;
    if (results.length === 0) return null;

    return structureNewsletterEmails({ results })[0];
  } catch (error) {
    console.error('Error fetching subscriber by email:', error);
    throw error;
  }
}

export async function getSubscriberFromId(client: Client, subscriberId: number): Promise<Newsletter | null> {
  const newsletterId = process.env.NOTION_NEWSLETTER_DB_ID || '';
  if (!newsletterId) {
    throw new Error('Newsletter Database ID is required.');
  }

  try {
    const response = await client.databases.query({
      database_id: newsletterId,
      filter: {
        property: 'ID',
        number: {
          equals: subscriberId,
        },
      },
    }) as NewsletterDbReq;

    const { results } = response;
    if (results.length === 0) return null;

    return structureNewsletterEmails({ results })[0];
  } catch (error) {
    console.error('Error fetching subscriber by ID:', error);
    throw error;
  }
}

// export async function createNewSubscriber(client: Client, name: string, email: string): Promise<NewsletterPageProperties> {
//   const newsletterId = process.env.NOTION_NEWSLETTER_DB_ID || '';
//   if (!newsletterId) {
//     throw new Error('Newsletter Database ID is required.');
//   }

//   try {
//     const newSubscriber = await client.pages.create({
//       parent: {
//         database_id: newsletterId,
//       },
//       properties: {
//         name: {
//           rich_text: [
//             {
//               text: {
//                 content: name,
//               },
//             },
//           ],
//         },
//         emailId: {
//           title: [
//             {
//               text: {
//                 content: email,
//               },
//             },
//           ],
//         },
//         createdDate: {
//           created_time: new Date().toISOString(),
//         },
//         lastEditedDate: {
//           last_edited_time: new Date().toISOString(),  
//         },
//       },
//     });

//     const subscriber: NewsletterPageProperties = {
//       ID: {
//         unique_id: { 
//           prefix: "EMAIL",
//           number: parseInt(newSubscriber.id,10),
//         }, 
//       },
//       emailId: {
//         title: [{ text: { content: email } }],
//       },
//       createdDate: {
//         created_time: new Date().toISOString(),
//       },
//       lastEditedDate: {
//         last_edited_time: new Date().toISOString(),
//       },
//       name: {
//         rich_text: [
//           {
//             type:"text",
//             text: {
//               content: name,
//             },
//           },
//         ],
//       },
//     };

//     return subscriber;
//   } catch (error) {
//     console.error('Error creating new subscriber:', error);
//     throw error;
//   }
// }

