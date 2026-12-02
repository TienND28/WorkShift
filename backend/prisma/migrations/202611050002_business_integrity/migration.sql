-- Ràng buộc nghiệp vụ phải được giữ ngay cả khi ghi dữ liệu ngoài API.
ALTER TABLE "user" ADD CONSTRAINT user_email_normalized CHECK (email = lower(btrim(email))),
  ADD CONSTRAINT user_username_normalized CHECK (username = lower(btrim(username)));
ALTER TABLE user_auth_provider ADD CONSTRAINT provider_supported CHECK (provider IN ('GOOGLE','EMAIL','LOCAL'));
ALTER TABLE worker_profile ADD CONSTRAINT worker_values_valid CHECK
  (("expectedSalary" IS NULL OR "expectedSalary" >= 0) AND "experienceYears" >= 0 AND "ratingAvg" BETWEEN 0 AND 5 AND "completedShifts" >= 0 AND "noShowCount" >= 0);
ALTER TABLE worker_availability ADD CONSTRAINT worker_availability_valid CHECK
  (weekday BETWEEN 0 AND 6 AND "startTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "endTime" ~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$' AND "startTime" < "endTime");
ALTER TABLE template_weekday ADD CONSTRAINT weekday_valid CHECK (weekday BETWEEN 0 AND 6);
ALTER TABLE email_verification ADD CONSTRAINT otp_attempts_valid CHECK (attempts BETWEEN 0 AND 5);
ALTER TABLE organization ADD CONSTRAINT organization_level_valid CHECK ("verificationLevel" BETWEEN 0 AND 2),
  ADD CONSTRAINT organization_coordinates_valid CHECK ((latitude IS NULL) = (longitude IS NULL) AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT organization_email_normalized CHECK (email=lower(btrim(email))),
  ADD CONSTRAINT organization_district_parent FOREIGN KEY ("districtId","provinceId") REFERENCES district(id,"provinceId"),
  ADD CONSTRAINT organization_ward_parent FOREIGN KEY ("wardId","districtId") REFERENCES ward(id,"districtId");
ALTER TABLE employer_profile ADD CONSTRAINT employer_coordinates_valid CHECK ((latitude IS NULL) = (longitude IS NULL) AND latitude BETWEEN -90 AND 90 AND longitude BETWEEN -180 AND 180),
  ADD CONSTRAINT employer_location_hierarchy CHECK (("districtId" IS NULL OR "provinceId" IS NOT NULL) AND ("wardId" IS NULL OR "districtId" IS NOT NULL)),
  ADD CONSTRAINT employer_district_parent FOREIGN KEY ("districtId","provinceId") REFERENCES district(id,"provinceId"),
  ADD CONSTRAINT employer_ward_parent FOREIGN KEY ("wardId","districtId") REFERENCES ward(id,"districtId"),
  ADD CONSTRAINT employer_email_verified CHECK (NOT "contactEmailVerified" OR ("contactEmail" IS NOT NULL AND "contactEmailVerifiedAt" IS NOT NULL));
ALTER TABLE job_posting ADD CONSTRAINT posting_views_valid CHECK ("viewCount" >= 0),
  ADD CONSTRAINT posting_location_hierarchy CHECK (("districtId" IS NULL OR "provinceId" IS NOT NULL) AND ("wardId" IS NULL OR "districtId" IS NOT NULL)),
  ADD CONSTRAINT posting_district_parent FOREIGN KEY ("districtId","provinceId") REFERENCES district(id,"provinceId"),
  ADD CONSTRAINT posting_ward_parent FOREIGN KEY ("wardId","districtId") REFERENCES ward(id,"districtId");
ALTER TABLE job ADD CONSTRAINT job_sort_valid CHECK ("sortOrder" >= 0);
ALTER TABLE job_shift_template ADD CONSTRAINT template_values_valid CHECK
  (salary >= 0 AND "slotsPerShift" BETWEEN 1 AND 500 AND "effectiveFrom" <= "effectiveTo" AND "startTime" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' AND "endTime" ~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$' AND "startTime" <> "endTime");
ALTER TABLE job_shift_date ADD CONSTRAINT shift_values_valid CHECK
  (salary >= 0 AND "totalSlots" BETWEEN 1 AND 500 AND "initialRequestedSlots" BETWEEN 1 AND 500 AND "endsAt" > "startsAt" AND "endsAt" <= "startsAt" + interval '24 hours'),
  ADD CONSTRAINT shift_template_job FOREIGN KEY ("jobShiftTemplateId","jobId") REFERENCES job_shift_template(id,"jobId");
ALTER TABLE job_shift_slot ADD CONSTRAINT slot_values_valid CHECK ("slotNumber" > 0 AND version >= 0),
  ADD CONSTRAINT available_slot_unassigned CHECK (status <> 'AVAILABLE' OR ("workerId" IS NULL AND "assignedBy" IS NULL AND "applicationId" IS NULL AND "assignedAt" IS NULL)),
  ADD CONSTRAINT reserved_slot_has_worker CHECK (status <> 'RESERVED' OR "workerId" IS NOT NULL),
  ADD CONSTRAINT assigned_slot_timestamp CHECK (status NOT IN ('ASSIGNED','RESERVED','COMPLETED') OR "assignedAt" IS NOT NULL);
CREATE UNIQUE INDEX slot_worker_once_per_shift ON job_shift_slot("shiftDateId","workerId") WHERE "workerId" IS NOT NULL AND status IN ('RESERVED','ASSIGNED','COMPLETED');
CREATE UNIQUE INDEX organization_position_name_ci ON organization_position("organizationId",lower(name));
CREATE UNIQUE INDEX organization_single_owner ON organization_member("organizationId") WHERE role='OWNER' AND status='ACTIVE';
ALTER TABLE organization_member ADD CONSTRAINT member_email_normalized CHECK ("inviteEmail"=lower(btrim("inviteEmail"))),
  ADD CONSTRAINT active_member_has_user CHECK (status <> 'ACTIVE' OR "userId" IS NOT NULL);
ALTER TABLE conversation_participant ADD CONSTRAINT unread_nonnegative CHECK ("unreadCount" >= 0);
ALTER TABLE chat_message ADD CONSTRAINT message_sender_valid CHECK ((type='SYSTEM' AND "senderId" IS NULL) OR (type<>'SYSTEM' AND "senderId" IS NOT NULL)),
  ADD CONSTRAINT application_message_link CHECK ((type='APPLICATION_SHARE') = ("applicationId" IS NOT NULL)),
  ADD CONSTRAINT message_not_blank CHECK (length(btrim(content)) > 0);
ALTER TABLE application ADD CONSTRAINT application_version_valid CHECK (version >= 0);

CREATE FUNCTION enforce_profile_type() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_profile WHERE id=NEW."profileId" AND type::text=TG_ARGV[0]) THEN
    RAISE EXCEPTION 'Hồ sơ không đúng vai trò' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER worker_profile_type BEFORE INSERT OR UPDATE ON worker_profile FOR EACH ROW EXECUTE FUNCTION enforce_profile_type('WORKER');
CREATE TRIGGER employer_profile_type BEFORE INSERT OR UPDATE ON employer_profile FOR EACH ROW EXECUTE FUNCTION enforce_profile_type('EMPLOYER');
CREATE FUNCTION immutable_profile_type() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN IF NEW.type<>OLD.type THEN RAISE EXCEPTION 'Không thể thay đổi loại hồ sơ' USING ERRCODE='23514'; END IF; RETURN NEW; END $$;
CREATE TRIGGER profile_type_immutable BEFORE UPDATE ON user_profile FOR EACH ROW EXECUTE FUNCTION immutable_profile_type();

CREATE FUNCTION enforce_organization_owner() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE org_id uuid;
BEGIN
  IF TG_TABLE_NAME='organization' THEN org_id=NEW.id; ELSE org_id=COALESCE(NEW."organizationId",OLD."organizationId"); END IF;
  IF EXISTS (SELECT 1 FROM organization WHERE id=org_id) AND NOT EXISTS
    (SELECT 1 FROM organization o JOIN organization_member m ON m."organizationId"=o.id WHERE o.id=org_id AND m."userId"=o."ownerId" AND m.role='OWNER' AND m.status='ACTIVE') THEN
    RAISE EXCEPTION 'Tổ chức phải có chủ sở hữu đang hoạt động tương ứng' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER organization_owner_membership AFTER INSERT OR UPDATE ON organization DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_organization_owner();
CREATE CONSTRAINT TRIGGER member_owner_membership AFTER INSERT OR UPDATE OR DELETE ON organization_member DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION enforce_organization_owner();

CREATE FUNCTION enforce_job_department() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."organizationPositionId" IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organization_position op JOIN job_posting p ON p."organizationId"=op."organizationId" WHERE op.id=NEW."organizationPositionId" AND p.id=NEW."jobPostingId" AND op."catalogPositionId"=NEW."positionId") THEN
    RAISE EXCEPTION 'Bộ phận phải thuộc tổ chức đăng tin và đúng danh mục vị trí' USING ERRCODE='23514';
  END IF;
  IF TG_OP='UPDATE' AND NEW."jobPostingId"<>OLD."jobPostingId" THEN RAISE EXCEPTION 'Không thể chuyển vị trí sang tin khác' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER job_department_integrity BEFORE INSERT OR UPDATE ON job FOR EACH ROW EXECUTE FUNCTION enforce_job_department();

