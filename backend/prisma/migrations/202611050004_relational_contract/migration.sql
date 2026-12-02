-- Các khóa đơn đã được thay bằng khóa ghép trong schema Prisma.
ALTER TABLE organization DROP CONSTRAINT "organization_districtId_fkey", DROP CONSTRAINT "organization_wardId_fkey";
ALTER TABLE employer_profile DROP CONSTRAINT "employer_profile_districtId_fkey", DROP CONSTRAINT "employer_profile_wardId_fkey";
ALTER TABLE job_posting DROP CONSTRAINT "job_posting_districtId_fkey", DROP CONSTRAINT "job_posting_wardId_fkey";
ALTER TABLE job_shift_date DROP CONSTRAINT "job_shift_date_jobShiftTemplateId_fkey";
ALTER TABLE job_shift_slot ADD COLUMN "agreedSalary" decimal(14,2),
  ADD CONSTRAINT agreed_salary_valid CHECK ("agreedSalary" IS NULL OR "agreedSalary">=0);
CREATE FUNCTION snapshot_assignment_salary() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status IN ('RESERVED','ASSIGNED','COMPLETED') AND (TG_OP='INSERT' OR NEW."workerId" IS DISTINCT FROM OLD."workerId" OR OLD.status='AVAILABLE') THEN
    SELECT salary INTO NEW."agreedSalary" FROM job_shift_date WHERE id=NEW."shiftDateId";
  ELSIF NEW.status='AVAILABLE' THEN NEW."agreedSalary"=NULL;
  ELSIF TG_OP='UPDATE' AND NEW."agreedSalary" IS DISTINCT FROM OLD."agreedSalary" THEN
    RAISE EXCEPTION 'Không thể sửa mức lương đã thỏa thuận của suất làm' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER assignment_salary_snapshot BEFORE INSERT OR UPDATE ON job_shift_slot FOR EACH ROW EXECUTE FUNCTION snapshot_assignment_salary();

CREATE FUNCTION enforce_chat_references() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.type<>'SYSTEM' AND NOT EXISTS(SELECT 1 FROM conversation_participant WHERE "conversationId"=NEW."conversationId" AND "userId"=NEW."senderId" AND "leftAt" IS NULL) THEN RAISE EXCEPTION 'Người gửi phải là thành viên cuộc trò chuyện' USING ERRCODE='23514'; END IF;
  IF NEW."applicationId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM application a JOIN conversation c ON c."jobPostingId"=a."jobPostingId" WHERE a.id=NEW."applicationId" AND a."workerId"=NEW."senderId" AND c.id=NEW."conversationId") THEN RAISE EXCEPTION 'Đơn ứng tuyển không khớp người gửi hoặc cuộc trò chuyện' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER chat_reference_integrity BEFORE INSERT OR UPDATE ON chat_message FOR EACH ROW EXECUTE FUNCTION enforce_chat_references();
