# CrossPost CLI - Product Requirements Document

## Overview

A command-line tool for content creators to manage cross-posting their blog content across multiple platforms. Write once on Hashnode, distribute everywhere, track everything.

---

## Problem Statement

Content creators who write on Hashnode want to expand their reach by cross-posting to Dev.to and LinkedIn. Currently this requires:

1. Manually copying content between platforms
2. Reformatting for each platform's quirks
3. Remembering to set canonical URLs (important for SEO)
4. Losing track of what's been published where

CrossPost solves this by providing a single CLI to pull content from Hashnode, push to other platforms, and track publication status in a local database.

---

## Target User

Technical content creators who:
- Write primarily on Hashnode
- Want to cross-post to Dev.to and LinkedIn
- Are comfortable with command-line tools
- Care about SEO (canonical URLs)

---

## Core Features (MVP)

### 1. Platform Configuration
- Store API credentials for each platform securely
- Validate credentials on setup

### 2. Pull Content from Hashnode
- Fetch a published post by URL or slug
- Store post content (title, markdown, tags, cover image URL) in local database
- Handle images (keep Hashnode URLs - they're publicly accessible)

### 3. Push to Dev.to
- Publish full markdown article
- Set canonical URL pointing to original Hashnode post
- Map tags (Dev.to has tag limits)
- Record publication in database

### 4. Push to LinkedIn
- Create a post with:
  - Excerpt/hook from the article
  - Link to original Hashnode post
- Record publication in database

### 5. Track Publication Status
- View all posts and where they've been published
- Prevent duplicate publishing to same platform
- Show publication URLs

---

## CLI Commands

```bash
# Setup
crosspost init                      # Initialize database
crosspost config set <platform>     # Configure platform credentials

# Content Management
crosspost pull <hashnode-url>       # Pull post from Hashnode, save to DB
crosspost list                      # List all posts and their status
crosspost show <post-id>            # Show post details and publications

# Publishing
crosspost push <post-id> <platform> # Publish post to platform
crosspost push <post-id> --all      # Publish to all configured platforms

# Utilities
crosspost platforms                 # List configured platforms
crosspost config show               # Show current configuration (redacted secrets)
```

---

## Database Schema

```sql
-- Platforms and their credentials
CREATE TABLE platforms (
    id              SERIAL PRIMARY KEY,
    name            VARCHAR(50) UNIQUE NOT NULL,  -- 'hashnode', 'devto', 'linkedin'
    api_key         VARCHAR(500),                  -- encrypted
    api_secret      VARCHAR(500),                  -- encrypted (for OAuth platforms)
    user_id         VARCHAR(255),                  -- platform-specific user identifier
    publication_id  VARCHAR(255),                  -- for Hashnode publication
    configured_at   TIMESTAMP,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Posts pulled from source platform
CREATE TABLE posts (
    id              SERIAL PRIMARY KEY,
    source_platform VARCHAR(50) NOT NULL,         -- where it was originally published
    source_id       VARCHAR(255) NOT NULL,        -- ID on source platform
    source_url      VARCHAR(500) NOT NULL,        -- canonical URL
    slug            VARCHAR(255) NOT NULL,
    title           VARCHAR(500) NOT NULL,
    content         TEXT NOT NULL,                -- markdown content
    excerpt         TEXT,                         -- short description/subtitle
    cover_image_url VARCHAR(500),
    tags            TEXT[],                       -- array of tags
    published_at    TIMESTAMP,                    -- when published on source
    pulled_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(source_platform, source_id)
);

-- Track where each post has been published
CREATE TABLE publications (
    id              SERIAL PRIMARY KEY,
    post_id         INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
    platform_id     INTEGER NOT NULL REFERENCES platforms(id) ON DELETE CASCADE,
    external_id     VARCHAR(255),                 -- ID on target platform
    external_url    VARCHAR(500),                 -- URL on target platform
    status          VARCHAR(50) NOT NULL,         -- 'pending', 'published', 'failed'
    error_message   TEXT,                         -- if failed, why
    published_at    TIMESTAMP,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    UNIQUE(post_id, platform_id)                  -- can only publish once per platform
);

-- Indexes for common queries
CREATE INDEX idx_posts_source ON posts(source_platform, source_id);
CREATE INDEX idx_posts_slug ON posts(slug);
CREATE INDEX idx_publications_post ON publications(post_id);
CREATE INDEX idx_publications_platform ON publications(platform_id);
CREATE INDEX idx_publications_status ON publications(status);
```

---

## API Integrations

### Hashnode (GraphQL)
- **Endpoint**: `https://gql.hashnode.com`
- **Auth**: API key in Authorization header
- **Query**: Fetch post by slug from publication

```graphql
query GetPost($host: String!, $slug: String!) {
  publication(host: $host) {
    post(slug: $slug) {
      id
      title
      slug
      content {
        markdown
      }
      brief
      coverImage {
        url
      }
      tags {
        name
        slug
      }
      publishedAt
      url
    }
  }
}
```

### Dev.to (REST)
- **Endpoint**: `https://dev.to/api/articles`
- **Auth**: `api-key` header
- **Method**: POST

```json
{
  "article": {
    "title": "Post Title",
    "body_markdown": "# Content here...",
    "published": true,
    "tags": ["tag1", "tag2"],
    "canonical_url": "https://yourblog.hashnode.dev/post-slug"
  }
}
```

### LinkedIn (REST)
- **Endpoint**: `https://api.linkedin.com/rest/posts`
- **Auth**: Bearer token + version headers
- **Method**: POST

```json
{
  "author": "urn:li:person:{user_id}",
  "commentary": "I just published: Post Title\n\nBrief excerpt here...\n\nRead more: {url}",
  "visibility": "PUBLIC",
  "distribution": {
    "feedDistribution": "MAIN_FEED"
  },
  "lifecycleState": "PUBLISHED"
}
```

---

## Project Structure

```
crosspost-cli/
├── src/
│   ├── index.ts                 # CLI entry point
│   ├── commands/
│   │   ├── init.ts              # Initialize database
│   │   ├── config.ts            # Platform configuration
│   │   ├── pull.ts              # Pull from Hashnode
│   │   ├── push.ts              # Push to platforms
│   │   ├── list.ts              # List posts
│   │   └── show.ts              # Show post details
│   ├── services/
│   │   ├── hashnode.ts          # Hashnode API client
│   │   ├── devto.ts             # Dev.to API client
│   │   └── linkedin.ts          # LinkedIn API client
│   ├── db/
│   │   ├── client.ts            # Database connection
│   │   ├── schema.prisma        # Prisma schema
│   │   └── migrations/          # SQL migrations
│   ├── utils/
│   │   ├── crypto.ts            # Encrypt/decrypt credentials
│   │   └── logger.ts            # Console output formatting
│   └── types/
│       └── index.ts             # TypeScript interfaces
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

## Tech Stack

| Component | Technology | Why |
|-----------|------------|-----|
| Runtime | Node.js 20+ | Modern JS runtime, good for CLI tools |
| Language | TypeScript | Type safety, better DX |
| CLI Framework | Commander.js | Industry standard, simple API |
| Database | PostgreSQL | Robust, widely used, shows SQL skills |
| ORM | Prisma | Type-safe queries, easy migrations |
| HTTP | Undici/Fetch | Built into Node.js, no extra deps |
| Output | Chalk + cli-table3 | Pretty terminal output |

---

## Success Criteria

1. User can configure Hashnode, Dev.to, and LinkedIn credentials
2. User can pull any published post from their Hashnode blog
3. User can push a post to Dev.to with proper canonical URL
4. User can push a link post to LinkedIn
5. User can see publication status for all posts
6. Duplicate publishing is prevented
7. All data persists in PostgreSQL

---

## Out of Scope (v1)

- Web UI
- Scheduling/automation
- Medium integration (deprecated API)
- Editing posts after publishing
- Analytics/performance tracking
- Image re-hosting
- Multiple Hashnode publications

---

## Build Phases

### Phase 1: Foundation
- Project setup (TypeScript, ESLint, Prettier)
- Database schema and Prisma setup
- Basic CLI structure with Commander.js

### Phase 2: Configuration
- `init` command - create database tables
- `config set` command - store platform credentials
- `platforms` command - list configured platforms

### Phase 3: Hashnode Integration
- `pull` command - fetch post from Hashnode API
- Store post in database
- `list` and `show` commands

### Phase 4: Dev.to Integration
- `push <id> devto` command
- Publish with canonical URL
- Record in publications table

### Phase 5: LinkedIn Integration
- `push <id> linkedin` command
- Create link post with excerpt
- Record in publications table

### Phase 6: Polish
- Error handling and validation
- Help text and documentation
- README with setup instructions

---

## Learning Outcomes

Building this project demonstrates:

| Skill | How It's Demonstrated |
|-------|----------------------|
| SQL/Databases | Schema design, migrations, queries |
| JavaScript/TypeScript | Full application in TS |
| Node.js | CLI tool, async operations |
| API Integration | GraphQL (Hashnode), REST (Dev.to, LinkedIn) |
| Git | Proper commits, branching |
| Problem Solving | Real tool that solves a real problem |
