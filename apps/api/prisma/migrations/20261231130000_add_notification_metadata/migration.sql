-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "metadata" JSONB;

-- CreateIndex
CREATE INDEX "notifications_recipientId_createdAt_idx" ON "notifications"("recipientId", "createdAt");
