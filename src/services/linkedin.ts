import { LinkedInPostRequest } from '../types';

const LINKEDIN_API_URL = 'https://api.linkedin.com/rest/posts';
const LINKEDIN_API_VERSION = '202401';

export class LinkedInService {
  private accessToken: string;
  private userId: string;

  constructor(accessToken: string, userId: string) {
    this.accessToken = accessToken;
    this.userId = userId;
  }

  /**
   * Create a post on LinkedIn with a link to the article
   */
  async createPost(
    title: string,
    excerpt: string,
    articleUrl: string
  ): Promise<{ id: string; url: string }> {
    // Build commentary (the text of the LinkedIn post)
    // LinkedIn posts can be up to 3000 characters
    const commentary = this.buildCommentary(title, excerpt, articleUrl);

    const requestBody: LinkedInPostRequest = {
      author: this.userId.startsWith('urn:') ? this.userId : `urn:li:person:${this.userId}`,
      commentary,
      visibility: 'PUBLIC',
      distribution: {
        feedDistribution: 'MAIN_FEED',
        targetEntities: [],
        thirdPartyDistributionChannels: [],
      },
      lifecycleState: 'PUBLISHED',
      // Include article preview
      content: {
        article: {
          source: articleUrl,
          title: title.slice(0, 200),
          description: excerpt.slice(0, 256),
        },
      },
    };

    try {
      const response = await fetch(LINKEDIN_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.accessToken}`,
          'LinkedIn-Version': LINKEDIN_API_VERSION,
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})) as { message?: string; error?: string };
        const errorMessage = errorData.message || errorData.error || response.statusText;
        throw new Error(`LinkedIn API error (${response.status}): ${errorMessage}`);
      }

      // LinkedIn returns the post ID in the x-restli-id header
      const postId = response.headers.get('x-restli-id') || '';
      
      // Construct the post URL
      const postUrl = postId 
        ? `https://www.linkedin.com/feed/update/${postId}/`
        : '';

      return {
        id: postId,
        url: postUrl,
      };
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to post to LinkedIn: ${error.message}`);
      }
      throw error;
    }
  }

  /**
   * Build the commentary text for a LinkedIn post
   */
  private buildCommentary(title: string, excerpt: string, url: string): string {
    // Keep it engaging but professional
    const lines = [
      `📝 New blog post: ${title}`,
      '',
      excerpt.length > 200 ? excerpt.slice(0, 200) + '...' : excerpt,
      '',
      `Read more: ${url}`,
    ];

    return lines.join('\n');
  }
}