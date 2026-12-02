-- Schema quan hệ WorkShift. UUID giữ độc lập với nhà cung cấp database.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER', 'ANY');

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED', 'BANNED', 'DELETED');

CREATE TYPE "ProfileType" AS ENUM ('WORKER', 'EMPLOYER');

CREATE TYPE "MemberRole" AS ENUM ('OWNER', 'ADMIN', 'RECRUITER', 'STAFF');

CREATE TYPE "MemberStatus" AS ENUM ('PENDING', 'ACTIVE', 'REMOVED');

CREATE TYPE "VerificationStatus" AS ENUM ('NONE', 'PENDING', 'VERIFIED', 'REJECTED');

CREATE TYPE "PostingStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'CLOSED');

CREATE TYPE "SlotStatus" AS ENUM ('AVAILABLE', 'RESERVED', 'ASSIGNED', 'COMPLETED', 'CANCELLED');

CREATE TYPE "ApplicationStatus" AS ENUM ('PENDING', 'SHORTLISTED', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');

CREATE TYPE "ConversationType" AS ENUM ('DIRECT', 'GROUP', 'SUPPORT', 'APPLICATION');

CREATE TYPE "MessageType" AS ENUM ('TEXT', 'JOB_SHARE', 'APPLICATION_SHARE', 'SYSTEM');

CREATE TABLE "user" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "username" VARCHAR(30) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "fullName" VARCHAR(120) NOT NULL,
  "phone" VARCHAR(30),
  "passwordHash" TEXT,
  "avatarUrl" TEXT,
  "dateOfBirth" DATE,
  "gender" "Gender",
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "isSystemAdmin" BOOLEAN NOT NULL DEFAULT false,
  "lastLoginAt" TIMESTAMPTZ(3),
  CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_auth_provider" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" UUID NOT NULL,
  "provider" VARCHAR(30) NOT NULL,
  "providerUserId" VARCHAR(255) NOT NULL,
  "providerEmail" VARCHAR(254),
  CONSTRAINT "user_auth_provider_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_session" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" UUID NOT NULL,
  "refreshTokenHash" CHAR(64) NOT NULL,
  "ipAddress" VARCHAR(100),
  "userAgent" TEXT,
  "expiredAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "user_session_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "user_profile" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" UUID NOT NULL,
  "type" "ProfileType" NOT NULL,
  CONSTRAINT "user_profile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "worker_profile" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "profileId" UUID NOT NULL,
  "bio" TEXT,
  "expectedSalary" DECIMAL(14,2),
  "experienceYears" INTEGER NOT NULL DEFAULT 0,
  "ratingAvg" DECIMAL(3,2) NOT NULL DEFAULT 0,
  "completedShifts" INTEGER NOT NULL DEFAULT 0,
  "noShowCount" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "worker_profile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "employer_profile" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "profileId" UUID NOT NULL,
  "businessName" VARCHAR(200),
  "organizationType" UUID,
  "taxCode" VARCHAR(20),
  "recruiterName" VARCHAR(120),
  "recruiterTitle" VARCHAR(30),
  "recruiterTitleOther" VARCHAR(80),
  "address" VARCHAR(500),
  "provinceId" UUID,
  "districtId" UUID,
  "wardId" UUID,
  "latitude" DECIMAL(10,7),
  "longitude" DECIMAL(10,7),
  "contactPhone" VARCHAR(30),
  "contactEmail" VARCHAR(254),
  "contactEmailVerified" BOOLEAN NOT NULL DEFAULT false,
  "contactEmailVerifiedAt" TIMESTAMPTZ(3),
  "logo" TEXT,
  "defaultOrganizationId" UUID,
  "setupCompletedAt" TIMESTAMPTZ(3),
  CONSTRAINT "employer_profile_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "email_verification" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "userId" UUID NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "otpHash" CHAR(64) NOT NULL,
  "purpose" VARCHAR(50) NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMPTZ(3) NOT NULL,
  CONSTRAINT "email_verification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "province" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "code" VARCHAR(20) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  CONSTRAINT "province_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "district" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "provinceId" UUID NOT NULL,
  "code" VARCHAR(20) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  CONSTRAINT "district_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ward" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "districtId" UUID NOT NULL,
  "code" VARCHAR(20) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  CONSTRAINT "ward_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "industry" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "code" VARCHAR(50) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "industry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "position" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "industryId" UUID NOT NULL,
  "code" VARCHAR(60) NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "position_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "worker_industry" (
  "workerProfileId" UUID NOT NULL,
  "industryId" UUID NOT NULL,
  CONSTRAINT "worker_industry_pkey" PRIMARY KEY ("workerProfileId", "industryId")
);

