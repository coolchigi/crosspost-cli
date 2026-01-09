import { prisma } from '../db/client';
import { logger } from '../utils/logger';
import Table from 'cli-table3';
import chalk from 'chalk';

export async function listCommand(): Promise<void> {
  try {
    const posts = await prisma.post.findMany({
      include: {
        publications: {
          include: {
            platform: true,
          },
        },
      },
      orderBy: { pulledAt: 'desc' },
    });

    if (posts.length === 0) {
      logger.info('No posts found.');
      logger.newLine();
      logger.info('Pull a post from Hashnode:');
      logger.dim('  crosspost pull <hashnode-post-url>');
      logger.newLine();
      return;
    }

    logger.header('Posts');
    logger.newLine();

    const table = new Table({
      head: [
        chalk.cyan('ID'),
        chalk.cyan('Title'),
        chalk.cyan('Published To'),
        chalk.cyan('Pulled'),
      ],
      colWidths: [6, 40, 25, 12],
      wordWrap: true,
    });

    for (const post of posts) {
      // Build publication status
      const pubStatuses: string[] = [];
      
      // Check each platform
      const platforms = ['hashnode', 'devto', 'linkedin'] as const;
      for (const platformName of platforms) {
        const pub = post.publications.find(p => p.platform.name === platformName);
        
        if (platformName === 'hashnode') {
          // Source platform - always "published"
          pubStatuses.push(chalk.green('hashnode ✔'));
        } else if (pub) {
          if (pub.status === 'published') {
            pubStatuses.push(chalk.green(`${platformName} ✔`));
          } else if (pub.status === 'failed') {
            pubStatuses.push(chalk.red(`${platformName} ✖`));
          } else {
            pubStatuses.push(chalk.yellow(`${platformName} ○`));
          }
        }
      }

      const publishedTo = pubStatuses.length > 0 
        ? pubStatuses.join('\n') 
        : chalk.dim('source only');

      const pulledDate = post.pulledAt.toLocaleDateString();

      table.push([
        post.id.toString(),
        post.title.length > 37 ? post.title.slice(0, 37) + '...' : post.title,
        publishedTo,
        pulledDate,
      ]);
    }

    console.log(table.toString());
    logger.newLine();
    
    logger.info('View details: crosspost show <id>');
    logger.info('Publish: crosspost push <id> <platform>');
    logger.newLine();

  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Failed to list posts: ${error.message}`);
    }
    process.exit(1);
  }
}

export async function showCommand(postId: string): Promise<void> {
  const id = parseInt(postId, 10);
  
  if (isNaN(id)) {
    logger.error('Invalid post ID. Must be a number.');
    process.exit(1);
  }

  try {
    const post = await prisma.post.findUnique({
      where: { id },
      include: {
        publications: {
          include: {
            platform: true,
          },
        },
      },
    });

    if (!post) {
      logger.error(`Post not found: ${id}`);
      process.exit(1);
    }

    logger.header(post.title);
    
    logger.newLine();
    logger.keyValue('ID', post.id.toString());
    logger.keyValue('Slug', post.slug);
    logger.keyValue('Source', post.sourceUrl);
    logger.keyValue('Tags', post.tags.join(', ') || 'none');
    logger.keyValue('Published', post.publishedAt?.toLocaleDateString() || 'unknown');
    logger.keyValue('Pulled', post.pulledAt.toLocaleDateString());

    if (post.excerpt) {
      logger.newLine();
      logger.dim('Excerpt:');
      console.log(`  ${post.excerpt.slice(0, 200)}${post.excerpt.length > 200 ? '...' : ''}`);
    }

    // Publications status
    logger.newLine();
    console.log(chalk.bold('Publications:'));
    
    const platforms = ['hashnode', 'devto', 'linkedin'] as const;
    
    for (const platformName of platforms) {
      const pub = post.publications.find(p => p.platform.name === platformName);
      
      if (platformName === 'hashnode') {
        console.log(`  ${chalk.green('✔')} ${platformName} (source)`);
        console.log(`    ${chalk.dim(post.sourceUrl)}`);
      } else if (pub) {
        if (pub.status === 'published') {
          console.log(`  ${chalk.green('✔')} ${platformName}`);
          if (pub.externalUrl) {
            console.log(`    ${chalk.dim(pub.externalUrl)}`);
          }
          if (pub.publishedAt) {
            console.log(`    ${chalk.dim('Published: ' + pub.publishedAt.toLocaleDateString())}`);
          }
        } else if (pub.status === 'failed') {
          console.log(`  ${chalk.red('✖')} ${platformName} (failed)`);
          if (pub.errorMessage) {
            console.log(`    ${chalk.red(pub.errorMessage)}`);
          }
        } else {
          console.log(`  ${chalk.yellow('○')} ${platformName} (pending)`);
        }
      } else {
        console.log(`  ${chalk.dim('○')} ${platformName} ${chalk.dim('(not published)')}`);
      }
    }

    logger.newLine();

  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Failed to show post: ${error.message}`);
    }
    process.exit(1);
  }
}
