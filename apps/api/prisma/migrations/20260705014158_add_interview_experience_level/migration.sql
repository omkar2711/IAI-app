-- CreateEnum
CREATE TYPE "ExperienceLevel" AS ENUM ('fresher', 'junior', 'mid', 'senior');

-- AlterTable
ALTER TABLE "interview_sessions" ADD COLUMN     "experience_level" "ExperienceLevel" NOT NULL DEFAULT 'fresher';