CREATE TABLE "worker_position" (
  "workerProfileId" UUID NOT NULL,
  "positionId" UUID NOT NULL,
  CONSTRAINT "worker_position_pkey" PRIMARY KEY ("workerProfileId", "positionId")
);

CREATE TABLE "worker_district" (
  "workerProfileId" UUID NOT NULL,
  "districtId" UUID NOT NULL,
  CONSTRAINT "worker_district_pkey" PRIMARY KEY ("workerProfileId", "districtId")
);

CREATE TABLE "worker_availability" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "workerProfileId" UUID NOT NULL,
  "weekday" INTEGER NOT NULL,
  "startTime" VARCHAR(5) NOT NULL,
  "endTime" VARCHAR(5) NOT NULL,
  CONSTRAINT "worker_availability_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "organization" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ownerId" UUID NOT NULL,
  "name" VARCHAR(200) NOT NULL,
  "slug" VARCHAR(240) NOT NULL,
  "description" TEXT,
  "logo" TEXT,
  "coverImage" TEXT,
  "organizationType" UUID NOT NULL,
  "address" VARCHAR(500) NOT NULL,
  "provinceId" UUID NOT NULL,
  "districtId" UUID NOT NULL,
  "wardId" UUID NOT NULL,
  "latitude" DECIMAL(10,7),
  "longitude" DECIMAL(10,7),
  "contactPhone" VARCHAR(30) NOT NULL,
  "email" VARCHAR(254) NOT NULL,
  "website" TEXT,
  "taxCode" VARCHAR(20),
  "verificationStatus" "VerificationStatus" NOT NULL DEFAULT 'NONE',
  "verificationLevel" INTEGER NOT NULL DEFAULT 0,
  "reviewNote" TEXT,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "isDeleted" BOOLEAN NOT NULL DEFAULT false,
  CONSTRAINT "organization_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "organization_social_link" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "platform" VARCHAR(30) NOT NULL,
  "url" TEXT NOT NULL,
  CONSTRAINT "organization_social_link_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "organization_document" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "type" VARCHAR(30) NOT NULL,
  "url" TEXT NOT NULL,
  "uploadedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "organization_document_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "organization_member" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "userId" UUID,
  "inviteEmail" VARCHAR(254) NOT NULL,
  "role" "MemberRole" NOT NULL,
  "status" "MemberStatus" NOT NULL DEFAULT 'ACTIVE',
  "invitedBy" UUID NOT NULL,
  "invitedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "joinedAt" TIMESTAMPTZ(3),
  CONSTRAINT "organization_member_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "organization_position" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "catalogPositionId" UUID NOT NULL,
  "name" VARCHAR(150) NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "organization_position_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "job_posting" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "posterId" UUID NOT NULL,
  "title" VARCHAR(200) NOT NULL,
  "description" TEXT,
  "address" VARCHAR(500),
  "provinceId" UUID,
  "districtId" UUID,
  "wardId" UUID,
  "requirements" TEXT,
  "benefits" TEXT,
  "deadline" TIMESTAMPTZ(3),
  "publishedAt" TIMESTAMPTZ(3),
  "closedAt" TIMESTAMPTZ(3),
  "deletedAt" TIMESTAMPTZ(3),
  "status" "PostingStatus" NOT NULL DEFAULT 'DRAFT',
  "viewCount" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "job_posting_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "job" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "jobPostingId" UUID NOT NULL,
  "positionId" UUID NOT NULL,
  "organizationPositionId" UUID,
  "title" VARCHAR(120) NOT NULL,
  "description" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "job_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "job_shift_template" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "jobId" UUID NOT NULL,
  "name" VARCHAR(100),
  "startTime" VARCHAR(5) NOT NULL,
  "endTime" VARCHAR(5) NOT NULL,
  "salary" DECIMAL(14,2) NOT NULL,
  "slotsPerShift" INTEGER NOT NULL DEFAULT 1,
  "genderRequirement" "Gender" NOT NULL DEFAULT 'ANY',
  "effectiveFrom" DATE NOT NULL,
  "effectiveTo" DATE NOT NULL,
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "job_shift_template_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "template_weekday" (
  "templateId" UUID NOT NULL,
  "weekday" INTEGER NOT NULL,
  CONSTRAINT "template_weekday_pkey" PRIMARY KEY ("templateId", "weekday")
);

