-- AddForeignKey
ALTER TABLE "contents" ADD CONSTRAINT "contents_coverMediaId_fkey" FOREIGN KEY ("coverMediaId") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;