CREATE FUNCTION enforce_shift_integrity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE expected_start timestamptz; expected_end timestamptz;
BEGIN
  IF NEW."startTime" !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' OR NEW."endTime" !~ '^(([01][0-9]|2[0-3]):[0-5][0-9]|24:00)$' OR NEW."startTime"=NEW."endTime" THEN RAISE EXCEPTION 'Giờ ca không hợp lệ' USING ERRCODE='23514'; END IF;
  expected_start=(NEW.date + NEW."startTime"::time) AT TIME ZONE 'Asia/Ho_Chi_Minh';
  expected_end=(NEW.date + NEW."endTime"::time) AT TIME ZONE 'Asia/Ho_Chi_Minh';
  IF expected_end<=expected_start THEN expected_end=expected_end+interval '1 day'; END IF;
  IF NEW."startsAt"<>expected_start OR NEW."endsAt"<>expected_end THEN RAISE EXCEPTION 'Thời điểm ca không khớp ngày và giờ Việt Nam' USING ERRCODE='23514'; END IF;
  IF TG_OP='UPDATE' THEN
    IF (NEW."jobId",NEW."startsAt",NEW."endsAt") IS DISTINCT FROM (OLD."jobId",OLD."startsAt",OLD."endsAt") AND (EXISTS(SELECT 1 FROM application_shift WHERE "shiftDateId"=OLD.id) OR EXISTS(SELECT 1 FROM job_shift_slot WHERE "shiftDateId"=OLD.id AND status IN ('RESERVED','ASSIGNED','COMPLETED'))) THEN RAISE EXCEPTION 'Không thể chuyển lịch ca đã có đơn hoặc người nhận' USING ERRCODE='23514'; END IF;
    IF EXISTS(SELECT 1 FROM job_shift_slot WHERE "shiftDateId"=NEW.id AND "slotNumber">NEW."totalSlots") THEN RAISE EXCEPTION 'Sức chứa không được nhỏ hơn các suất hiện có' USING ERRCODE='23514'; END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER shift_integrity BEFORE INSERT OR UPDATE ON job_shift_date FOR EACH ROW EXECUTE FUNCTION enforce_shift_integrity();

