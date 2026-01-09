-- CreateEnum
CREATE TYPE "PlatformName" AS ENUM ('hashnode', 'devto', 'linkedin');

-- CreateEnum
CREATE TYPE "PublicationStatus" AS ENUM ('pending', 'published', 'failed');

-- CreateTable
CREATE TABLE "platforms" (
    "id" SERIAL NOT NULL,
    "name" "PlatformName" NOT NULL,
    "api_key" TEXT,
    "api_secret" TEXT,
    "user_id" TEXT,
    "publication_id" TEXT,
    "host" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "configured_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platforms_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posts" (
    "id" SERIAL NOT NULL,
    "source_platform" "PlatformName" NOT NULL,
    "source_id" TEXT NOT NULL,
    "source_url" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "excerpt" TEXT,
    "cover_image_url" TEXT,
    "tags" TEXT[],
    "published_at" TIMESTAMP(3),
    "pulled_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "publications" (
    "id" SERIAL NOT NULL,
    "post_id" INTEGER NOT NULL,
    "platform_id" INTEGER NOT NULL,
    "external_id" TEXT,
    "external_url" TEXT,
    "status" "PublicationStatus" NOT NULL DEFAULT 'pending',
    "error_message" TEXT,
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "publications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "platforms_name_key" ON "platforms"("name");

-- CreateIndex
CREATE INDEX "posts_slug_idx" ON "posts"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "posts_source_platform_source_id_key" ON "posts"("source_platform", "source_id");

-- CreateIndex
CREATE INDEX "publications_post_id_idx" ON "publications"("post_id");

-- CreateIndex
CREATE INDEX "publications_platform_id_idx" ON "publications"("platform_id");

-- CreateIndex
CREATE INDEX "publications_status_idx" ON "publications"("status");

-- CreateIndex
CREATE UNIQUE INDEX "publications_post_id_platform_id_key" ON "publications"("post_id", "platform_id");

-- AddForeignKey
ALTER TABLE "publications" ADD CONSTRAINT "publications_post_id_fkey" FOREIGN KEY ("post_id") REFERENCES "posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "publications" ADD CONSTRAINT "publications_platform_id_fkey" FOREIGN KEY ("platform_id") REFERENCES "platforms"("id") ON DELETE CASCADE ON UPDATE CASCADE;