CREATE TABLE "job_shift_date" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "jobId" UUID NOT NULL,
  "jobShiftTemplateId" UUID,
  "date" DATE NOT NULL,
  "startTime" VARCHAR(5) NOT NULL,
  "endTime" VARCHAR(5) NOT NULL,
  "startsAt" TIMESTAMPTZ(3) NOT NULL,
  "endsAt" TIMESTAMPTZ(3) NOT NULL,
  "totalSlots" INTEGER NOT NULL,
  "initialRequestedSlots" INTEGER NOT NULL,
  "salary" DECIMAL(14,2) NOT NULL,
  "genderRequirement" "Gender" NOT NULL DEFAULT 'ANY',
  "isOpen" BOOLEAN NOT NULL DEFAULT true,
  CONSTRAINT "job_shift_date_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "job_shift_slot" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "shiftDateId" UUID NOT NULL,
  "slotNumber" INTEGER NOT NULL,
  "status" "SlotStatus" NOT NULL DEFAULT 'AVAILABLE',
  "workerId" UUID,
  "assignedBy" UUID,
  "applicationId" UUID,
  "assignedAt" TIMESTAMPTZ(3),
  "version" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "job_shift_slot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "application" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "jobPostingId" UUID NOT NULL,
  "workerId" UUID NOT NULL,
  "status" "ApplicationStatus" NOT NULL DEFAULT 'PENDING',
  "appliedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "decidedAt" TIMESTAMPTZ(3),
  "expiredAt" TIMESTAMPTZ(3),
  "withdrawnAt" TIMESTAMPTZ(3),
  "decisionReason" VARCHAR(500),
  "version" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "application_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "application_shift" (
  "applicationId" UUID NOT NULL,
  "shiftDateId" UUID NOT NULL,
  CONSTRAINT "application_shift_pkey" PRIMARY KEY ("applicationId", "shiftDateId")
);

CREATE TABLE "application_event" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "applicationId" UUID NOT NULL,
  "type" VARCHAR(40) NOT NULL,
  "fromStatus" "ApplicationStatus",
  "toStatus" "ApplicationStatus" NOT NULL,
  "actorId" UUID,
  "reason" VARCHAR(500),
  "occurredAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "application_event_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "conversation" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "title" VARCHAR(160),
  "type" "ConversationType" NOT NULL DEFAULT 'DIRECT',
  "jobPostingId" UUID,
  "organizationId" UUID,
  "createdBy" UUID NOT NULL,
  "dedupeKey" VARCHAR(64),
  "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
  "lastMessage" VARCHAR(2000),
  "lastMessageAt" TIMESTAMPTZ(3),
  "lastMessageSenderId" UUID,
  CONSTRAINT "conversation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "conversation_participant" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "conversationId" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "role" VARCHAR(20) NOT NULL DEFAULT 'MEMBER',
  "unreadCount" INTEGER NOT NULL DEFAULT 0,
  "lastReadAt" TIMESTAMPTZ(3),
  "joinedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "leftAt" TIMESTAMPTZ(3),
  CONSTRAINT "conversation_participant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "chat_message" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "conversationId" UUID NOT NULL,
  "senderId" UUID,
  "applicationId" UUID,
  "content" VARCHAR(2000) NOT NULL,
  "type" "MessageType" NOT NULL DEFAULT 'TEXT',
  "metadata" JSONB,
  CONSTRAINT "chat_message_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "worker_relationship" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "organizationId" UUID NOT NULL,
  "workerId" UUID NOT NULL,
  "status" VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  "totalShiftsWorked" INTEGER NOT NULL DEFAULT 0,
  "internalRating" DECIMAL(3,2),
  "note" TEXT,
  "createdBy" UUID NOT NULL,
  CONSTRAINT "worker_relationship_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "user_username_key" ON "user" ("username");

CREATE UNIQUE INDEX "user_email_key" ON "user" ("email");

CREATE UNIQUE INDEX "user_phone_key" ON "user" ("phone");

