import chalk from 'chalk';

export const logger = {
  info: (message: string): void => {
    console.log(chalk.blue('ℹ'), message);
  },

  success: (message: string): void => {
    console.log(chalk.green('✔'), message);
  },

  warning: (message: string): void => {
    console.log(chalk.yellow('⚠'), message);
  },

  error: (message: string): void => {
    console.log(chalk.red('✖'), message);
  },

  dim: (message: string): void => {
    console.log(chalk.dim(message));
  },

  // For headers/titles
  header: (message: string): void => {
    console.log();
    console.log(chalk.bold.cyan(message));
    console.log(chalk.dim('─'.repeat(message.length)));
  },

  // For key-value pairs
  keyValue: (key: string, value: string | number | null | undefined): void => {
    const displayValue = value ?? chalk.dim('not set');
    console.log(`  ${chalk.gray(key + ':')} ${displayValue}`);
  },

  // Blank line
  newLine: (): void => {
    console.log();
  },
};
