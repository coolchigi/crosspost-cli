import { GraphQLClient, gql } from 'graphql-request';
import { HashnodePost, HashnodeResponse } from '../types';

const HASHNODE_API_URL = 'https://gql.hashnode.com';

// GraphQL query to fetch a post by slug
const GET_POST_QUERY = gql`
  query GetPost($host: String!, $slug: String!) {
    publication(host: $host) {
      post(slug: $slug) {
        id
        title
        slug
        content {
          markdown
        }
        brief
        coverImage {
          url
        }
        tags {
          name
          slug
        }
        publishedAt
        url
      }
    }
  }
`;

export class HashnodeService {
  private client: GraphQLClient;
  private host: string;

  constructor(apiKey: string, host: string) {
    this.client = new GraphQLClient(HASHNODE_API_URL, {
      headers: {
        Authorization: apiKey,
      },
    });
    this.host = host;
  }

  /**
   * Extract slug from a Hashnode URL
   * Handles formats like:
   * - https://yourblog.hashnode.dev/my-post-slug
   * - https://hashnode.com/@username/my-post-slug
   * - my-post-slug (just the slug)
   */
  static extractSlug(urlOrSlug: string): string {
    // If it's already just a slug (no slashes or dots)
    if (!urlOrSlug.includes('/') && !urlOrSlug.includes('.')) {
      return urlOrSlug;
    }

    try {
      const url = new URL(urlOrSlug);
      const pathParts = url.pathname.split('/').filter(Boolean);
      
      // Return the last path segment as the slug
      return pathParts[pathParts.length - 1] || '';
    } catch {
      // If URL parsing fails, try to extract slug from path-like string
      const parts = urlOrSlug.split('/').filter(Boolean);
      return parts[parts.length - 1] || urlOrSlug;
    }
  }

  /**
   * Fetch a post by its slug
   */
  async getPost(slug: string): Promise<HashnodePost | null> {
    try {
      const response = await this.client.request<HashnodeResponse>(GET_POST_QUERY, {
        host: this.host,
        slug: slug,
      });

      return response.publication?.post || null;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to fetch post from Hashnode: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Fetch a post by URL or slug
   */
  async getPostByUrl(urlOrSlug: string): Promise<HashnodePost | null> {
    const slug = HashnodeService.extractSlug(urlOrSlug);
    return this.getPost(slug);
  }
}
