# CrossPost CLI

Cross-post your blog content from Hashnode to Dev.to and LinkedIn. Write once, publish everywhere, track everything.

## Features

- **Pull posts from Hashnode** - Fetch any published post by URL or slug
- **Push to Dev.to** - Publish full articles with proper canonical URLs (SEO-friendly)
- **Share on LinkedIn** - Create link posts with excerpts
- **Track publications** - Know exactly where each post has been published
- **Prevent duplicates** - Won't accidentally publish twice to the same platform

## Prerequisites

- [Node.js](https://nodejs.org/) 18 or higher
- [Docker](https://www.docker.com/) (for PostgreSQL)

## Quick Start

```bash
# Clone the repository
git clone https://github.com/yourusername/crosspost-cli.git
cd crosspost-cli

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Start PostgreSQL
docker-compose up -d

# Generate Prisma client
npm run db:generate

# Run database migrations
npm run db:migrate

# Build the CLI
npm run build

# Initialize CrossPost
npm run start -- init
```

## Configuration

### Hashnode

1. Get your API key from [Hashnode Settings > Developer](https://hashnode.com/settings/developer)
2. Configure:

```bash
npm run start -- config set hashnode
# Enter your API key
# Enter your publication host (e.g., yourblog.hashnode.dev)
```

### Dev.to

1. Get your API key from [Dev.to Settings > Extensions](https://dev.to/settings/extensions)
2. Configure:

```bash
npm run start -- config set devto
# Enter your API key
```

### LinkedIn

LinkedIn requires OAuth setup. You'll need:

1. Create an app at [LinkedIn Developer Portal](https://www.linkedin.com/developers/)
2. Request access to "Share on LinkedIn" product
3. Generate an access token with `w_member_social` scope
4. Get your user ID (URN format: `urn:li:person:xxxxx`)

```bash
npm run start -- config set linkedin
# Enter your access token
# Enter your user ID
```

## Usage

### Pull a post from Hashnode

```bash
# By full URL
npm run start -- pull https://yourblog.hashnode.dev/my-awesome-post

# By slug only
npm run start -- pull my-awesome-post
```

### List all posts

```bash
npm run start -- list
```

### View post details

```bash
npm run start -- show 1
```

### Publish to a platform

```bash
# Publish to Dev.to
npm run start -- push 1 devto

# Share on LinkedIn
npm run start -- push 1 linkedin

# Publish to all configured platforms
npm run start -- push 1 --all
```

### View platform status

```bash
npm run start -- platforms
npm run start -- config show
```

## How It Works

1. **Pull**: Fetches post content from Hashnode's GraphQL API and stores it locally in PostgreSQL
2. **Push to Dev.to**: Publishes the full markdown article with a canonical URL pointing back to your Hashnode post (good for SEO)
3. **Push to LinkedIn**: Creates a post with your article title, excerpt, and a link to the original

### Database Schema

- `platforms` - Stores API credentials for each platform
- `posts` - Stores pulled post content (title, markdown, tags, etc.)
- `publications` - Tracks where each post has been published

## Development

```bash
# Run in development mode
npm run dev -- <command>

# Run linting
npm run lint

# Format code
npm run format
```

## Tech Stack

- **TypeScript** - Type-safe JavaScript
- **Commander.js** - CLI framework
- **Prisma** - Database ORM
- **PostgreSQL** - Relational database
- **graphql-request** - Hashnode API client

## License

MIT

## Author

Chigozirim Eke
