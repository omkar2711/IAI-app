-- CreateEnum
CREATE TYPE "TrackGroup" AS ENUM ('full_stack', 'dsa', 'data_science', 'aptitude', 'general');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('code', 'mcq', 'subjective');

-- DropForeignKey
ALTER TABLE "questions" DROP CONSTRAINT "questions_rubric_id_fkey";

-- AlterTable
ALTER TABLE "questions" DROP COLUMN "category",
ADD COLUMN     "code_language" TEXT,
ADD COLUMN     "mcq_correct_index" INTEGER,
ADD COLUMN     "mcq_explanation" TEXT,
ADD COLUMN     "mcq_options" TEXT[],
ADD COLUMN     "track_id" TEXT NOT NULL,
ADD COLUMN     "type" "QuestionType" NOT NULL,
ALTER COLUMN "rubric_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "submissions" ADD COLUMN     "selected_option" INTEGER,
ALTER COLUMN "answer_text" DROP NOT NULL;

-- DropEnum
DROP TYPE "QuestionCategory";

-- CreateTable
CREATE TABLE "tracks" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "group" "TrackGroup" NOT NULL,
    "description" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tracks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tracks_slug_key" ON "tracks"("slug");

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_track_id_fkey" FOREIGN KEY ("track_id") REFERENCES "tracks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_rubric_id_fkey" FOREIGN KEY ("rubric_id") REFERENCES "rubrics"("id") ON DELETE SET NULL ON UPDATE CASCADE;
