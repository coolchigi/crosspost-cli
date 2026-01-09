import { prisma } from '../db/client';
import { logger } from '../utils/logger';
import { PlatformName } from '@prisma/client';
import * as readline from 'readline';

// Helper to prompt for input
function prompt(question: string, isSecret = false): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    if (isSecret) {
      // For secrets, we'll still show what's typed (limitation of basic readline)
      // In production, you'd use something like 'read-password' package
      process.stdout.write(question);
    }
    
    rl.question(isSecret ? '' : question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// Configure a specific platform
export async function configSetCommand(platformName: string): Promise<void> {
  // Validate platform name
  const validPlatforms: PlatformName[] = ['hashnode', 'devto', 'linkedin'];
  
  if (!validPlatforms.includes(platformName as PlatformName)) {
    logger.error(`Invalid platform: ${platformName}`);
    logger.info(`Valid platforms: ${validPlatforms.join(', ')}`);
    process.exit(1);
  }

  const platform = platformName as PlatformName;
  
  logger.header(`Configure ${platform}`);
  logger.newLine();

  try {
    let config: Record<string, string | null> = {};

    switch (platform) {
      case 'hashnode':
        logger.info('Get your API key from: https://hashnode.com/settings/developer');
        logger.newLine();
        
        config.apiKey = await prompt('Hashnode API Key: ');
        config.host = await prompt('Publication host (e.g., yourblog.hashnode.dev): ');
        
        // Validate host format
        if (config.host && !config.host.includes('.')) {
          config.host = `${config.host}.hashnode.dev`;
        }
        break;

      case 'devto':
        logger.info('Get your API key from: https://dev.to/settings/extensions');
        logger.newLine();
        
        config.apiKey = await prompt('Dev.to API Key: ');
        break;

      case 'linkedin':
        logger.info('LinkedIn setup requires an access token.');
        logger.info('See README for instructions on obtaining one.');
        logger.newLine();
        
        config.apiKey = await prompt('LinkedIn Access Token: ');
        config.userId = await prompt('LinkedIn User ID (urn:li:person:xxxxx): ');
        break;
    }

    // Update database
    await prisma.platform.update({
      where: { name: platform },
      data: {
        apiKey: config.apiKey || null,
        host: config.host || null,
        userId: config.userId || null,
        isActive: true,
        configuredAt: new Date(),
      },
    });

    logger.newLine();
    logger.success(`${platform} configured successfully!`);
    
  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Failed to configure ${platform}: ${error.message}`);
    }
    process.exit(1);
  }
}

// Show current configuration
export async function configShowCommand(): Promise<void> {
  logger.header('Platform Configuration');
  
  try {
    const platforms = await prisma.platform.findMany({
      orderBy: { name: 'asc' },
    });

    for (const platform of platforms) {
      logger.newLine();
      const status = platform.isActive ? '✔ configured' : '○ not configured';
      const statusColor = platform.isActive ? '\x1b[32m' : '\x1b[90m';
      
      console.log(`${statusColor}${platform.name}\x1b[0m (${status})`);
      
      if (platform.isActive) {
        // Show redacted credentials
        if (platform.apiKey) {
          const redacted = platform.apiKey.substring(0, 4) + '...' + platform.apiKey.slice(-4);
          logger.keyValue('API Key', redacted);
        }
        if (platform.host) {
          logger.keyValue('Host', platform.host);
        }
        if (platform.userId) {
          logger.keyValue('User ID', platform.userId);
        }
        if (platform.configuredAt) {
          logger.keyValue('Configured', platform.configuredAt.toLocaleDateString());
        }
      }
    }
    
    logger.newLine();
  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Failed to fetch configuration: ${error.message}`);
    }
    process.exit(1);
  }
}

// List platforms and their status
export async function platformsCommand(): Promise<void> {
  logger.header('Platforms');
  
  try {
    const platforms = await prisma.platform.findMany({
      orderBy: { name: 'asc' },
    });

    logger.newLine();
    
    for (const platform of platforms) {
      const icon = platform.isActive ? '✔' : '○';
      const color = platform.isActive ? '\x1b[32m' : '\x1b[90m';
      const status = platform.isActive ? 'ready' : 'not configured';
      
      console.log(`  ${color}${icon} ${platform.name}\x1b[0m - ${status}`);
    }
    
    logger.newLine();
    
    const unconfigured = platforms.filter(p => !p.isActive);
    if (unconfigured.length > 0) {
      logger.info('Configure a platform with:');
      logger.dim(`  crosspost config set <platform>`);
      logger.newLine();
    }
  } catch (error) {
    if (error instanceof Error) {
      logger.error(`Failed to fetch platforms: ${error.message}`);
    }
    process.exit(1);
  }
}
