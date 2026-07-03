/*
  Warnings:

  - You are about to alter the column `overall_score` on the `evaluations` table. The data in that column could be lost. The data in that column will be cast from `Decimal(4,2)` to `DoublePrecision`.

*/
-- AlterTable
ALTER TABLE "evaluations" ALTER COLUMN "overall_score" SET DATA TYPE DOUBLE PRECISION;
