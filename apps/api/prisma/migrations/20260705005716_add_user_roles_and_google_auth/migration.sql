-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('learner', 'instructor', 'admin');

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "googleId" TEXT,
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'learner',
ALTER COLUMN "passwordHash" DROP NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "users_googleId_key" ON "users"("googleId");
