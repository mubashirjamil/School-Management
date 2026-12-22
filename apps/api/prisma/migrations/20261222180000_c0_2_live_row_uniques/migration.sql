-- Soft-deleted rows must not keep their code or name reserved, so these unique indexes cover live rows only.
-- Prisma cannot express partial indexes in schema.prisma: the @@unique entries there keep the same index names.
DROP INDEX "Campus_instituteId_code_key";
CREATE UNIQUE INDEX "Campus_instituteId_code_key" ON "Campus"("instituteId", "code") WHERE "deletedAt" IS NULL;

DROP INDEX "AcademicSession_instituteId_name_key";
CREATE UNIQUE INDEX "AcademicSession_instituteId_name_key" ON "AcademicSession"("instituteId", "name") WHERE "deletedAt" IS NULL;

DROP INDEX "SchoolClass_instituteId_academicSessionId_code_key";
CREATE UNIQUE INDEX "SchoolClass_instituteId_academicSessionId_code_key" ON "SchoolClass"("instituteId", "academicSessionId", "code") WHERE "deletedAt" IS NULL;

DROP INDEX "Section_instituteId_classId_code_key";
CREATE UNIQUE INDEX "Section_instituteId_classId_code_key" ON "Section"("instituteId", "classId", "code") WHERE "deletedAt" IS NULL;

DROP INDEX "Subject_instituteId_code_key";
CREATE UNIQUE INDEX "Subject_instituteId_code_key" ON "Subject"("instituteId", "code") WHERE "deletedAt" IS NULL;