CREATE INDEX IF NOT EXISTS "user_auth_provider_userId_idx" ON "user_auth_provider" ("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "user_auth_provider_provider_providerUserId_key" ON "user_auth_provider" ("provider", "providerUserId");

CREATE INDEX IF NOT EXISTS "user_auth_provider_userId_idx" ON "user_auth_provider" ("userId");

CREATE UNIQUE INDEX "user_session_refreshTokenHash_key" ON "user_session" ("refreshTokenHash");

CREATE INDEX IF NOT EXISTS "user_session_userId_idx" ON "user_session" ("userId");

CREATE INDEX IF NOT EXISTS "user_session_userId_idx" ON "user_session" ("userId");

CREATE INDEX IF NOT EXISTS "user_session_expiredAt_idx" ON "user_session" ("expiredAt");

CREATE INDEX IF NOT EXISTS "user_profile_userId_idx" ON "user_profile" ("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "user_profile_userId_type_key" ON "user_profile" ("userId", "type");

CREATE UNIQUE INDEX IF NOT EXISTS "user_profile_id_type_key" ON "user_profile" ("id", "type");

CREATE UNIQUE INDEX "worker_profile_profileId_key" ON "worker_profile" ("profileId");

CREATE UNIQUE INDEX "employer_profile_profileId_key" ON "employer_profile" ("profileId");

CREATE INDEX IF NOT EXISTS "employer_profile_organizationType_idx" ON "employer_profile" ("organizationType");

CREATE INDEX IF NOT EXISTS "employer_profile_provinceId_idx" ON "employer_profile" ("provinceId");

CREATE INDEX IF NOT EXISTS "employer_profile_districtId_idx" ON "employer_profile" ("districtId");

CREATE INDEX IF NOT EXISTS "employer_profile_wardId_idx" ON "employer_profile" ("wardId");

CREATE INDEX IF NOT EXISTS "employer_profile_defaultOrganizationId_idx" ON "employer_profile" ("defaultOrganizationId");

CREATE INDEX IF NOT EXISTS "email_verification_userId_idx" ON "email_verification" ("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "email_verification_userId_purpose_email_key" ON "email_verification" ("userId", "purpose", "email");

CREATE INDEX IF NOT EXISTS "email_verification_expiresAt_idx" ON "email_verification" ("expiresAt");

CREATE UNIQUE INDEX "province_code_key" ON "province" ("code");

CREATE UNIQUE INDEX "district_code_key" ON "district" ("code");

CREATE INDEX IF NOT EXISTS "district_provinceId_idx" ON "district" ("provinceId");

CREATE INDEX IF NOT EXISTS "district_provinceId_idx" ON "district" ("provinceId");

CREATE UNIQUE INDEX IF NOT EXISTS "district_id_provinceId_key" ON "district" ("id", "provinceId");

CREATE UNIQUE INDEX "ward_code_key" ON "ward" ("code");

CREATE INDEX IF NOT EXISTS "ward_districtId_idx" ON "ward" ("districtId");

CREATE INDEX IF NOT EXISTS "ward_districtId_idx" ON "ward" ("districtId");

CREATE UNIQUE INDEX IF NOT EXISTS "ward_id_districtId_key" ON "ward" ("id", "districtId");

CREATE UNIQUE INDEX "industry_code_key" ON "industry" ("code");

CREATE UNIQUE INDEX "position_code_key" ON "position" ("code");

CREATE INDEX IF NOT EXISTS "position_industryId_idx" ON "position" ("industryId");

CREATE INDEX IF NOT EXISTS "position_industryId_isActive_idx" ON "position" ("industryId", "isActive");

CREATE INDEX IF NOT EXISTS "worker_industry_workerProfileId_idx" ON "worker_industry" ("workerProfileId");

CREATE INDEX IF NOT EXISTS "worker_industry_industryId_idx" ON "worker_industry" ("industryId");

CREATE INDEX IF NOT EXISTS "worker_industry_industryId_idx" ON "worker_industry" ("industryId");

CREATE INDEX IF NOT EXISTS "worker_position_workerProfileId_idx" ON "worker_position" ("workerProfileId");

CREATE INDEX IF NOT EXISTS "worker_position_positionId_idx" ON "worker_position" ("positionId");

CREATE INDEX IF NOT EXISTS "worker_position_positionId_idx" ON "worker_position" ("positionId");

CREATE INDEX IF NOT EXISTS "worker_district_workerProfileId_idx" ON "worker_district" ("workerProfileId");

CREATE INDEX IF NOT EXISTS "worker_district_districtId_idx" ON "worker_district" ("districtId");

CREATE INDEX IF NOT EXISTS "worker_district_districtId_idx" ON "worker_district" ("districtId");

CREATE INDEX IF NOT EXISTS "worker_availability_workerProfileId_idx" ON "worker_availability" ("workerProfileId");

CREATE UNIQUE INDEX IF NOT EXISTS "worker_availability_workerProfileId_weekday_startTime_endTi_key" ON "worker_availability" ("workerProfileId", "weekday", "startTime", "endTime");

CREATE UNIQUE INDEX "organization_slug_key" ON "organization" ("slug");

CREATE INDEX IF NOT EXISTS "organization_ownerId_idx" ON "organization" ("ownerId");

CREATE INDEX IF NOT EXISTS "organization_provinceId_idx" ON "organization" ("provinceId");

CREATE INDEX IF NOT EXISTS "organization_districtId_idx" ON "organization" ("districtId");

CREATE INDEX IF NOT EXISTS "organization_wardId_idx" ON "organization" ("wardId");

CREATE INDEX IF NOT EXISTS "organization_organizationType_idx" ON "organization" ("organizationType");

CREATE INDEX IF NOT EXISTS "organization_ownerId_idx" ON "organization" ("ownerId");

CREATE INDEX IF NOT EXISTS "organization_organizationType_isActive_idx" ON "organization" ("organizationType", "isActive");

CREATE INDEX IF NOT EXISTS "organization_social_link_organizationId_idx" ON "organization_social_link" ("organizationId");

CREATE UNIQUE INDEX IF NOT EXISTS "organization_social_link_organizationId_platform_key" ON "organization_social_link" ("organizationId", "platform");

CREATE INDEX IF NOT EXISTS "organization_document_organizationId_idx" ON "organization_document" ("organizationId");

CREATE INDEX IF NOT EXISTS "organization_document_organizationId_idx" ON "organization_document" ("organizationId");

CREATE INDEX IF NOT EXISTS "organization_member_organizationId_idx" ON "organization_member" ("organizationId");

CREATE INDEX IF NOT EXISTS "organization_member_userId_idx" ON "organization_member" ("userId");

CREATE INDEX IF NOT EXISTS "organization_member_invitedBy_idx" ON "organization_member" ("invitedBy");

CREATE UNIQUE INDEX IF NOT EXISTS "organization_member_organizationId_userId_key" ON "organization_member" ("organizationId", "userId");

CREATE UNIQUE INDEX IF NOT EXISTS "organization_member_organizationId_inviteEmail_key" ON "organization_member" ("organizationId", "inviteEmail");

CREATE INDEX IF NOT EXISTS "organization_member_userId_status_idx" ON "organization_member" ("userId", "status");

CREATE INDEX IF NOT EXISTS "organization_position_organizationId_idx" ON "organization_position" ("organizationId");

CREATE INDEX IF NOT EXISTS "organization_position_catalogPositionId_idx" ON "organization_position" ("catalogPositionId");

CREATE UNIQUE INDEX IF NOT EXISTS "organization_position_organizationId_name_key" ON "organization_position" ("organizationId", "name");

CREATE UNIQUE INDEX IF NOT EXISTS "organization_position_id_organizationId_key" ON "organization_position" ("id", "organizationId");

CREATE INDEX IF NOT EXISTS "organization_position_catalogPositionId_idx" ON "organization_position" ("catalogPositionId");

CREATE INDEX IF NOT EXISTS "job_posting_organizationId_idx" ON "job_posting" ("organizationId");

CREATE INDEX IF NOT EXISTS "job_posting_posterId_idx" ON "job_posting" ("posterId");

CREATE INDEX IF NOT EXISTS "job_posting_provinceId_idx" ON "job_posting" ("provinceId");

CREATE INDEX IF NOT EXISTS "job_posting_districtId_idx" ON "job_posting" ("districtId");

CREATE INDEX IF NOT EXISTS "job_posting_wardId_idx" ON "job_posting" ("wardId");

CREATE UNIQUE INDEX IF NOT EXISTS "job_posting_id_organizationId_key" ON "job_posting" ("id", "organizationId");

CREATE INDEX IF NOT EXISTS "job_posting_organizationId_status_updatedAt_idx" ON "job_posting" ("organizationId", "status", "updatedAt" DESC);

CREATE INDEX IF NOT EXISTS "job_posting_status_publishedAt_idx" ON "job_posting" ("status", "publishedAt" DESC);

CREATE INDEX IF NOT EXISTS "job_posting_provinceId_districtId_idx" ON "job_posting" ("provinceId", "districtId");

CREATE INDEX IF NOT EXISTS "job_jobPostingId_idx" ON "job" ("jobPostingId");

CREATE INDEX IF NOT EXISTS "job_positionId_idx" ON "job" ("positionId");

CREATE INDEX IF NOT EXISTS "job_organizationPositionId_idx" ON "job" ("organizationPositionId");

CREATE UNIQUE INDEX IF NOT EXISTS "job_id_jobPostingId_key" ON "job" ("id", "jobPostingId");

CREATE INDEX IF NOT EXISTS "job_jobPostingId_isActive_sortOrder_idx" ON "job" ("jobPostingId", "isActive", "sortOrder");

CREATE INDEX IF NOT EXISTS "job_positionId_idx" ON "job" ("positionId");

CREATE INDEX IF NOT EXISTS "job_organizationPositionId_idx" ON "job" ("organizationPositionId");

CREATE INDEX IF NOT EXISTS "job_shift_template_jobId_idx" ON "job_shift_template" ("jobId");

CREATE INDEX IF NOT EXISTS "job_shift_template_jobId_isActive_idx" ON "job_shift_template" ("jobId", "isActive");

CREATE UNIQUE INDEX IF NOT EXISTS "job_shift_template_id_jobId_key" ON "job_shift_template" ("id", "jobId");

CREATE INDEX IF NOT EXISTS "template_weekday_templateId_idx" ON "template_weekday" ("templateId");

CREATE INDEX IF NOT EXISTS "job_shift_date_jobId_idx" ON "job_shift_date" ("jobId");

CREATE INDEX IF NOT EXISTS "job_shift_date_jobShiftTemplateId_idx" ON "job_shift_date" ("jobShiftTemplateId");

CREATE UNIQUE INDEX IF NOT EXISTS "job_shift_date_id_jobId_key" ON "job_shift_date" ("id", "jobId");

CREATE UNIQUE INDEX IF NOT EXISTS "job_shift_date_jobShiftTemplateId_date_key" ON "job_shift_date" ("jobShiftTemplateId", "date");

CREATE INDEX IF NOT EXISTS "job_shift_date_jobId_date_idx" ON "job_shift_date" ("jobId", "date");

CREATE INDEX IF NOT EXISTS "job_shift_date_isOpen_startsAt_idx" ON "job_shift_date" ("isOpen", "startsAt");

CREATE INDEX IF NOT EXISTS "job_shift_slot_shiftDateId_idx" ON "job_shift_slot" ("shiftDateId");

CREATE INDEX IF NOT EXISTS "job_shift_slot_workerId_idx" ON "job_shift_slot" ("workerId");

CREATE INDEX IF NOT EXISTS "job_shift_slot_assignedBy_idx" ON "job_shift_slot" ("assignedBy");

CREATE INDEX IF NOT EXISTS "job_shift_slot_applicationId_idx" ON "job_shift_slot" ("applicationId");

CREATE UNIQUE INDEX IF NOT EXISTS "job_shift_slot_shiftDateId_slotNumber_key" ON "job_shift_slot" ("shiftDateId", "slotNumber");

CREATE INDEX IF NOT EXISTS "job_shift_slot_shiftDateId_status_idx" ON "job_shift_slot" ("shiftDateId", "status");

CREATE INDEX IF NOT EXISTS "job_shift_slot_workerId_status_idx" ON "job_shift_slot" ("workerId", "status");

CREATE INDEX IF NOT EXISTS "job_shift_slot_applicationId_idx" ON "job_shift_slot" ("applicationId");

CREATE INDEX IF NOT EXISTS "application_jobPostingId_idx" ON "application" ("jobPostingId");

CREATE INDEX IF NOT EXISTS "application_workerId_idx" ON "application" ("workerId");

CREATE INDEX IF NOT EXISTS "application_workerId_status_appliedAt_idx" ON "application" ("workerId", "status", "appliedAt" DESC);

CREATE INDEX IF NOT EXISTS "application_jobPostingId_status_idx" ON "application" ("jobPostingId", "status");

CREATE INDEX IF NOT EXISTS "application_shift_applicationId_idx" ON "application_shift" ("applicationId");

CREATE INDEX IF NOT EXISTS "application_shift_shiftDateId_idx" ON "application_shift" ("shiftDateId");

CREATE INDEX IF NOT EXISTS "application_shift_shiftDateId_idx" ON "application_shift" ("shiftDateId");

CREATE INDEX IF NOT EXISTS "application_event_applicationId_idx" ON "application_event" ("applicationId");

CREATE INDEX IF NOT EXISTS "application_event_actorId_idx" ON "application_event" ("actorId");

CREATE INDEX IF NOT EXISTS "application_event_applicationId_occurredAt_idx" ON "application_event" ("applicationId", "occurredAt");

CREATE UNIQUE INDEX "conversation_dedupeKey_key" ON "conversation" ("dedupeKey");

CREATE INDEX IF NOT EXISTS "conversation_jobPostingId_idx" ON "conversation" ("jobPostingId");

CREATE INDEX IF NOT EXISTS "conversation_organizationId_idx" ON "conversation" ("organizationId");

CREATE INDEX IF NOT EXISTS "conversation_createdBy_idx" ON "conversation" ("createdBy");

CREATE INDEX IF NOT EXISTS "conversation_lastMessageSenderId_idx" ON "conversation" ("lastMessageSenderId");

CREATE INDEX IF NOT EXISTS "conversation_lastMessageAt_idx" ON "conversation" ("lastMessageAt" DESC);

CREATE INDEX IF NOT EXISTS "conversation_jobPostingId_idx" ON "conversation" ("jobPostingId");

CREATE INDEX IF NOT EXISTS "conversation_participant_conversationId_idx" ON "conversation_participant" ("conversationId");

CREATE INDEX IF NOT EXISTS "conversation_participant_userId_idx" ON "conversation_participant" ("userId");

CREATE UNIQUE INDEX IF NOT EXISTS "conversation_participant_conversationId_userId_key" ON "conversation_participant" ("conversationId", "userId");

CREATE INDEX IF NOT EXISTS "conversation_participant_userId_leftAt_updatedAt_idx" ON "conversation_participant" ("userId", "leftAt", "updatedAt" DESC);

CREATE UNIQUE INDEX "chat_message_applicationId_key" ON "chat_message" ("applicationId");

CREATE INDEX IF NOT EXISTS "chat_message_conversationId_idx" ON "chat_message" ("conversationId");

CREATE INDEX IF NOT EXISTS "chat_message_senderId_idx" ON "chat_message" ("senderId");

CREATE INDEX IF NOT EXISTS "chat_message_conversationId_createdAt_id_idx" ON "chat_message" ("conversationId", "createdAt" DESC, "id");

CREATE INDEX IF NOT EXISTS "chat_message_senderId_idx" ON "chat_message" ("senderId");

CREATE INDEX IF NOT EXISTS "worker_relationship_organizationId_idx" ON "worker_relationship" ("organizationId");

CREATE INDEX IF NOT EXISTS "worker_relationship_workerId_idx" ON "worker_relationship" ("workerId");

CREATE INDEX IF NOT EXISTS "worker_relationship_createdBy_idx" ON "worker_relationship" ("createdBy");

CREATE UNIQUE INDEX IF NOT EXISTS "worker_relationship_organizationId_workerId_key" ON "worker_relationship" ("organizationId", "workerId");

ALTER TABLE "user_auth_provider" ADD CONSTRAINT "user_auth_provider_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_session" ADD CONSTRAINT "user_session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "worker_profile" ADD CONSTRAINT "worker_profile_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "user_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_organizationType_fkey" FOREIGN KEY ("organizationType") REFERENCES "industry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "province" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "district" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "ward" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "employer_profile" ADD CONSTRAINT "employer_profile_defaultOrganizationId_fkey" FOREIGN KEY ("defaultOrganizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "email_verification" ADD CONSTRAINT "email_verification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "district" ADD CONSTRAINT "district_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "province" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ward" ADD CONSTRAINT "ward_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "district" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "position" ADD CONSTRAINT "position_industryId_fkey" FOREIGN KEY ("industryId") REFERENCES "industry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_industry" ADD CONSTRAINT "worker_industry_workerProfileId_fkey" FOREIGN KEY ("workerProfileId") REFERENCES "worker_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "worker_industry" ADD CONSTRAINT "worker_industry_industryId_fkey" FOREIGN KEY ("industryId") REFERENCES "industry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_position" ADD CONSTRAINT "worker_position_workerProfileId_fkey" FOREIGN KEY ("workerProfileId") REFERENCES "worker_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "worker_position" ADD CONSTRAINT "worker_position_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "position" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_district" ADD CONSTRAINT "worker_district_workerProfileId_fkey" FOREIGN KEY ("workerProfileId") REFERENCES "worker_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "worker_district" ADD CONSTRAINT "worker_district_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "district" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_availability" ADD CONSTRAINT "worker_availability_workerProfileId_fkey" FOREIGN KEY ("workerProfileId") REFERENCES "worker_profile" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization" ADD CONSTRAINT "organization_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization" ADD CONSTRAINT "organization_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "province" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization" ADD CONSTRAINT "organization_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "district" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization" ADD CONSTRAINT "organization_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "ward" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization" ADD CONSTRAINT "organization_organizationType_fkey" FOREIGN KEY ("organizationType") REFERENCES "industry" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_social_link" ADD CONSTRAINT "organization_social_link_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization_document" ADD CONSTRAINT "organization_document_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_invitedBy_fkey" FOREIGN KEY ("invitedBy") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_position" ADD CONSTRAINT "organization_position_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "organization_position" ADD CONSTRAINT "organization_position_catalogPositionId_fkey" FOREIGN KEY ("catalogPositionId") REFERENCES "position" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_posting" ADD CONSTRAINT "job_posting_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_posting" ADD CONSTRAINT "job_posting_posterId_fkey" FOREIGN KEY ("posterId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_posting" ADD CONSTRAINT "job_posting_provinceId_fkey" FOREIGN KEY ("provinceId") REFERENCES "province" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_posting" ADD CONSTRAINT "job_posting_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "district" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_posting" ADD CONSTRAINT "job_posting_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "ward" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_jobPostingId_fkey" FOREIGN KEY ("jobPostingId") REFERENCES "job_posting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_positionId_fkey" FOREIGN KEY ("positionId") REFERENCES "position" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job" ADD CONSTRAINT "job_organizationPositionId_fkey" FOREIGN KEY ("organizationPositionId") REFERENCES "organization_position" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_template" ADD CONSTRAINT "job_shift_template_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "template_weekday" ADD CONSTRAINT "template_weekday_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "job_shift_template" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "job_shift_date" ADD CONSTRAINT "job_shift_date_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "job" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_date" ADD CONSTRAINT "job_shift_date_jobShiftTemplateId_fkey" FOREIGN KEY ("jobShiftTemplateId") REFERENCES "job_shift_template" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_slot" ADD CONSTRAINT "job_shift_slot_shiftDateId_fkey" FOREIGN KEY ("shiftDateId") REFERENCES "job_shift_date" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_slot" ADD CONSTRAINT "job_shift_slot_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_slot" ADD CONSTRAINT "job_shift_slot_assignedBy_fkey" FOREIGN KEY ("assignedBy") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "job_shift_slot" ADD CONSTRAINT "job_shift_slot_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application" ADD CONSTRAINT "application_jobPostingId_fkey" FOREIGN KEY ("jobPostingId") REFERENCES "job_posting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application" ADD CONSTRAINT "application_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application_shift" ADD CONSTRAINT "application_shift_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application_shift" ADD CONSTRAINT "application_shift_shiftDateId_fkey" FOREIGN KEY ("shiftDateId") REFERENCES "job_shift_date" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application_event" ADD CONSTRAINT "application_event_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "application_event" ADD CONSTRAINT "application_event_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conversation" ADD CONSTRAINT "conversation_jobPostingId_fkey" FOREIGN KEY ("jobPostingId") REFERENCES "job_posting" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conversation" ADD CONSTRAINT "conversation_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conversation" ADD CONSTRAINT "conversation_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conversation" ADD CONSTRAINT "conversation_lastMessageSenderId_fkey" FOREIGN KEY ("lastMessageSenderId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "conversation_participant" ADD CONSTRAINT "conversation_participant_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversation" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "conversation_participant" ADD CONSTRAINT "conversation_participant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_conversationId_fkey" FOREIGN KEY ("conversationId") REFERENCES "conversation" ("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "chat_message" ADD CONSTRAINT "chat_message_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "application" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_relationship" ADD CONSTRAINT "worker_relationship_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organization" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_relationship" ADD CONSTRAINT "worker_relationship_workerId_fkey" FOREIGN KEY ("workerId") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "worker_relationship" ADD CONSTRAINT "worker_relationship_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE;
