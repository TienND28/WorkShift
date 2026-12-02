ALTER TABLE application_event ADD COLUMN "applicationVersion" integer NOT NULL DEFAULT 0,
  ADD COLUMN details jsonb,
  ADD CONSTRAINT event_version_nonnegative CHECK ("applicationVersion">=0);
CREATE UNIQUE INDEX application_event_applicationId_applicationVersion_key ON application_event("applicationId","applicationVersion");

CREATE FUNCTION verify_application_consistency() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE a application;
BEGIN
  SELECT * INTO a FROM application WHERE id=NEW.id;
  IF NOT EXISTS (SELECT 1 FROM application_event e WHERE e."applicationId"=a.id AND e."applicationVersion"=a.version AND e."toStatus"=a.status) THEN
    RAISE EXCEPTION 'Mọi phiên bản đơn phải có lịch sử nghiệp vụ tương ứng' USING ERRCODE='23514';
  END IF;
  IF a.status='ACCEPTED' AND EXISTS (SELECT 1 FROM application_shift aps WHERE aps."applicationId"=a.id AND NOT EXISTS(SELECT 1 FROM job_shift_slot sl WHERE sl."applicationId"=a.id AND sl."shiftDateId"=aps."shiftDateId" AND sl."workerId"=a."workerId" AND sl.status IN ('ASSIGNED','COMPLETED'))) THEN
    RAISE EXCEPTION 'Đơn được chấp nhận phải được phân công đủ tất cả ca đã chọn' USING ERRCODE='23514';
  END IF;
  IF a.status IN ('WITHDRAWN','EXPIRED','REJECTED') AND EXISTS (SELECT 1 FROM job_shift_slot WHERE "applicationId"=a.id AND status IN ('ASSIGNED','RESERVED')) THEN
    RAISE EXCEPTION 'Đơn kết thúc không được giữ suất làm đang hoạt động' USING ERRCODE='23514';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER application_consistent AFTER INSERT OR UPDATE ON application DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION verify_application_consistency();

CREATE FUNCTION protect_application_selection() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF EXISTS(SELECT 1 FROM application WHERE id=OLD."applicationId" AND status<>'PENDING') THEN RAISE EXCEPTION 'Không được thay đổi ca của đơn đã được xử lý' USING ERRCODE='23514'; END IF;
  RETURN OLD;
END $$;
CREATE TRIGGER application_selection_delete BEFORE DELETE ON application_shift FOR EACH ROW EXECUTE FUNCTION protect_application_selection();

CREATE FUNCTION protect_department_tenant() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW."organizationId"<>OLD."organizationId" OR (NEW."catalogPositionId"<>OLD."catalogPositionId" AND EXISTS(SELECT 1 FROM job WHERE "organizationPositionId"=OLD.id)) THEN RAISE EXCEPTION 'Không thể thay đổi tổ chức hoặc danh mục của bộ phận đã được sử dụng' USING ERRCODE='23514'; END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER department_tenant_immutable BEFORE UPDATE ON organization_position FOR EACH ROW EXECUTE FUNCTION protect_department_tenant();

CREATE FUNCTION touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW."updatedAt"=clock_timestamp(); RETURN NEW; END $$;
DO $$ DECLARE t record; BEGIN
  FOR t IN SELECT table_name FROM information_schema.columns WHERE table_schema=current_schema() AND column_name='updatedAt' AND table_name<>'application_event' LOOP
    EXECUTE format('CREATE TRIGGER touch_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION touch_updated_at()',t.table_name);
  END LOOP;
END $$;
