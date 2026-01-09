import { prisma, connectDatabase } from '../db/client';
import { logger } from '../utils/logger';
import ora from 'ora';
import { PlatformName } from '@prisma/client';

export async function initCommand(): Promise<void> {
  const spinner = ora('Initializing CrossPost...').start();

  try {
    // Test database connection
    spinner.text = 'Connecting to database...';
    await connectDatabase();
    spinner.succeed('Connected to database');

    // Seed platforms if they don't exist
    spinner.start('Setting up platforms...');
    
    const platforms: PlatformName[] = ['hashnode', 'devto', 'linkedin'];
    
    for (const platformName of platforms) {
      await prisma.platform.upsert({
        where: { name: platformName },
        update: {},
        create: {
          name: platformName,
          isActive: false,
        },
      });
    }
    
    spinner.succeed('Platforms configured');

    logger.newLine();
    logger.success('CrossPost initialized successfully!');
    logger.newLine();
    logger.info('Next steps:');
    logger.dim('  1. Configure your platforms:');
    logger.dim('     crosspost config set hashnode');
    logger.dim('     crosspost config set devto');
    logger.dim('     crosspost config set linkedin');
    logger.newLine();
    logger.dim('  2. Pull a post from Hashnode:');
    logger.dim('     crosspost pull <hashnode-post-url>');
    logger.newLine();
    logger.dim('  3. Push to other platforms:');
    logger.dim('     crosspost push <post-id> devto');
    logger.newLine();
  } catch (error) {
    spinner.fail('Initialization failed');
    
    if (error instanceof Error) {
      if (error.message.includes('connect')) {
        logger.error('Could not connect to database.');
        logger.newLine();
        logger.info('Make sure PostgreSQL is running:');
        logger.dim('  docker-compose up -d');
        logger.newLine();
        logger.info('Then try again:');
        logger.dim('  crosspost init');
      } else {
        logger.error(error.message);
      }
    }
    
    process.exit(1);
  }
}