CREATE FUNCTION enforce_application_shift() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a application; s job_shift_date;
BEGIN
  SELECT * INTO a FROM application WHERE id=NEW."applicationId" FOR UPDATE;
  SELECT * INTO s FROM job_shift_date WHERE id=NEW."shiftDateId";
  IF NOT EXISTS(SELECT 1 FROM job WHERE id=s."jobId" AND "jobPostingId"=a."jobPostingId") THEN RAISE EXCEPTION 'Ca không thuộc tin tuyển dụng trong đơn' USING ERRCODE='23514'; END IF;
  IF a.status<>'PENDING' THEN RAISE EXCEPTION 'Chỉ có thể chọn ca cho đơn đang chờ duyệt' USING ERRCODE='23514'; END IF;
  PERFORM 1 FROM "user" WHERE id=a."workerId" FOR UPDATE;
  IF EXISTS(SELECT 1 FROM application_shift aps JOIN application other ON other.id=aps."applicationId" JOIN job_shift_date old_shift ON old_shift.id=aps."shiftDateId" WHERE other."workerId"=a."workerId" AND other.status IN ('PENDING','SHORTLISTED','ACCEPTED') AND (aps."applicationId",aps."shiftDateId")<>(NEW."applicationId",NEW."shiftDateId") AND s."startsAt"<old_shift."endsAt" AND old_shift."startsAt"<s."endsAt") THEN RAISE EXCEPTION 'Các ca ứng tuyển trùng thời gian' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER application_shift_integrity BEFORE INSERT OR UPDATE ON application_shift FOR EACH ROW EXECUTE FUNCTION enforce_application_shift();

