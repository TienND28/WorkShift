import { after, before, test, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { db, transaction } from "../src/infrastructure/database/index.js";
import {
  createApplication,
  applicationService,
} from "../src/modules/recruitment/applications/application.service.js";
import {
  ensureSlots,
  assignWorkerToSlot,
} from "../src/modules/recruitment/jobs/shift-slot.service.js";
import { shiftInstants } from "../src/shared/utils/data.js";
import { chatService } from "../src/modules/chat/chat.service.js";
import { ProfileType } from "../src/shared/enums/profileType.enum.js";
import { jobPostingService } from "../src/modules/recruitment/jobs/job-posting.service.js";
import app from "../src/app.js";
import { createServer } from "node:http";
import { authService } from "../src/modules/auth/auth.service.js";
import { googleAuthService } from "../src/modules/auth/google.service.js";
import { profileService } from "../src/modules/profiles/profile.service.js";
import { employerService } from "../src/modules/profiles/employer/employer.service.js";
import { updateEmployerProfileSchema } from "../src/modules/profiles/employer/employer.schema.js";
import { hashPassword } from "../src/shared/utils/password.js";

const enabled =
  process.env.RUN_DATABASE_TESTS === "true" &&
  /^workshift_test_\d+$/.test(process.env.DATABASE_SCHEMA ?? "");
const it = enabled ? test : test.skip;
let ownerId: string,
  workerId: string,
  worker2Id: string,
  orgId: string,
  postingId: string,
  jobId: string,
  secondPosting: string,
  secondJob: string;
let port: number;
const server = createServer(app);
before(async () => {
  if (!enabled) return;
  await transaction(async (tx) => {
    const owner = await tx.user.create({
      data: {
        username: "test_owner",
        fullName: "Chủ tổ chức kiểm thử",
        email: "owner@test.invalid",
      },
    });
    ownerId = owner.id;
    workerId = (
      await tx.user.create({
        data: {
          username: "test_worker",
          fullName: "Người lao động",
          email: "worker@test.invalid",
          phone: "0900000001",
          dateOfBirth: new Date("2000-01-01"),
          gender: "OTHER",
        },
      })
    ).id;
    worker2Id = (
      await tx.user.create({
        data: {
          username: "test_worker2",
          fullName: "Người lao động thứ hai",
          email: "worker2@test.invalid",
          phone: "0900000002",
          dateOfBirth: new Date("2000-01-01"),
          gender: "OTHER",
        },
      })
    ).id;
    const province = await tx.province.create({
      data: { code: "T", name: "Tỉnh kiểm thử" },
    });
    const district = await tx.district.create({
      data: { code: "TD", name: "Huyện kiểm thử", provinceId: province.id },
    });
    const ward = await tx.ward.create({
      data: { code: "TW", name: "Xã kiểm thử", districtId: district.id },
    });
    const industry = await tx.industry.create({
      data: { code: "test", name: "Ngành kiểm thử" },
    });
    const position = await tx.position.create({
      data: { code: "test", name: "Vị trí kiểm thử", industryId: industry.id },
    });
    const org = await tx.organization.create({
      data: {
        ownerId,
        slug: "test",
        name: "Tổ chức kiểm thử",
        organizationType: industry.id,
        address: "Địa chỉ kiểm thử",
        provinceId: province.id,
        districtId: district.id,
        wardId: ward.id,
        contactPhone: "0900000000",
        email: "org@test.invalid",
        members: {
          create: {
            userId: ownerId,
            inviteEmail: "owner@test.invalid",
            role: "OWNER",
            invitedBy: ownerId,
          },
        },
      },
    });
    orgId = org.id;
    const p = await tx.jobPosting.create({
      data: {
        organizationId: orgId,
        posterId: ownerId,
        title: "Tuyển người kiểm thử",
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    postingId = p.id;
    jobId = (
      await tx.job.create({
        data: {
          jobPostingId: postingId,
          positionId: position.id,
          title: "Vị trí",
        },
      })
    ).id;
    const p2 = await tx.jobPosting.create({
      data: {
        organizationId: orgId,
        posterId: ownerId,
        title: "Tin thứ hai",
        status: "PUBLISHED",
        publishedAt: new Date(),
      },
    });
    secondPosting = p2.id;
    secondJob = (
      await tx.job.create({
        data: {
          jobPostingId: p2.id,
          positionId: position.id,
          title: "Vị trí hai",
        },
      })
    ).id;
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  port = (server.address() as { port: number }).port;
});
after(async () => {
  if (enabled)
    await new Promise<void>((resolve) => server.close(() => resolve()));
  await db.$disconnect();
});

it("Đăng ký và đăng nhập trực tiếp theo cổng, từ chối cấp quyền quản trị", async () => {
  const base = `http://127.0.0.1:${port}/api/auth`;
  const password = randomUUID();
  const fullName = "Tài khoản kiểm thử";
  const post = (path: string, body: object, token?: string) =>
    fetch(base + path, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(body),
    });

  for (const profileType of ["WORKER", "EMPLOYER"]) {
    const email = `auth-${profileType.toLowerCase()}@example.test`;
    const credentials = { email, password, profileType };
    const registration = await post("/register", { ...credentials, fullName });
    assert.equal(registration.status, 201);
    const registered = (await registration.json()).data;
    assert.deepEqual(registered.user.profileTypes, [profileType]);
    assert.equal(registered.user.isSystemAdmin, false);
    assert.equal(registered.user.passwordHash, undefined);
    assert.equal(
      (await post("/register", { ...credentials, fullName })).status,
      409,
    );
    assert.equal(
      (await post("/login", { ...credentials, password: "Sai mật khẩu" }))
        .status,
      401,
    );
    assert.equal(
      (
        await post("/login", {
          ...credentials,
          profileType: profileType === "WORKER" ? "EMPLOYER" : "WORKER",
        })
      ).status,
      403,
    );
    assert.equal(
      (await post("/login", { ...credentials, profileType: "ADMIN" })).status,
      403,
    );

    const login = await post("/login", credentials);
    assert.equal(login.status, 200);
    const { accessToken, refreshToken } = (await login.json()).data;
    const me = await fetch(base + "/me", {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    assert.deepEqual((await me.json()).data.profileTypes, [profileType]);
    const renew = await post("/refresh", { refreshToken });
    assert.equal(renew.status, 200);
    const rotated = (await renew.json()).data;
    assert.equal((await post("/refresh", { refreshToken })).status, 401);
    assert.equal(
      (
        await post(
          "/logout",
          { refreshToken: rotated.refreshToken },
          rotated.accessToken,
        )
      ).status,
      200,
    );
    assert.equal(
      (await post("/refresh", { refreshToken: rotated.refreshToken })).status,
      401,
    );
  }

  assert.equal(
    (
      await post("/register", {
        email: "admin@example.test",
        password,
        fullName,
        profileType: "ADMIN",
      })
    ).status,
    422,
  );
  const email = "system-admin@example.test";
  await db.user.create({
    data: {
      email,
      username: "system-admin-test",
      fullName,
      passwordHash: await hashPassword(password),
      isSystemAdmin: true,
    },
  });
  assert.equal(
    (await post("/login", { email, password, profileType: "EMPLOYER" })).status,
    403,
  );
  const admin = await post("/login", { email, password, profileType: "ADMIN" });
  assert.equal(admin.status, 200);
  assert.equal((await admin.json()).data.user.isSystemAdmin, true);

  const docsPage = await fetch(base.replace(/\/auth$/, "/docs"));
  assert.equal(docsPage.status, 200);
  assert.equal((await docsPage.text()).includes("swagger-ui-bundle.js"), true);
  const openApi = await fetch(base.replace(/\/auth$/, "/docs.json"));
  assert.equal(openApi.status, 200);
  const spec = await openApi.json();
  assert.ok(spec.paths["/auth/login"].post);
  assert.ok(spec.paths["/auth/register"].post);
});
let day = 0;
async function shift(
  options: {
    job?: string;
    date?: Date;
    start?: string;
    end?: string;
    capacity?: number;
  } = {},
) {
  const date = options.date ?? new Date(Date.now() + (++day + 2) * 86400000);
  date.setUTCHours(0, 0, 0, 0);
  const startTime = options.start ?? "08:00",
    endTime = options.end ?? "12:00",
    n = options.capacity ?? 1;
  return transaction(async (tx) => {
    const s = await tx.jobShiftDate.create({
      data: {
        jobId: options.job ?? jobId,
        date,
        startTime,
        endTime,
        ...shiftInstants(date, startTime, endTime),
        totalSlots: n,
        initialRequestedSlots: n,
        salary: 250000,
      },
    });
    await ensureSlots(tx, s.id);
    return s;
  });
}
async function apply(ids: string[], worker = workerId, posting = postingId) {
  return transaction((tx) => createApplication(tx, worker, posting, ids));
}

it("Khóa ngoại từ chối tham chiếu không tồn tại", async () => {
  await assert.rejects(
    db.job.create({
      data: {
        jobPostingId: randomUUID(),
        positionId: randomUUID(),
        title: "Sai",
      },
    }),
  );
});
it("Địa chỉ không thể ghép quận và tỉnh không tương ứng", async () => {
  const org = await db.organization.findUniqueOrThrow({ where: { id: orgId } });
  const other = await db.province.create({
    data: { code: "OTHER", name: "Tỉnh khác" },
  });
  await assert.rejects(
    db.organization.update({
      where: { id: orgId },
      data: { provinceId: other.id },
    }),
  );
  assert.equal(
    (await db.organization.findUniqueOrThrow({ where: { id: orgId } }))
      .provinceId,
    org.provinceId,
  );
});
it("UUID và quyền truy cập API được kiểm tra", async () => {
  assert.equal(
    (await fetch(`http://127.0.0.1:${port}/api/applications/mine`)).status,
    401,
  );
  const feed = await fetch(`http://127.0.0.1:${port}/api/job-postings/feed`);
  assert.equal(feed.status, 200);
});
it("Lương âm và suất vượt sức chứa bị chặn tại database", async () => {
  const s = await shift();
  await assert.rejects(
    db.jobShiftDate.update({ where: { id: s.id }, data: { salary: -1 } }),
  );
  await assert.rejects(
    db.jobShiftSlot.create({ data: { shiftDateId: s.id, slotNumber: 2 } }),
  );
});
it("Không thể nhận suất cuối cùng hai lần khi có yêu cầu đồng thời", async () => {
  const s = await shift();
  const slot = await db.jobShiftSlot.findFirstOrThrow({
    where: { shiftDateId: s.id },
  });
  const results = await Promise.allSettled(
    [workerId, worker2Id].map((id) =>
      assignWorkerToSlot({
        slotId: slot.id,
        workerId: id,
        assignedBy: ownerId,
      }),
    ),
  );
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    await db.jobShiftSlot.count({
      where: { shiftDateId: s.id, status: "ASSIGNED" },
    }),
    1,
  );
});
it("Database chặn phân công trùng giờ kể cả ca qua đêm", async () => {
  const date = new Date(Date.now() + (++day + 4) * 86400000);
  date.setUTCHours(0, 0, 0, 0);
  const a = await shift({ date, start: "22:00", end: "02:00" });
  const next = new Date(+date + 86400000);
  const b = await shift({ date: next, start: "01:00", end: "05:00" });
  const sa = await db.jobShiftSlot.findFirstOrThrow({
    where: { shiftDateId: a.id },
  });
  const sb = await db.jobShiftSlot.findFirstOrThrow({
    where: { shiftDateId: b.id },
  });
  await assignWorkerToSlot({ slotId: sa.id, workerId, assignedBy: ownerId });
  await assert.rejects(
    assignWorkerToSlot({ slotId: sb.id, workerId, assignedBy: ownerId }),
  );
});
it("Ca ứng tuyển phải thuộc đúng tin tuyển dụng", async () => {
  const s = await shift({ job: secondJob });
  await assert.rejects(apply([s.id]));
});
it("Người ngoài tổ chức không thể duyệt đơn", async () => {
  const s = await shift();
  const a = await apply([s.id]);
  await assert.rejects(applicationService.act(worker2Id, a.id, "ACCEPT"));
  assert.equal(
    (await db.application.findUniqueOrThrow({ where: { id: a.id } })).status,
    "PENDING",
  );
});
it("Duyệt nhiều ca hoàn tác toàn bộ nếu một ca hết chỗ", async () => {
  const s1 = await shift(),
    s2 = await shift();
  const a = await apply([s1.id, s2.id]);
  const full = await db.jobShiftSlot.findFirstOrThrow({
    where: { shiftDateId: s2.id },
  });
  await assignWorkerToSlot({
    slotId: full.id,
    workerId: worker2Id,
    assignedBy: ownerId,
  });
  await assert.rejects(applicationService.act(ownerId, a.id, "ACCEPT"));
  assert.equal(
    (await db.application.findUniqueOrThrow({ where: { id: a.id } })).status,
    "PENDING",
  );
  assert.equal(
    await db.jobShiftSlot.count({ where: { applicationId: a.id } }),
    0,
  );
});
it("Duyệt, hủy đơn và audit được cập nhật nguyên tử", async () => {
  const s = await shift();
  const a = await apply([s.id]);
  await applicationService.act(ownerId, a.id, "SHORTLIST");
  await applicationService.act(ownerId, a.id, "ACCEPT");
  assert.equal(
    await db.jobShiftSlot.count({
      where: { applicationId: a.id, status: "ASSIGNED" },
    }),
    1,
  );
  await applicationService.act(workerId, a.id, "CANCEL");
  assert.equal(
    await db.jobShiftSlot.count({ where: { applicationId: a.id } }),
    0,
  );
  const events = await db.applicationEvent.findMany({
    where: { applicationId: a.id },
    orderBy: { applicationVersion: "asc" },
  });
  assert.deepEqual(
    events.map((e) => e.type),
    ["SUBMITTED", "SHORTLISTED", "ACCEPTED", "WITHDRAWN"],
  );
  await assert.rejects(
    db.applicationEvent.delete({ where: { id: events[0]!.id } }),
  );
  await assert.rejects(applicationService.act(ownerId, a.id, "ACCEPT"));
});
it("Tự hết hạn có tính idempotent, xử lý cả đơn đang cân nhắc", async () => {
  const s = await shift();
  const a = await apply([s.id]);
  await applicationService.act(ownerId, a.id, "SHORTLIST");
  await applicationService.expirePending(new Date(+s.startsAt + 1), {
    workerId,
  });
  await applicationService.expirePending(new Date(+s.startsAt + 1), {
    workerId,
  });
  assert.equal(
    (await db.application.findUniqueOrThrow({ where: { id: a.id } })).status,
    "EXPIRED",
  );
  assert.equal(
    await db.applicationEvent.count({
      where: { applicationId: a.id, type: "EXPIRED" },
    }),
    1,
  );
});
it("Bộ đếm, phân trang và chi tiết công khai dùng dữ liệu SQL", async () => {
  const result = await jobPostingService.searchPublicFeed({
    page: 1,
    limit: 1,
  });
  assert.equal(result.items.length, 1);
  assert.ok(result.pagination.total >= 2);
  const before = await db.jobPosting.findUniqueOrThrow({
    where: { id: postingId },
  });
  await jobPostingService.getPublicDetail(postingId);
  assert.equal(
    (await db.jobPosting.findUniqueOrThrow({ where: { id: postingId } }))
      .viewCount,
    before.viewCount + 1,
  );
});

it("Chat tham chiếu đơn thật; metadata không thể tự cấp trạng thái", async () => {
  const s = await shift();
  const worker = {
    userId: workerId,
    email: "worker@test.invalid",
    profileTypes: [ProfileType.WORKER],
    isSystemAdmin: false,
    role: "worker" as const,
  };
  const employer = {
    userId: ownerId,
    email: "owner@test.invalid",
    profileTypes: [ProfileType.EMPLOYER],
    isSystemAdmin: false,
    role: "employer" as const,
  };
  const input = {
    type: "APPLICATION",
    participantUserIds: [],
    contextType: "JOB_POSTING",
    contextId: postingId,
    shiftIds: [s.id],
  };
  const { conversation } = await chatService.createConversation(
    worker,
    input as never,
  );
  let messages = await chatService.getMessages(worker, conversation.id, 1, 30);
  const form = messages.items.find((m) => m.type === "APPLICATION_SHARE")!;
  assert.equal((form.metadata as { status: string }).status, "PENDING");
  await assert.rejects(
    chatService.createMessage(worker, conversation.id, {
      content: "Giả mạo",
      type: "SYSTEM" as never,
    }),
  );
  const updated = await chatService.handleMessageAction(
    employer,
    form.id,
    "ACCEPT",
  );
  assert.equal((updated.metadata as { status: string }).status, "ACCEPTED");
  assert.equal(
    await db.chatMessage.count({
      where: {
        applicationId: (updated.metadata as { applicationId: string })
          .applicationId,
      },
    }),
    1,
  );
});

it("Mức lương đã thỏa thuận được giữ khi sửa lương của ca", async () => {
  const s = await shift();
  const slot = await db.jobShiftSlot.findFirstOrThrow({
    where: { shiftDateId: s.id },
  });
  await assignWorkerToSlot({
    slotId: slot.id,
    workerId: worker2Id,
    assignedBy: ownerId,
  });
  await db.jobShiftDate.update({
    where: { id: s.id },
    data: { salary: 300000 },
  });
  const assigned = await db.jobShiftSlot.findUniqueOrThrow({
    where: { id: slot.id },
  });
  assert.equal(Number(assigned.agreedSalary), 250000);
  await assert.rejects(
    db.jobShiftSlot.update({
      where: { id: slot.id },
      data: { agreedSalary: 1 },
    }),
  );
});

it("Đăng nhập Google ghi nhận vai trò và tạo đúng hồ sơ nguyên tử", async () => {
  const verified = {
    sub: randomUUID(),
    email: "oauth-worker@test.invalid",
    emailVerified: true,
    username: "oauth_worker",
    fullName: "Người lao động OAuth",
  };
  const spy = mock.method(
    googleAuthService,
    "verifyIdToken",
    async () => verified,
  );
  try {
    const result = await authService.loginWithGoogle({
      idToken: "verified-in-test-only",
      profileType: ProfileType.WORKER,
    });
    assert.deepEqual(result.user.profileTypes, ["WORKER"]);
    assert.equal(result.user.onboarding.stage, "complete");
    assert.equal(result.user.onboarding.needsOnboarding, false);
    assert.equal(
      await db.workerProfile.count({
        where: { profile: { userId: result.user.id } },
      }),
      1,
    );
    await assert.rejects(
      authService.loginWithGoogle({
        idToken: "verified-in-test-only",
        profileType: ProfileType.EMPLOYER,
      }),
      /đúng vai trò/,
    );
    assert.equal(
      await db.employerProfile.count({
        where: { profile: { userId: result.user.id } },
      }),
      0,
    );
    assert.equal(
      await db.userSession.count({ where: { userId: result.user.id } }),
      1,
    );
  } finally {
    spy.mock.restore();
  }
});

it("Tài khoản nhà tuyển dụng được đưa vào bước thiết lập doanh nghiệp", async () => {
  const spy = mock.method(googleAuthService, "verifyIdToken", async () => ({
    sub: randomUUID(),
    email: "oauth-employer@test.invalid",
    emailVerified: true,
    username: "oauth_employer",
    fullName: "Nhà tuyển dụng OAuth",
  }));
  try {
    const result = await authService.loginWithGoogle({
      idToken: "verified-in-test-only",
      profileType: ProfileType.EMPLOYER,
    });
    assert.equal(result.user.onboarding.stage, "employer_setup");
    assert.deepEqual(result.user.profileTypes, ["EMPLOYER"]);
    assert.equal(
      await db.employerProfile.count({
        where: { profile: { userId: result.user.id } },
      }),
      1,
    );
  } finally {
    spy.mock.restore();
  }
});

it("Hai yêu cầu chọn vai trò đồng thời không cấp hai vai trò cho một tài khoản", async () => {
  const user = await db.user.create({
    data: {
      username: "role_race",
      fullName: "Kiểm thử vai trò",
      email: "role-race@test.invalid",
    },
  });
  const results = await Promise.allSettled([
    profileService.createProfile(user.id, ProfileType.WORKER),
    profileService.createProfile(user.id, ProfileType.EMPLOYER),
  ]);
  assert.equal(
    results.filter((result) => result.status === "fulfilled").length,
    1,
  );
  assert.equal(await db.userProfile.count({ where: { userId: user.id } }), 1);
});

it("Ứng tuyển yêu cầu thông tin cơ bản, không yêu cầu sở thích hoặc lịch rảnh", async () => {
  const worker = await db.user.create({
    data: {
      username: "incomplete_worker",
      fullName: "Người mới",
      email: "incomplete@test.invalid",
    },
  });
  const before = await db.application.count({ where: { workerId: worker.id } });
  await assert.rejects(
    transaction((tx) => createApplication(tx, worker.id, postingId, [])),
    /bổ sung họ tên/,
  );
  assert.equal(
    await db.application.count({ where: { workerId: worker.id } }),
    before,
  );
});

it("Nhà tuyển dụng hoàn tất thiết lập không cần chức vụ nội bộ hoặc Google Maps", async () => {
  const account = await db.user.create({
    data: {
      username: "simple_employer",
      fullName: "Nhà tuyển dụng mới",
      email: "simple-employer@test.invalid",
    },
  });
  await profileService.createProfile(account.id, ProfileType.EMPLOYER);
  const reference = await db.organization.findUniqueOrThrow({
    where: { id: orgId },
  });
  const data = updateEmployerProfileSchema.parse({
    body: {
      businessName: "Doanh nghiệp kiểm thử",
      organizationType: reference.organizationType,
      recruiterName: account.fullName,
      address: reference.address,
      provinceId: reference.provinceId,
      districtId: reference.districtId,
      wardId: reference.wardId,
      contactPhone: "0900000000",
      contactEmail: account.email,
    },
  }).body;
  const result = await employerService.updateProfile(account.id, data);
  assert.equal(result.isComplete, true);
  assert.equal(result.recruiterTitle, null);
  assert.equal(result.coordinates, null);
  assert.equal(
    (await authService.getProfile(account.id)).onboarding.needsOnboarding,
    false,
  );
  const organization = await db.organization.findUniqueOrThrow({
    where: { id: result.defaultOrganizationId! },
  });
  assert.equal(organization.ownerId, account.id);
  assert.equal(organization.latitude, null);
  await employerService.updateProfile(account.id, data);
  assert.equal(
    await db.organization.count({ where: { ownerId: account.id } }),
    1,
  );
});
