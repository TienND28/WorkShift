import axios from "axios";
import type { Prisma, PostingStatus } from "@prisma/client";
import { db, transaction } from "../../../infrastructure/database/index.js";
import { ENV } from "../../../config/env.js";
import { BadRequestError } from "../../../shared/utils/errors.js";
import { defined, shiftInstants } from "../../../shared/utils/data.js";
import { eachUtcDayInRange, startOfUtcDay } from "./utils/shift-dates.util.js";
import {
  adjustShiftDateSlots,
  assignWorkerToSlot,
  ensureSlots,
  generateSlotsForShiftDate,
  lockShift,
} from "./shift-slot.service.js";
import type {
  AddJobsInput,
  AssignSlotInput,
  CreateJobPostingInput,
  CreateShiftTemplateInput,
  GenerateShiftDatesInput,
  UpdateJobPostingInput,
  UpdateShiftDateInput,
} from "./job-posting.schema.js";
const shiftInclude = {
  slots: { select: { status: true } },
  job: { include: { position: true } },
} as const;
export const formatShift = (s: any) => {
  const assignedCount =
    s.slots?.filter((x: any) => ["ASSIGNED", "COMPLETED"].includes(x.status))
      .length ?? 0;
  const reservedCount =
    s.slots?.filter((x: any) => x.status === "RESERVED").length ?? 0;
  return {
    id: s.id,
    jobId: s.jobId,
    jobShiftTemplateId: s.jobShiftTemplateId,
    date: s.date,
    startTime: s.startTime,
    endTime: s.endTime,
    startsAt: s.startsAt,
    endsAt: s.endsAt,
    totalSlots: s.totalSlots,
    initialRequestedSlots: s.initialRequestedSlots,
    assignedCount,
    reservedCount,
    salary: Number(s.salary),
    genderRequirement: s.genderRequirement,
    isOpen: s.isOpen,
    status: !s.isOpen
      ? "CLOSED"
      : assignedCount + reservedCount >= s.totalSlots
        ? "FULL"
        : "OPEN",
    positionName: s.job?.position?.name,
  };
};
const formatJob = (j: any) => ({
  ...j,
  position: j.position ?? null,
  positionName: j.position?.name ?? j.title,
});
const formatTemplate = (t: any) => ({
  ...t,
  salary: Number(t.salary),
  weekdays: t.weekdays.map((x: any) => x.weekday),
});
const formatPosting = (p: any) => ({
  ...p,
  location: {
    provinceId: p.provinceId,
    districtId: p.districtId,
    wardId: p.wardId,
    address: p.address,
  },
  applicationCount: p._count?.applications ?? 0,
  _count: undefined,
});
const postingInclude = {
  organization: { include: { province: true, district: true, ward: true } },
  jobs: {
    where: { isActive: true },
    include: {
      position: true,
      shiftDates: {
        include: shiftInclude,
        orderBy: [{ date: "asc" }, { startTime: "asc" }],
      },
      templates: { include: { weekdays: true } },
    },
    orderBy: { sortOrder: "asc" },
  },
  _count: { select: { applications: true } },
} satisfies Prisma.JobPostingInclude;
const formatFeed = (p: any) => {
  const org = p.organization;
  return {
    id: p.id,
    title: p.title,
    description: p.description,
    requirements: p.requirements,
    benefits: p.benefits,
    publishedAt: p.publishedAt,
    createdAt: p.createdAt,
    viewCount: p.viewCount,
    location: [
      p.address ?? org.address,
      org.ward.name,
      org.district.name,
      org.province.name,
    ]
      .filter(Boolean)
      .join(", "),
    organization: { id: org.id, name: org.name, logo: org.logo },
    jobs: p.jobs.map(formatJob),
    shiftDates: p.jobs.flatMap((j: any) => j.shiftDates.map(formatShift)),
  };
};
async function postingForOrg(organizationId: string, id: string) {
  return db.jobPosting.findFirstOrThrow({
    where: { id, organizationId, deletedAt: null },
  });
}
function draft(p: { status: string }) {
  if (p.status !== "DRAFT")
    throw new BadRequestError(
      "Chỉ có thể sửa cấu trúc của tin tuyển dụng nháp.",
    );
}
export class JobPostingService {
  async getFeed() {
    return (
      await db.jobPosting.findMany({
        where: {
          status: "PUBLISHED",
          deletedAt: null,
          organization: { isActive: true, isDeleted: false },
        },
        include: postingInclude,
        orderBy: { publishedAt: "desc" },
        take: 100,
      })
    ).map(formatFeed);
  }
  async searchPublicFeed(q: {
    search?: string;
    province?: string;
    position?: string;
    urgent?: boolean;
    page: number;
    limit: number;
  }) {
    const page = Math.max(1, Math.floor(q.page) || 1),
      limit = Math.min(50, Math.max(1, Math.floor(q.limit) || 10));
    const where: Prisma.JobPostingWhereInput = {
      status: "PUBLISHED",
      deletedAt: null,
      organization: { isActive: true, isDeleted: false },
    };
    if (q.search) {
      const contains = {
        contains: q.search.trim(),
        mode: "insensitive" as const,
      };
      where.OR = [
        { title: contains },
        { description: contains },
        { organization: { name: contains } },
        { jobs: { some: { title: contains } } },
      ];
    }
    if (q.province)
      where.AND = [
        {
          OR: [
            {
              province: { name: { contains: q.province, mode: "insensitive" } },
            },
            {
              organization: {
                province: {
                  name: { contains: q.province, mode: "insensitive" },
                },
              },
            },
          ],
        },
      ];
    if (q.position)
      where.jobs = {
        some: {
          isActive: true,
          OR: [
            { title: { contains: q.position, mode: "insensitive" } },
            {
              position: { name: { contains: q.position, mode: "insensitive" } },
            },
          ],
        },
      };
    if (q.urgent) {
      const now = new Date();
      const urgent: Prisma.JobListRelationFilter = {
        some: {
          isActive: true,
          shiftDates: {
            some: {
              isOpen: true,
              startsAt: { gt: now, lte: new Date(+now + 259200000) },
              slots: { some: { status: "AVAILABLE" } },
            },
          },
        },
      };
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        { jobs: urgent },
      ];
    }
    const [rows, total] = await db.$transaction(async (tx) => {
      const rows = await tx.jobPosting.findMany({
        where,
        include: postingInclude,
        orderBy: [{ publishedAt: "desc" }, { id: "asc" }],
        skip: (page - 1) * limit,
        take: limit,
      });
      const total = await tx.jobPosting.count({ where });
      return [rows, total] as const;
    });
    return {
      items: rows.map(formatFeed),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }
  async getPublicDetail(id: string) {
    const p = await db.jobPosting.update({
      where: { id, status: "PUBLISHED", deletedAt: null },
      data: { viewCount: { increment: 1 } },
      include: postingInclude,
    });
    return formatFeed(p);
  }
  async create(
    organizationId: string,
    posterId: string,
    data: CreateJobPostingInput,
  ) {
    const { location, ...fields } = data;
    return formatPosting(
      await db.jobPosting.create({
        data: {
          organizationId,
          posterId,
          ...defined(fields),
          ...defined(location ?? {}),
        },
      }),
    );
  }
  async list(organizationId: string, status?: PostingStatus) {
    return (
      await db.jobPosting.findMany({
        where: {
          organizationId,
          deletedAt: null,
          ...(status ? { status } : {}),
        },
        include: { _count: { select: { applications: true } } },
        orderBy: { updatedAt: "desc" },
      })
    ).map(formatPosting);
  }
  async getDetail(organizationId: string, id: string) {
    const p = await db.jobPosting.findFirstOrThrow({
      where: { id, organizationId, deletedAt: null },
      include: postingInclude,
    });
    return {
      ...formatPosting(p),
      jobs: p.jobs.map(formatJob),
      shiftTemplates: p.jobs.flatMap((j) => j.templates.map(formatTemplate)),
      shiftDates: p.jobs.flatMap((j) => j.shiftDates.map(formatShift)),
    };
  }
  async update(
    organizationId: string,
    id: string,
    data: UpdateJobPostingInput,
  ) {
    draft(await postingForOrg(organizationId, id));
    const { location, ...fields } = data;
    const p = await db.jobPosting.update({
      where: { id },
      data: { ...defined(fields), ...defined(location ?? {}) },
    });
    return {
      posting: formatPosting(p),
      message: "Đã cập nhật tin tuyển dụng.",
    };
  }
  async publish(organizationId: string, id: string) {
    return transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM job_posting WHERE id=${id}::uuid FOR UPDATE`;
      const p = await tx.jobPosting.findFirstOrThrow({
        where: { id, organizationId, deletedAt: null },
      });
      draft(p);
      if (
        !(await tx.jobShiftDate.count({
          where: {
            job: { jobPostingId: id, isActive: true },
            isOpen: true,
            startsAt: { gt: new Date() },
          },
        }))
      )
        throw new BadRequestError(
          "Cần có ít nhất một ca làm việc trong tương lai trước khi đăng tin.",
        );
      return {
        posting: formatPosting(
          await tx.jobPosting.update({
            where: { id },
            data: { status: "PUBLISHED", publishedAt: new Date() },
          }),
        ),
        message: "Đã đăng tin tuyển dụng.",
      };
    });
  }
  async close(organizationId: string, id: string) {
    await postingForOrg(organizationId, id);
    return transaction(async (tx) => {
      const p = await tx.jobPosting.update({
        where: { id, status: "PUBLISHED" },
        data: { status: "CLOSED", closedAt: new Date() },
      });
      await tx.jobShiftDate.updateMany({
        where: { job: { jobPostingId: id } },
        data: { isOpen: false },
      });
      return { posting: formatPosting(p), message: "Đã đóng tin tuyển dụng." };
    });
  }
  async delete(organizationId: string, id: string) {
    const p = await postingForOrg(organizationId, id);
    if (p.status === "PUBLISHED")
      throw new BadRequestError("Vui lòng đóng tin trước khi xóa.");
    await db.jobPosting.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { message: "Đã xóa tin tuyển dụng." };
  }
  async addJobs(organizationId: string, id: string, data: AddJobsInput) {
    draft(await postingForOrg(organizationId, id));
    for (const j of data.jobs) {
      if (
        j.organizationPositionId &&
        !(await db.organizationPosition.findFirst({
          where: {
            id: j.organizationPositionId,
            organizationId,
            isActive: true,
          },
        }))
      )
        throw new BadRequestError("Bộ phận không thuộc tổ chức này.");
    }
    return db.job.createManyAndReturn({
      data: data.jobs.map((j, i) => ({
        ...defined(j),
        jobPostingId: id,
        sortOrder: j.sortOrder ?? i,
      })),
    });
  }
  async createShiftTemplate(
    organizationId: string,
    id: string,
    jobId: string,
    data: CreateShiftTemplateInput,
  ) {
    draft(await postingForOrg(organizationId, id));
    await db.job.findFirstOrThrow({ where: { id: jobId, jobPostingId: id } });
    const { weekdays, ...fields } = data;
    return formatTemplate(
      await db.jobShiftTemplate.create({
        data: {
          ...defined(fields),
          jobId,
          weekdays: {
            create: [...new Set(weekdays)].map((weekday) => ({ weekday })),
          },
        },
        include: { weekdays: true },
      }),
    );
  }
  async generateShiftDates(
    organizationId: string,
    id: string,
    jobId: string,
    templateId: string,
    options: GenerateShiftDatesInput = { autoGenerateSlots: false },
  ) {
    draft(await postingForOrg(organizationId, id));
    const t = await db.jobShiftTemplate.findFirstOrThrow({
      where: { id: templateId, jobId, job: { jobPostingId: id } },
      include: { weekdays: true },
    });
    const from = startOfUtcDay(options.from ?? t.effectiveFrom),
      to = startOfUtcDay(options.to ?? t.effectiveTo);
    if (
      from < t.effectiveFrom ||
      to > t.effectiveTo ||
      to < from ||
      +to - +from > 366 * 86400000
    )
      throw new BadRequestError(
        "Khoảng sinh ca phải nằm trong hiệu lực mẫu và không quá một năm.",
      );
    const days = eachUtcDayInRange(
      from,
      to,
      t.weekdays.map((x) => x.weekday),
    );
    let created = 0;
    await transaction(async (tx) => {
      for (const date of days) {
        const exists = await tx.jobShiftDate.findUnique({
          where: {
            jobShiftTemplateId_date: { jobShiftTemplateId: templateId, date },
          },
        });
        if (exists) continue;
        const s = await tx.jobShiftDate.create({
          data: {
            jobId,
            jobShiftTemplateId: templateId,
            date,
            startTime: t.startTime,
            endTime: t.endTime,
            ...shiftInstants(date, t.startTime, t.endTime),
            totalSlots: t.slotsPerShift,
            initialRequestedSlots: t.slotsPerShift,
            salary: t.salary,
            genderRequirement: t.genderRequirement,
          },
        });
        await ensureSlots(tx, s.id);
        created++;
      }
    });
    return {
      generated: days.length,
      created,
      updated: 0,
      autoGenerateSlots: true,
    };
  }
  async listShiftDates(
    organizationId: string,
    id: string,
    jobId: string,
    templateId: string,
  ) {
    await postingForOrg(organizationId, id);
    return (
      await db.jobShiftDate.findMany({
        where: {
          jobId,
          jobShiftTemplateId: templateId,
          job: { jobPostingId: id },
        },
        include: shiftInclude,
        orderBy: { date: "asc" },
      })
    ).map(formatShift);
  }
  async openShiftDate(organizationId: string, id: string, shiftDateId: string) {
    const p = await postingForOrg(organizationId, id);
    if (p.status === "CLOSED")
      throw new BadRequestError("Tin tuyển dụng đã đóng.");
    return formatShift(
      await db.jobShiftDate.update({
        where: { id: shiftDateId, job: { jobPostingId: id } },
        data: { isOpen: true },
        include: shiftInclude,
      }),
    );
  }
  async closeShiftDate(
    organizationId: string,
    id: string,
    shiftDateId: string,
  ) {
    await postingForOrg(organizationId, id);
    return formatShift(
      await db.jobShiftDate.update({
        where: { id: shiftDateId, job: { jobPostingId: id } },
        data: { isOpen: false },
        include: shiftInclude,
      }),
    );
  }
  async updateShiftDate(
    organizationId: string,
    id: string,
    shiftDateId: string,
    data: UpdateShiftDateInput,
  ) {
    await postingForOrg(organizationId, id);
    await transaction(async (tx) => {
      const s = await lockShift(tx, shiftDateId);
      await tx.job.findFirstOrThrow({
        where: { id: s.jobId, jobPostingId: id },
      });
      const active = await tx.jobShiftSlot.count({
        where: {
          shiftDateId,
          status: { in: ["ASSIGNED", "RESERVED", "COMPLETED"] },
        },
      });
      if (data.totalSlots !== undefined || data.assignedCount !== undefined)
        await adjustShiftDateSlots({
          shiftDateId,
          newTotalSlots: data.totalSlots ?? s.totalSlots,
          newAssignedCount: data.assignedCount ?? active,
          tx,
        });
      await tx.jobShiftDate.update({
        where: { id: shiftDateId },
        data: defined({
          salary: data.salary,
          genderRequirement: data.genderRequirement,
        }),
      });
    });
    return formatShift(
      await db.jobShiftDate.findUniqueOrThrow({
        where: { id: shiftDateId },
        include: shiftInclude,
      }),
    );
  }
  async generateSlots(organizationId: string, id: string, shiftDateId: string) {
    await postingForOrg(organizationId, id);
    await db.jobShiftDate.findFirstOrThrow({
      where: { id: shiftDateId, job: { jobPostingId: id } },
    });
    return generateSlotsForShiftDate(shiftDateId);
  }
  async listSlots(organizationId: string, id: string, shiftDateId: string) {
    await postingForOrg(organizationId, id);
    return db.jobShiftSlot.findMany({
      where: { shiftDateId, shiftDate: { job: { jobPostingId: id } } },
      orderBy: { slotNumber: "asc" },
    });
  }
  async assignSlot(
    organizationId: string,
    id: string,
    shiftDateId: string,
    slotId: string,
    assignedBy: string,
    data: AssignSlotInput,
  ) {
    await postingForOrg(organizationId, id);
    await db.jobShiftSlot.findFirstOrThrow({
      where: {
        id: slotId,
        shiftDateId,
        shiftDate: { job: { jobPostingId: id } },
      },
    });
    return assignWorkerToSlot({
      slotId,
      assignedBy,
      workerId: data.workerId,
      ...(data.expectedVersion !== undefined
        ? { expectedVersion: data.expectedVersion }
        : {}),
    });
  }
  async importSchedule(
    organizationId: string,
    fileBuffer: Buffer,
    mimeType: string,
  ) {
    const form = new FormData();
    form.append(
      "file",
      new Blob([new Uint8Array(fileBuffer)], { type: mimeType }),
      "schedule_file",
    );
    let parsed: any;
    try {
      parsed = (
        await axios.post(`${ENV.aiServiceUrl}/api/ai/parse-schedule`, form, {
          timeout: 90000,
        })
      ).data;
    } catch {
      throw new BadRequestError(
        "Không thể phân tích lịch ca. Vui lòng thử lại.",
      );
    }
    if (!Array.isArray(parsed?.rows))
      throw new BadRequestError("Dữ liệu lịch ca không hợp lệ.");
    const catalog = await db.position.findMany({ where: { isActive: true } });
    if (!catalog.length)
      throw new BadRequestError("Cần thiết lập danh mục vị trí trước.");
    const rows = [];
    for (const [i, row] of parsed.rows.entries()) {
      const name = String(row.departmentName ?? "Bộ phận tùy chỉnh").trim();
      let p = await db.organizationPosition.findFirst({
        where: { organizationId, name: { equals: name, mode: "insensitive" } },
      });
      if (!p)
        p = await db.organizationPosition.create({
          data: { organizationId, name, catalogPositionId: catalog[0]!.id },
        });
      rows.push({
        ...row,
        id: `imported-${i}`,
        positionId: p.id,
        salary: Number(row.salary ?? 250000),
      });
    }
    return { ...parsed, rows };
  }
}
export const jobPostingService = new JobPostingService();
