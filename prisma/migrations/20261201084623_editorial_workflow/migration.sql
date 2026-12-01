-- AlterEnum
ALTER TYPE "ContentStatus" ADD VALUE 'REJETE';

-- AlterTable
ALTER TABLE "contents" ADD COLUMN     "category" TEXT,
ADD COLUMN     "rejectionReason" TEXT;

-- CreateTable
CREATE TABLE "content_status_history" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "fromStatus" "ContentStatus" NOT NULL,
    "toStatus" "ContentStatus" NOT NULL,
    "actorId" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "content_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "content_status_history_contentId_createdAt_idx" ON "content_status_history"("contentId", "createdAt");

-- AddForeignKey
ALTER TABLE "content_status_history" ADD CONSTRAINT "content_status_history_contentId_fkey" FOREIGN KEY ("contentId") REFERENCES "contents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_status_history" ADD CONSTRAINT "content_status_history_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
