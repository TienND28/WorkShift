import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FilePlus2, Search, Loader2, Power, EyeOff, Pencil, Trash2 } from "lucide-react";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import { jobPostingApi, type JobPosting } from "@/lib/api/job-posting.api";
import { organizationApi, type Organization } from "@/lib/api/organization.api";
import { employerApi } from "@/lib/api/employer.api";

interface MockPermanentPosting {
  id: string;
  title: string;
  department: string;
  createdAt: string;
  viewCount: number;
  applicationCount: number;
  status: string;
}

const mockPermanentPostings: MockPermanentPosting[] = [
  {
    id: "mock-1",
    title: "Trưởng phòng Nhân sự",
    department: "Phòng Hành chính - Nhân sự",
    createdAt: "2024-05-12T00:00:00.000Z",
    viewCount: 1240,
    applicationCount: 48,
    status: "Full-time",
  },
  {
    id: "mock-2",
    title: "Kế toán tổng hợp",
    department: "Phòng Tài chính",
    createdAt: "2024-05-15T00:00:00.000Z",
    viewCount: 856,
    applicationCount: 12,
    status: "Full-time",
  }
];

export function EmployerJobPostingsPage() {
  const [loading, setLoading] = useState(true);
  const [organizationId, setOrganizationId] = useState("");
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [postings, setPostings] = useState<JobPosting[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [activeTab, setActiveTab] = useState<"permanent" | "casual">("casual");
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [error, setError] = useState("");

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
      .catch(() => {
        if (mounted) setError("Không tải được thông tin tổ chức.");
      });
    return () => {
      mounted = false;
    };
  }, []);

  const fetchPostings = async (orgId: string) => {
    if (!orgId) return;
    try {
      const list = await jobPostingApi.list(orgId);
      setPostings(list);
    } catch (err: any) {
      setError("Không tải được danh sách bài đăng.");
    }
  };

  useEffect(() => {
    if (!organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    fetchPostings(organizationId).finally(() => setLoading(false));
  }, [organizationId]);

  const handlePublish = async (postingId: string) => {
    if (!organizationId) return;
    setActionLoadingId(postingId);
    try {
      await jobPostingApi.publish(organizationId, postingId);
      await fetchPostings(organizationId);
    } catch (err: any) {
      alert(err.message || "Không thể xuất bản bài đăng.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleClose = async (postingId: string) => {
    if (!organizationId) return;
    setActionLoadingId(postingId);
    try {
      await jobPostingApi.close(organizationId, postingId);
      await fetchPostings(organizationId);
    } catch (err: any) {
      alert(err.message || "Không thể đóng bài đăng tuyển.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDeleteDraft = async (postingId: string) => {
    if (!organizationId) return;
    if (!window.confirm("Bạn có chắc chắn muốn xóa bài nháp này không?")) return;
    
    setActionLoadingId(postingId);
    try {
      await jobPostingApi.delete(organizationId, postingId);
      await fetchPostings(organizationId);
    } catch (err: any) {
      alert(err.message || "Không thể xóa bài nháp.");
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatDate = (dateStr: string) => {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(dateStr));
  };

  // Filter casual postings
  const filteredCasualPostings = postings.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Filter mock permanent postings
  const filteredPermanentPostings = mockPermanentPostings.filter((p) => {
    const matchesSearch = p.title.toLowerCase().includes(searchQuery.toLowerCase());
    // Permanent is always full-time, so we show it if status filter is ALL
    const matchesStatus = statusFilter === "ALL";
    return matchesSearch && matchesStatus;
  });

  const currentOrg = organizations.find((o) => o.id === organizationId);
  const orgName = currentOrg?.name || "Bộ phận tuyển dụng";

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
                    Bài đăng tuyển dụng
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

              <Link
                to="/employer/job-postings/new"
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[#00B14F] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#009643] transition-colors"
              >
                <FilePlus2 size={16} />
                Tạo bài đăng
              </Link>
            </div>
          </header>

          <div className="mx-auto max-w-[1180px] space-y-4 px-4 py-6 sm:px-6">
            {/* Tabs */}
            <div className="flex border-b border-slate-200 bg-white rounded-t-lg px-4 pt-1 shadow-sm">
              <button
                onClick={() => {
                  setActiveTab("casual");
                  setError("");
                }}
                className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${activeTab === "casual"
                  ? "border-[#00B14F] text-[#00B14F]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
              >
                Nhân viên Casual
              </button>
              <button
                onClick={() => {
                  setActiveTab("permanent");
                  setError("");
                }}
                className={`px-4 py-3 text-sm font-bold border-b-2 transition-colors cursor-pointer ${activeTab === "permanent"
                  ? "border-[#00B14F] text-[#00B14F]"
                  : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
              >
                Nhân viên chính thức
              </button>

            </div>

            {/* Filter and Search Section */}
            <section className="rounded-b-lg border-x border-b border-t border-slate-200 bg-white p-4 shadow-sm -mt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    placeholder="Tìm kiếm theo tiêu đề bài đăng..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#009643] focus:ring-1 focus:ring-emerald-500/20"
                  />
                </div>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="h-10 rounded-md border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#009643] cursor-pointer sm:w-[200px]"
                >
                  <option value="ALL">Tất cả trạng thái</option>
                  <option value="PUBLISHED">Đang tuyển</option>
                  <option value="CLOSED">Đóng tuyển</option>
                  {activeTab === "casual" && <option value="DRAFT">Nháp</option>}
                </select>
              </div>
            </section>

            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
                {error}
              </div>
            )}

            {/* Permanent Staff (Mock Data) */}
            {activeTab === "permanent" && (
              filteredPermanentPostings.length === 0 ? (
                <section className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center">
                  <p className="text-sm font-semibold text-slate-700">Không tìm thấy bài đăng nào.</p>
                </section>
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm text-slate-900">
                      <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3.5 font-bold">TIÊU ĐỀ BÀI ĐĂNG</th>
                          <th className="px-6 py-3.5 font-bold">NGÀY TẠO</th>
                          <th className="px-6 py-3.5 font-bold text-center">LƯỢT XEM</th>
                          <th className="px-6 py-3.5 font-bold text-center">ỨNG TUYỂN</th>
                          <th className="px-6 py-3.5 font-bold">TRẠNG THÁI</th>
                          <th className="px-6 py-3.5 font-bold text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredPermanentPostings.map((posting) => (
                          <tr key={posting.id} className="hover:bg-slate-50/50 transition-colors">
                            <td className="px-6 py-4">
                              <div className="font-bold text-slate-900">{posting.title}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{posting.department}</div>
                            </td>
                            <td className="px-6 py-4 text-slate-600 font-medium">
                              {formatDate(posting.createdAt)}
                            </td>
                            <td className="px-6 py-4 text-center text-slate-600 font-semibold">
                              {posting.viewCount.toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-center text-slate-600 font-semibold">
                              {posting.applicationCount.toLocaleString()}
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center rounded px-2 py-0.5 text-xs font-bold bg-slate-900 text-white">
                                {posting.status}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right">
                              <div className="flex items-center justify-end gap-3">
                                <button
                                  onClick={() => alert("Đây là bài đăng mẫu cho nhân viên chính thức.")}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                                  title="Chỉnh sửa"
                                >
                                  <Pencil size={14} />
                                </button>
                                <button
                                  onClick={() => alert("Đây là bài đăng mẫu cho nhân viên chính thức.")}
                                  className="inline-flex h-8 items-center gap-1 rounded bg-red-50 px-3 text-xs font-bold text-red-600 border border-red-100 hover:bg-red-100 transition-colors cursor-pointer"
                                >
                                  Đóng tuyển
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            )}

            {/* Casual Staff (Real API Data) */}
            {activeTab === "casual" && (
              loading ? (
                <div className="flex h-40 items-center justify-center rounded-lg border border-slate-200 bg-white shadow-sm">
                  <Loader2 className="h-8 w-8 animate-spin text-[#00B14F]" />
                </div>
              ) : filteredCasualPostings.length === 0 ? (
                <section className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
                  <p className="text-sm font-semibold text-slate-700">
                    {searchQuery ? "Không tìm thấy bài đăng nào trùng khớp." : "Chưa có bài đăng nào để hiển thị."}
                  </p>
                  <p className="mt-2 text-sm text-slate-500">
                    {searchQuery ? "Thử tìm kiếm với từ khóa khác." : "Khi tạo bài đăng casual, danh sách và trạng thái sẽ được hiển thị tại đây."}
                  </p>
                </section>
              ) : (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm text-slate-900">
                      <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3.5 font-bold">TIÊU ĐỀ BÀI ĐĂNG</th>
                          <th className="px-6 py-3.5 font-bold">NGÀY TẠO</th>
                          <th className="px-6 py-3.5 font-bold text-center">LƯỢT XEM</th>
                          <th className="px-6 py-3.5 font-bold text-center">ỨNG TUYỂN</th>
                          <th className="px-6 py-3.5 font-bold">TRẠNG THÁI</th>
                          <th className="px-6 py-3.5 font-bold text-right">THAO TÁC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredCasualPostings.map((posting) => {
                          let statusText = "Nháp";
                          let badgeClass = "bg-slate-55 bg-slate-50 text-slate-700 border-slate-200";

                          if (posting.status === "PUBLISHED") {
                            statusText = "Đang tuyển";
                            badgeClass = "bg-emerald-50 text-emerald-700 border-emerald-200";
                          } else if (posting.status === "CLOSED") {
                            statusText = "Đóng tuyển";
                            badgeClass = "bg-rose-50 text-rose-700 border-rose-200";
                          } else if (posting.status === "EXPIRED") {
                            statusText = "Hết hạn";
                            badgeClass = "bg-amber-50 text-amber-700 border-amber-200";
                          }

                          return (
                            <tr key={posting.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-6 py-4">
                                <Link
                                  to={`/employer/job-postings/${posting.id}`}
                                  className="font-bold text-slate-900 hover:text-[#00B14F] transition-colors"
                                >
                                  {posting.title}
                                </Link>
                                <div className="text-xs text-slate-500 mt-0.5">{orgName}</div>
                              </td>
                              <td className="px-6 py-4 text-slate-600 font-medium">
                                {formatDate(posting.createdAt)}
                              </td>
                              <td className="px-6 py-4 text-center text-slate-600 font-semibold">
                                {posting.viewCount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4 text-center text-slate-600 font-semibold">
                                {posting.applicationCount.toLocaleString()}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold border ${badgeClass}`}>
                                  {statusText}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-3">
                                  <Link
                                    to={`/employer/job-postings/${posting.id}`}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
                                    title="Chỉnh sửa số lượng tuyển"
                                  >
                                    <Pencil size={14} />
                                  </Link>
                                  {posting.status === "DRAFT" && (
                                    <>
                                      <button
                                        disabled={actionLoadingId === posting.id}
                                        onClick={() => handlePublish(posting.id)}
                                        className="inline-flex h-8 items-center gap-1 rounded bg-[#EAF8F0] px-3 text-xs font-bold text-[#00B14F] border border-[#BDEBD0] hover:bg-[#BDEBD0] transition-colors cursor-pointer"
                                      >
                                        {actionLoadingId === posting.id ? (
                                          <Loader2 size={12} className="animate-spin" />
                                        ) : (
                                          <Power size={12} />
                                        )}
                                        Xuất bản
                                      </button>
                                      <button
                                        disabled={actionLoadingId === posting.id}
                                        onClick={() => handleDeleteDraft(posting.id)}
                                        className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 bg-white text-rose-500 hover:bg-rose-50 hover:border-rose-200 transition-colors cursor-pointer"
                                        title="Xóa bài nháp"
                                      >
                                        {actionLoadingId === posting.id ? (
                                          <Loader2 size={14} className="animate-spin" />
                                        ) : (
                                          <Trash2 size={14} />
                                        )}
                                      </button>
                                    </>
                                  )}
                                  {posting.status === "PUBLISHED" && (
                                    <button
                                      disabled={actionLoadingId === posting.id}
                                      onClick={() => handleClose(posting.id)}
                                      className="inline-flex h-8 items-center gap-1 rounded bg-red-50 px-3 text-xs font-bold text-red-600 border border-red-100 hover:bg-red-100 transition-colors cursor-pointer"
                                    >
                                      {actionLoadingId === posting.id ? (
                                        <Loader2 size={12} className="animate-spin" />
                                      ) : (
                                        <EyeOff size={12} />
                                      )}
                                      Đóng tuyển
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
