import { prisma } from '../db/client';
import { logger } from '../utils/logger';
import { DevtoService } from '../services/devto';
import { LinkedInService } from '../services/linkedin';
import { PlatformName } from '@prisma/client';
import ora from 'ora';

export async function pushCommand(
  postId: string,
  platformName: string,
  options: { all?: boolean }
): Promise<void> {
  const id = parseInt(postId, 10);

  if (isNaN(id)) {
    logger.error('Invalid post ID. Must be a number.');
    process.exit(1);
  }

  // Get the post
  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      publications: {
        include: { platform: true },
      },
    },
  });

  if (!post) {
    logger.error(`Post not found: ${id}`);
    process.exit(1);
  }

  // Determine which platforms to publish to
  let targetPlatforms: PlatformName[] = [];

  if (options.all) {
    targetPlatforms = ['devto', 'linkedin'];
  } else {
    const validPlatforms: PlatformName[] = ['devto', 'linkedin'];
    if (!validPlatforms.includes(platformName as PlatformName)) {
      logger.error(`Invalid platform: ${platformName}`);
      logger.info(`Valid platforms: ${validPlatforms.join(', ')}`);
      process.exit(1);
    }
    targetPlatforms = [platformName as PlatformName];
  }

  logger.header(`Publishing: ${post.title}`);
  logger.newLine();

  // Publish to each platform
  for (const target of targetPlatforms) {
    await publishToPlatform(post, target);
  }

  logger.newLine();
  logger.info('View status: crosspost show ' + id);
  logger.newLine();
}

async function publishToPlatform(
  post: {
    id: number;
    title: string;
    content: string;
    excerpt: string | null;
    sourceUrl: string;
    tags: string[];
    coverImageUrl: string | null;
    publications: Array<{
      platform: { name: PlatformName };
      status: string;
    }>;
  },
  platformName: PlatformName
): Promise<void> {
  const spinner = ora(`Publishing to ${platformName}...`).start();

  try {
    // Check if already published
    const existingPub = post.publications.find(
      p => p.platform.name === platformName && p.status === 'published'
    );

    if (existingPub) {
      spinner.warn(`Already published to ${platformName}`);
      return;
    }

    // Get platform configuration
    const platform = await prisma.platform.findUnique({
      where: { name: platformName },
    });

    if (!platform?.isActive || !platform.apiKey) {
      spinner.fail(`${platformName} is not configured`);
      logger.dim(`  Run: crosspost config set ${platformName}`);
      return;
    }

    let externalId: string | undefined;
    let externalUrl: string | undefined;

    // Publish based on platform
    switch (platformName) {
      case 'devto': {
        const devto = new DevtoService(platform.apiKey);
        const result = await devto.publishArticle(
          post.title,
          post.content,
          post.sourceUrl, // canonical URL
          post.tags,
          post.excerpt || undefined,
          post.coverImageUrl || undefined
        );
        externalId = result.id.toString();
        externalUrl = result.url;
        break;
      }

      case 'linkedin': {
        if (!platform.userId) {
          spinner.fail('LinkedIn user ID not configured');
          logger.dim(`  Run: crosspost config set linkedin`);
          return;
        }
        
        const linkedin = new LinkedInService(platform.apiKey, platform.userId);
        const result = await linkedin.createPost(
          post.title,
          post.excerpt || post.content.slice(0, 200),
          post.sourceUrl
        );
        externalId = result.id;
        externalUrl = result.url;
        break;
      }

      default:
        spinner.fail(`Publishing to ${platformName} is not supported`);
        return;
    }

    // Record publication in database
    await prisma.publication.upsert({
      where: {
        postId_platformId: {
          postId: post.id,
          platformId: platform.id,
        },
      },
      update: {
        status: 'published',
        externalId,
        externalUrl,
        publishedAt: new Date(),
        errorMessage: null,
      },
      create: {
        postId: post.id,
        platformId: platform.id,
        status: 'published',
        externalId,
        externalUrl,
        publishedAt: new Date(),
      },
    });

    spinner.succeed(`Published to ${platformName}`);
    if (externalUrl) {
      logger.dim(`  ${externalUrl}`);
    }

  } catch (error) {
    spinner.fail(`Failed to publish to ${platformName}`);

    // Get platform for recording failure
    const platform = await prisma.platform.findUnique({
      where: { name: platformName },
    });

    if (platform) {
      // Record failure in database
      await prisma.publication.upsert({
        where: {
          postId_platformId: {
            postId: post.id,
            platformId: platform.id,
          },
        },
        update: {
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
        create: {
          postId: post.id,
          platformId: platform.id,
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }

    if (error instanceof Error) {
      logger.dim(`  ${error.message}`);
    }
  }
}
