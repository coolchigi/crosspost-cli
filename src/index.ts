#!/usr/bin/env node

import { Command } from 'commander';
import dotenv from 'dotenv';
import { initCommand } from './commands/init';
import { configSetCommand, configShowCommand, platformsCommand } from './commands/config';
import { pullCommand } from './commands/pull';
import { listCommand, showCommand } from './commands/list';
import { pushCommand } from './commands/push';
import { disconnectDatabase } from './db/client';

// Load environment variables
dotenv.config();

const program = new Command();

program
  .name('crosspost')
  .description('Cross-post your blog content from Hashnode to Dev.to and LinkedIn')
  .version('0.1.0');

// Initialize database
program
  .command('init')
  .description('Initialize CrossPost database and configuration')
  .action(async () => {
    await initCommand();
    await disconnectDatabase();
  });

// Configuration commands
const configCmd = program
  .command('config')
  .description('Manage platform configuration');

configCmd
  .command('set <platform>')
  .description('Configure a platform (hashnode, devto, linkedin)')
  .action(async (platform: string) => {
    await configSetCommand(platform);
    await disconnectDatabase();
  });

configCmd
  .command('show')
  .description('Show current configuration')
  .action(async () => {
    await configShowCommand();
    await disconnectDatabase();
  });

// List platforms
program
  .command('platforms')
  .description('List configured platforms')
  .action(async () => {
    await platformsCommand();
    await disconnectDatabase();
  });

// Pull post from Hashnode
program
  .command('pull <url>')
  .description('Pull a post from Hashnode by URL or slug')
  .action(async (url: string) => {
    await pullCommand(url);
    await disconnectDatabase();
  });

// List posts
program
  .command('list')
  .description('List all pulled posts and their publication status')
  .action(async () => {
    await listCommand();
    await disconnectDatabase();
  });

// Show post details
program
  .command('show <id>')
  .description('Show details for a specific post')
  .action(async (id: string) => {
    await showCommand(id);
    await disconnectDatabase();
  });

// Push post to platform(s)
program
  .command('push <id> [platform]')
  .description('Publish a post to a platform (devto, linkedin)')
  .option('-a, --all', 'Publish to all configured platforms')
  .action(async (id: string, platform: string | undefined, options: { all?: boolean }) => {
    if (!platform && !options.all) {
      console.error('Error: Specify a platform or use --all');
      console.log('  crosspost push <id> devto');
      console.log('  crosspost push <id> linkedin');
      console.log('  crosspost push <id> --all');
      process.exit(1);
    }
    await pushCommand(id, platform || '', options);
    await disconnectDatabase();
  });

// Handle unknown commands
program.on('command:*', () => {
  console.error('Unknown command:', program.args.join(' '));
  console.log('Run "crosspost --help" for available commands');
  process.exit(1);
});

// Parse arguments
program.parse();
