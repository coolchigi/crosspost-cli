import { PlatformName, PublicationStatus } from '@prisma/client';

// Re-export Prisma enums for convenience
export { PlatformName, PublicationStatus };

// Hashnode API response types
export interface HashnodePost {
  id: string;
  title: string;
  slug: string;
  content: {
    markdown: string;
  };
  brief: string | null;
  coverImage: {
    url: string;
  } | null;
  tags: Array<{
    name: string;
    slug: string;
  }>;
  publishedAt: string;
  url: string;
}

export interface HashnodeResponse {
  publication: {
    post: HashnodePost | null;
  } | null;
}

// Dev.to API types
export interface DevtoArticleRequest {
  article: {
    title: string;
    body_markdown: string;
    published: boolean;
    tags: string[];
    canonical_url: string;
    description?: string;
    main_image?: string;
  };
}

export interface DevtoArticleResponse {
  id: number;
  url: string;
  title: string;
  published_at: string;
}

// LinkedIn API types
export interface LinkedInPostRequest {
  author: string;
  commentary: string;
  visibility: 'PUBLIC' | 'CONNECTIONS';
  distribution: {
    feedDistribution: 'MAIN_FEED' | 'NONE';
    targetEntities: string[];
    thirdPartyDistributionChannels: string[];
  };
  lifecycleState: 'PUBLISHED' | 'DRAFT';
  content?: {
    article: {
      source: string;
      title: string;
      description: string;
    };
  };
}

// CLI command result types
export interface CommandResult {
  success: boolean;
  message: string;
  data?: unknown;
}

// Platform configuration input
export interface PlatformConfig {
  apiKey?: string;
  apiSecret?: string;
  userId?: string;
  publicationId?: string;
  host?: string;
}
