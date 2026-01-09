import { prisma } from '../db/client';
import { logger } from '../utils/logger';
import { HashnodeService } from '../services/hashnode';
import ora from 'ora';

export async function pullCommand(urlOrSlug: string): Promise<void> {
  const spinner = ora('Fetching post from Hashnode...').start();

  try {
    // Get Hashnode configuration
    const hashnode = await prisma.platform.findUnique({
      where: { name: 'hashnode' },
    });

    if (!hashnode?.isActive || !hashnode.apiKey || !hashnode.host) {
      spinner.fail('Hashnode is not configured');
      logger.newLine();
      logger.info('Configure Hashnode first:');
      logger.dim('  crosspost config set hashnode');
      process.exit(1);
    }

    // Initialize Hashnode service
    const hashnodeService = new HashnodeService(hashnode.apiKey, hashnode.host);

    // Extract slug and fetch post
    const slug = HashnodeService.extractSlug(urlOrSlug);
    spinner.text = `Fetching post: ${slug}`;

    const post = await hashnodeService.getPostByUrl(urlOrSlug);

    if (!post) {
      spinner.fail('Post not found');
      logger.newLine();
      logger.error(`Could not find post with slug: ${slug}`);
      logger.info(`Make sure the post exists on ${hashnode.host}`);
      process.exit(1);
    }

    spinner.text = 'Saving post to database...';

    // Check if post already exists
    const existingPost = await prisma.post.findUnique({
      where: {
        sourcePlatform_sourceId: {
          sourcePlatform: 'hashnode',
          sourceId: post.id,
        },
      },
    });

    if (existingPost) {
      // Update existing post
      await prisma.post.update({
        where: { id: existingPost.id },
        data: {
          title: post.title,
          slug: post.slug,
          content: post.content.markdown,
          excerpt: post.brief,
          coverImageUrl: post.coverImage?.url,
          tags: post.tags.map(t => t.name),
          sourceUrl: post.url,
          publishedAt: new Date(post.publishedAt),
          pulledAt: new Date(),
        },
      });

      spinner.succeed('Post updated');
      logger.newLine();
      logger.info(`Updated: ${post.title}`);
      logger.keyValue('Post ID', existingPost.id.toString());
      logger.keyValue('Slug', post.slug);
    } else {
      // Create new post
      const newPost = await prisma.post.create({
        data: {
          sourcePlatform: 'hashnode',
          sourceId: post.id,
          sourceUrl: post.url,
          slug: post.slug,
          title: post.title,
          content: post.content.markdown,
          excerpt: post.brief,
          coverImageUrl: post.coverImage?.url,
          tags: post.tags.map(t => t.name),
          publishedAt: new Date(post.publishedAt),
        },
      });

      spinner.succeed('Post saved');
      logger.newLine();
      logger.info(`Pulled: ${post.title}`);
      logger.keyValue('Post ID', newPost.id.toString());
      logger.keyValue('Slug', post.slug);
      logger.keyValue('Tags', post.tags.map(t => t.name).join(', ') || 'none');
    }

    logger.newLine();
    logger.info('Next steps:');
    logger.dim('  crosspost list              # View all posts');
    logger.dim('  crosspost push <id> devto   # Publish to Dev.to');
    logger.dim('  crosspost push <id> linkedin # Share on LinkedIn');
    logger.newLine();

  } catch (error) {
    spinner.fail('Failed to pull post');
    
    if (error instanceof Error) {
      logger.error(error.message);
    }
    
    process.exit(1);
  }
}
