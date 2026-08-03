import { useEffect, useState } from "react";
import {
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  Clock3,
  Plus,
  Sparkles,
  Loader2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import { useAuth } from "@/hooks/useAuth";
import { jobPostingApi, type JobPosting } from "@/lib/api/job-posting.api";
import { organizationApi, type Organization } from "@/lib/api/organization.api";
import { employerApi } from "@/lib/api/employer.api";

const activities = [
  "3 nhân sự đã xác nhận có mặt tại trung tâm hội nghị quận 1",
  "Có 5 hồ sơ mới cho vị trí lập trình viên cao cấp",
  "Ca trưởng kho đang chờ xác nhận ứng viên",
];

export function EmployerDashboardPage() {
  const { user } = useAuth();
  const displayName = user?.fullName?.split(" ")[0] || "bạn";

  const [loading, setLoading] = useState(true);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [postings, setPostings] = useState<JobPosting[]>([]);

  useEffect(() => {
    let mounted = true;
    Promise.all([
      organizationApi.listMine(),
      employerApi.getProfile().catch(() => null),
    ])
      .then(([orgItems, profile]) => {
        if (!mounted) return;
        setOrganizations(orgItems);
        const defaultOrg = profile?.defaultOrganizationId ?? orgItems[0]?.id ?? "";
        setOrganizationId(defaultOrg);
      })
      .catch((err) => {
        console.error("Không tải được thông tin tổ chức", err);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchDashboardData = async (orgId: string) => {
    if (!orgId) return;
    try {
      const list = await jobPostingApi.list(orgId);
      setPostings(list);
    } catch (err) {
      console.error("Lỗi tải danh sách bài đăng cho dashboard:", err);
    }
  };

  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchDashboardData(organizationId).finally(() => setLoading(false));
  }, [organizationId]);

  // Compute real metrics
  const activePostingsCount = postings.filter((p) => p.status === "PUBLISHED").length;
  const draftPostingsCount = postings.filter((p) => p.status === "DRAFT").length;
  const totalApplications = postings.reduce((sum, p) => sum + (p.applicationCount || 0), 0);
  const totalViews = postings.reduce((sum, p) => sum + (p.viewCount || 0), 0);

  const metrics = [
    {
      label: "Bài đăng đang tuyển",
      value: activePostingsCount.toString(),
      change: "Đang hoạt động",
      note: "Hiển thị công khai trên app",
    },
    {
      label: "Ứng viên đã nộp",
      value: totalApplications.toString(),
      change: "Tổng lượt nộp",
      note: "Ca linh hoạt & vị trí khác",
    },
    {
      label: "Lượt xem tin tuyển",
      value: totalViews.toLocaleString(),
      change: "Tổng lượt xem",
      note: "Được cập nhật theo thời gian thực",
    },
    {
      label: "Tin nháp chưa đăng",
      value: draftPostingsCount.toString(),
      change: "Bản nháp",
      note: "Cần cấu hình & xuất bản",
    },
  ];

  const currentOrg = organizations.find((o) => o.id === organizationId);
  const orgName = currentOrg?.name || "Tổ chức hoạt động";

  return (
    <div className="min-h-dvh bg-slate-50/50 text-slate-950">
      <div className="flex">
        <EmployerSidebar />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex items-center gap-4">
                <div>
                  <p className="text-xs font-semibold text-[#0A4B3E]">
                    Quản lý tuyển dụng
                  </p>
                  <h1 className="text-base font-bold text-slate-950">
                    Tổng quan
                  </h1>
                </div>

                {organizations.length > 1 && (
                  <select
                    value={organizationId}
                    onChange={(e) => setOrganizationId(e.target.value)}
                    className="h-9 rounded-md border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 outline-none focus:border-[#009643] cursor-pointer"
                  >
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to="/employer/job-postings/new"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#00B14F] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#009643] transition-colors"
                >
                  <Plus size={16} />
                  Tạo bài đăng
                </Link>
              </div>
            </div>
          </header>

          <div className="mx-auto grid max-w-[1180px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[1fr_300px]">
            <div className="min-w-0 space-y-6">
              <section className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold text-[#00B14F] uppercase tracking-wider">
                    {orgName}
                  </p>
                  <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950">
                    Chào mừng trở lại, {displayName}
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    Theo dõi tin tuyển dụng, lượt xem và quản lý số lượng ca làm việc dễ dàng.
                  </p>
                </div>
              </section>

              {/* Metrics cards */}
              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {metrics.map((metric) => (
                  <div key={metric.label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                    <p className="text-xs font-bold text-slate-500">{metric.label}</p>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-slate-950">{metric.value}</span>
                      <span className="text-[10px] font-bold text-[#009643]">{metric.change}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{metric.note}</p>
                  </div>
                ))}
              </section>

              {/* Active Casual Shits and Plans */}
              <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
                
                {/* Active shifts from real job postings */}
                <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-4 flex items-center justify-between gap-3">
                    <h2 className="text-base font-bold text-slate-950">Tin tuyển dụng casual đang hoạt động</h2>
                    <Link to="/employer/job-postings" className="text-xs font-bold text-[#00B14F] hover:underline">
                      Xem tất cả
                    </Link>
                  </div>

                  {loading ? (
                    <div className="flex h-36 items-center justify-center">
                      <Loader2 className="h-6 w-6 animate-spin text-[#00B14F]" />
                    </div>
                  ) : postings.length === 0 ? (
                    <div className="flex h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-center">
                      <p className="text-xs font-semibold text-slate-500">Chưa có bài đăng tuyển dụng nào.</p>
                      <Link to="/employer/job-postings/new" className="mt-2 text-xs font-bold text-[#00B14F] hover:underline">
                        Đăng tuyển ngay
                      </Link>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {postings.slice(0, 5).map((posting) => {
                        let statusText = "Nháp";
                        let statusColor = "text-slate-500";

                        if (posting.status === "PUBLISHED") {
                          statusText = "Đang tuyển";
                          statusColor = "text-[#009643]";
                        } else if (posting.status === "CLOSED") {
                          statusText = "Đóng tuyển";
                          statusColor = "text-rose-600";
                        }

                        return (
                          <Link
                            key={posting.id}
                            to={`/employer/job-postings/${posting.id}`}
                            className="flex items-center gap-3 rounded-lg border border-slate-100 bg-white p-3 hover:border-slate-300 hover:shadow-sm transition-all"
                          >
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-slate-50 text-[#0A4B3E] border border-slate-100">
                              <CalendarClock size={18} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-900 truncate text-sm">{posting.title}</p>
                              </div>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Lượt xem: {posting.viewCount.toLocaleString()} · Ứng tuyển: {posting.applicationCount}
                              </p>
                            </div>
                            <div className="text-right text-xs shrink-0">
                              <p className={`font-bold ${statusColor}`}>{statusText}</p>
                              <p className="text-slate-400 mt-0.5">Chi tiết & sửa</p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </section>

                <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-base font-bold text-slate-950 font-sans">Kế hoạch tuyển dụng</h2>
                  </div>
                  <div className="space-y-3">
                    <div className="rounded-lg border border-slate-100 bg-white p-4">
                      <div className="flex items-center gap-2">
                        <Sparkles size={16} className="text-[#00B14F]" />
                        <p className="text-xs font-bold text-slate-800">Nhịp tuyển dụng AI</p>
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-slate-600">
                        Chất lượng ứng viên tăng 12% tuần này. Hãy sử dụng tính năng import lịch biểu bằng AI để tự động tạo khung giờ ca làm việc cực kỳ tiện lợi.
                      </p>
                    </div>
                    <div className="rounded-lg border border-slate-100 bg-white p-4">
                      <div className="flex items-center gap-2">
                        <BriefcaseBusiness size={16} className="text-[#0A4B3E]" />
                        <p className="text-xs font-bold text-slate-800">Tối ưu ca trống</p>
                      </div>
                      <p className="mt-1.5 text-xs leading-5 text-slate-600">
                        Trang chi tiết tuyển dụng đã được cập nhật thống kê, giúp bạn theo dõi tỷ lệ lấp đầy ca làm việc của doanh nghiệp chính xác nhất.
                      </p>
                    </div>
                  </div>
                </section>
              </div>
            </div>

            <aside className="space-y-6 lg:sticky lg:top-20 lg:self-start">
              {/* Things to do */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-950">Việc cần xử lý</h2>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-white p-2.5 text-slate-900 text-xs">
                    <CheckCircle2 size={16} className="text-[#009643]" />
                    <p className="font-bold">Duyệt hồ sơ casual mới đăng ký</p>
                  </div>
                  <div className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-white p-2.5 text-slate-900 text-xs">
                    <Clock3 size={16} className="text-amber-500" />
                    <p className="font-bold">Xác nhận ca làm sắp diễn ra</p>
                  </div>
                </div>
              </div>

              {/* Recent activities */}
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <div className="mb-3">
                  <h2 className="text-sm font-bold text-slate-950">Hoạt động gần đây</h2>
                </div>
                <ul className="space-y-2.5 text-xs">
                  {activities.map((activity) => (
                    <li key={activity} className="flex gap-2 text-slate-600">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#0A4B3E]" />
                      <span>{activity}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </aside>
          </div>
        </main>
      </div>
    </div>
  );
}
