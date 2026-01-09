import { DevtoArticleRequest, DevtoArticleResponse } from '../types';

const DEVTO_API_URL = 'https://dev.to/api/articles';

export class DevtoService {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  /**
   * Publish an article to Dev.to
   */
  async publishArticle(
    title: string,
    markdown: string,
    canonicalUrl: string,
    tags: string[],
    description?: string,
    coverImage?: string
  ): Promise<DevtoArticleResponse> {
    // Dev.to has a limit of 4 tags
    const devtoTags = tags.slice(0, 4).map(tag => 
      // Dev.to tags must be lowercase, alphanumeric, max 30 chars
      tag.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30)
    ).filter(tag => tag.length > 0);

    const requestBody: DevtoArticleRequest = {
      article: {
        title,
        body_markdown: markdown,
        published: true,
        tags: devtoTags,
        canonical_url: canonicalUrl,
        description: description?.slice(0, 200), // Dev.to description limit
        main_image: coverImage,
      },
    };

    try {
      const response = await fetch(DEVTO_API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': this.apiKey,
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})) as { error?: string };
        const errorMessage = errorData.error || response.statusText;
        throw new Error(`Dev.to API error (${response.status}): ${errorMessage}`);
      }

      const data = await response.json() as DevtoArticleResponse;
      return data;
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Failed to publish to Dev.to: ${error.message}`);
      }
      throw error;
    }
  }
}