CREATE FUNCTION enforce_slot_integrity() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s job_shift_date;
BEGIN
  SELECT * INTO s FROM job_shift_date WHERE id=NEW."shiftDateId" FOR UPDATE;
  IF NEW."slotNumber">s."totalSlots" THEN RAISE EXCEPTION 'Suất làm vượt sức chứa của ca' USING ERRCODE='23514'; END IF;
  IF NEW."workerId" IS NOT NULL AND NEW.status IN ('ASSIGNED','RESERVED','COMPLETED') THEN
    PERFORM pg_advisory_xact_lock(hashtextextended(NEW."workerId"::text,0));
    IF EXISTS (SELECT 1 FROM job_shift_slot sl JOIN job_shift_date sd ON sd.id=sl."shiftDateId" WHERE sl."workerId"=NEW."workerId" AND sl.id<>NEW.id AND sl.status IN ('ASSIGNED','RESERVED','COMPLETED') AND sd."startsAt"<s."endsAt" AND s."startsAt"<sd."endsAt") THEN RAISE EXCEPTION 'Người lao động đã nhận ca trùng giờ' USING ERRCODE='23514'; END IF;
  END IF;
  IF NEW."applicationId" IS NOT NULL AND NOT EXISTS(SELECT 1 FROM application a JOIN application_shift aps ON aps."applicationId"=a.id WHERE a.id=NEW."applicationId" AND a."workerId"=NEW."workerId" AND aps."shiftDateId"=NEW."shiftDateId" AND a.status IN ('PENDING','SHORTLISTED','ACCEPTED')) THEN RAISE EXCEPTION 'Suất làm không khớp người và ca trong đơn' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER slot_integrity BEFORE INSERT OR UPDATE ON job_shift_slot FOR EACH ROW EXECUTE FUNCTION enforce_slot_integrity();

CREATE FUNCTION enforce_application_lifecycle() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP='UPDATE' AND (NEW."workerId",NEW."jobPostingId") IS DISTINCT FROM (OLD."workerId",OLD."jobPostingId") THEN RAISE EXCEPTION 'Không thể đổi người hoặc tin của đơn' USING ERRCODE='23514'; END IF;
  IF TG_OP='UPDATE' AND NEW.status<>OLD.status AND NOT
    ((OLD.status='PENDING' AND NEW.status IN ('SHORTLISTED','ACCEPTED','REJECTED','WITHDRAWN','EXPIRED')) OR (OLD.status='SHORTLISTED' AND NEW.status IN ('ACCEPTED','REJECTED','WITHDRAWN','EXPIRED')) OR (OLD.status='ACCEPTED' AND NEW.status='WITHDRAWN')) THEN RAISE EXCEPTION 'Chuyển trạng thái đơn không hợp lệ' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER application_lifecycle BEFORE INSERT OR UPDATE ON application FOR EACH ROW EXECUTE FUNCTION enforce_application_lifecycle();

CREATE FUNCTION require_application_selection() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE app_id uuid;
BEGIN
  IF TG_TABLE_NAME='application' THEN app_id=NEW.id; ELSE app_id=COALESCE(NEW."applicationId",OLD."applicationId"); END IF;
  IF EXISTS(SELECT 1 FROM application WHERE id=app_id) AND NOT EXISTS(SELECT 1 FROM application_shift WHERE "applicationId"=app_id) THEN RAISE EXCEPTION 'Đơn ứng tuyển phải có ít nhất một ca' USING ERRCODE='23514'; END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER application_has_selection AFTER INSERT OR UPDATE ON application DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_application_selection();
CREATE CONSTRAINT TRIGGER selection_not_empty AFTER DELETE OR UPDATE ON application_shift DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION require_application_selection();

CREATE FUNCTION protect_audit_events() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN RAISE EXCEPTION 'Lịch sử ứng tuyển chỉ được thêm mới' USING ERRCODE='23514'; END $$;
CREATE TRIGGER application_events_immutable BEFORE UPDATE OR DELETE ON application_event FOR EACH ROW EXECUTE FUNCTION protect_audit_events();

-- Ghi chú cấu trúc để đọc trực tiếp trong Aiven/pgAdmin.
COMMENT ON TABLE application IS 'Nguồn dữ liệu chính của quy trình ứng tuyển; chat chỉ tham chiếu qua applicationId.';
COMMENT ON TABLE application_event IS 'Nhật ký nghiệp vụ chỉ thêm mới, giữ người thực hiện và thời điểm.';
COMMENT ON TABLE job_shift_date IS 'Ngày ca theo lịch Việt Nam; startsAt/endsAt là thời điểm UTC dùng so sánh, kể cả ca qua đêm.';
COMMENT ON TABLE job_shift_slot IS 'Suất làm cụ thể. Số suất đã nhận được tính từ bảng này, không duy trì bộ đếm trùng lặp.';
COMMENT ON COLUMN job_shift_date.salary IS 'Số tiền VND cho mỗi ca; DECIMAL tránh sai số số thực.';
COMMENT ON COLUMN chat_message.metadata IS 'Chỉ dùng dữ liệu trình bày phụ; không chứa nguồn trạng thái ứng tuyển.';
