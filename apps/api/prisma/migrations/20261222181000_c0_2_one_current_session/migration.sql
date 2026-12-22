-- A school has at most one live current session, enforced by the database as well as the API.
-- Prisma ignores partial indexes, so this one and those from c0_2_live_row_uniques are documented as
-- comments in schema.prisma. Do not add matching @@unique entries: Prisma would create full indexes.
CREATE UNIQUE INDEX "AcademicSession_one_current_key" ON "AcademicSession"("instituteId") WHERE "isCurrent" AND "deletedAt" IS NULL;
