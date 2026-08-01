import { useEffect, useState } from "react";
import { EmployerSidebar } from "@/components/layout/EmployerSidebar";
import { organizationApi, type Organization, type OrganizationPosition } from "@/lib/api/organization.api";
import { catalogApi, type PositionItem } from "@/lib/api/catalog.api";
import {
  Layers,
  Plus,
  Edit2,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
} from "lucide-react";

export function OrganizationPositionsPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState("");
  const [positions, setPositions] = useState<OrganizationPosition[]>([]);
  const [catalogPositions, setCatalogPositions] = useState<PositionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPosition, setEditingPosition] = useState<OrganizationPosition | null>(null);
  const [formName, setFormName] = useState("");
  const [formCatalogId, setFormCatalogId] = useState("");
  const [modalError, setModalError] = useState("");
  const [modalSaving, setModalSaving] = useState(false);

  useEffect(() => {
    Promise.all([
      organizationApi.listMine(),
      catalogApi.getPositions(),
    ])
      .then(([orgs, catPos]) => {
        setOrganizations(orgs);
        setCatalogPositions(catPos);
        const defaultOrg = orgs[0]?.id;
        if (defaultOrg) {
          setSelectedOrgId(defaultOrg);
          loadOrgPositions(defaultOrg);
        } else {
          setLoading(false);
        }
      })
      .catch(() => {
        setError("Không tải được dữ liệu danh mục.");
        setLoading(false);
      });
  }, []);

  const loadOrgPositions = async (orgId: string) => {
    setLoading(true);
    setError("");
    try {
      const items = await organizationApi.getPositions(orgId);
      setPositions(items);
    } catch (err) {
      setError("Không tải được danh sách bộ phận của doanh nghiệp.");
    } finally {
      setLoading(false);
    }
  };

  const handleOrgChange = (orgId: string) => {
    setSelectedOrgId(orgId);
    loadOrgPositions(orgId);
  };

  const openAddModal = () => {
    setEditingPosition(null);
    setFormName("");
    setFormCatalogId(catalogPositions[0]?.id || "");
    setModalError("");
    setIsModalOpen(true);
  };

  const openEditModal = (pos: OrganizationPosition) => {
    setEditingPosition(pos);
    setFormName(pos.name);
    setFormCatalogId(pos.catalogPositionId);
    setModalError("");
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      setModalError("Vui lòng nhập tên bộ phận.");
      return;
    }
    if (!formCatalogId) {
      setModalError("Vui lòng chọn danh mục gốc.");
      return;
    }

    setModalSaving(true);
    setModalError("");

    try {
      if (editingPosition) {
        // Update
        const updated = await organizationApi.updatePosition(
          selectedOrgId,
          editingPosition.id,
          {
            name: formName.trim(),
            catalogPositionId: formCatalogId,
          }
        );
        // Reload list
        await loadOrgPositions(selectedOrgId);
        setSuccess(`Đã cập nhật bộ phận "${updated.name}" thành công.`);
      } else {
        // Create
        const created = await organizationApi.createPosition(selectedOrgId, {
          name: formName.trim(),
          catalogPositionId: formCatalogId,
        });
        await loadOrgPositions(selectedOrgId);
        setSuccess(`Đã thêm bộ phận "${created.name}" thành công.`);
      }
      setIsModalOpen(false);
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setModalError(err instanceof Error ? err.message : "Đã xảy ra lỗi khi lưu bộ phận.");
    } finally {
      setModalSaving(false);
    }
  };

  const handleDelete = async (pos: OrganizationPosition) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa bộ phận "${pos.name}"?`)) {
      return;
    }

    try {
      const res = await organizationApi.deletePosition(selectedOrgId, pos.id);
      await loadOrgPositions(selectedOrgId);
      setSuccess(res.message || "Đã xóa bộ phận thành công.");
      setTimeout(() => setSuccess(""), 4000);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : "Không thể xóa bộ phận.");
      setTimeout(() => setError(""), 4000);
    }
  };

  // Group positions by catalog position category
  const groupedPositions = positions.reduce((acc, pos) => {
    const categoryName = pos.catalogPosition?.name || "Khác";
    if (!acc[categoryName]) {
      acc[categoryName] = [];
    }
    acc[categoryName].push(pos);
    return acc;
  }, {} as Record<string, OrganizationPosition[]>);

  const activeOrg = organizations.find((o) => o.id === selectedOrgId);

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <div className="flex">
        <EmployerSidebar />

        <main className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
              <div>
                <p className="text-xs font-semibold text-[#0A4B3E]">Cơ cấu tổ chức</p>
                <h1 className="text-base font-bold text-slate-950">Quản lý bộ phận</h1>
              </div>

              {selectedOrgId && (
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#00B14F] px-4 text-sm font-bold text-white shadow-sm hover:bg-[#009643] transition-colors"
                >
                  <Plus size={16} />
                  Thêm bộ phận
                </button>
              )}
            </div>
          </header>

          <div className="mx-auto max-w-[1180px] px-4 py-6 sm:px-6 space-y-6">
            {/* Org Selector */}
            {organizations.length > 1 && (
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <label className="text-xs font-bold uppercase text-slate-500 block mb-2">
                  Chọn doanh nghiệp
                </label>
                <select
                  value={selectedOrgId}
                  onChange={(e) => handleOrgChange(e.target.value)}
                  className="h-10 w-full max-w-md rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643]"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Notification messages */}
            {error && (
              <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}
            {success && (
              <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-[#009643]">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span className="font-semibold">{success}</span>
              </div>
            )}

            {/* Content list */}
            {loading ? (
              <div className="flex h-64 items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-[#00B14F]" />
              </div>
            ) : !selectedOrgId ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm">
                <p className="text-sm font-semibold text-slate-500">
                  Bạn cần có ít nhất một tổ chức doanh nghiệp để quản lý bộ phận.
                </p>
              </div>
            ) : positions.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-white p-12 text-center shadow-sm max-w-2xl mx-auto mt-6">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-[#00B14F]">
                  <Layers className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">
                  Chưa có bộ phận tùy chỉnh nào
                </h3>
                <p className="mt-2 text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Thiết kế cơ cấu bộ phận riêng cho doanh nghiệp của bạn (như Bếp La Plage, Bếp bánh, Nhà hàng Table 88...) để dễ dàng đăng tuyển và quản lý.
                </p>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#00B14F] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#009643] transition-colors"
                >
                  <Plus size={14} />
                  Thêm bộ phận đầu tiên
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                    <p className="text-xs font-bold text-slate-500 uppercase">
                      Danh sách bộ phận của: <span className="text-[#0A4B3E]">{activeOrg?.name}</span>
                    </p>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {Object.entries(groupedPositions).map(([category, posList]) => (
                      <div key={category} className="p-4 sm:p-5">
                        <div className="flex items-center gap-2 mb-3">
                          <span className="inline-flex items-center justify-center rounded bg-[#EAF8F0] px-2 py-0.5 text-xs font-extrabold text-[#0A4B3E]">
                            {category}
                          </span>
                          <span className="text-xs text-slate-400 font-medium">
                            ({posList.length} bộ phận tùy chỉnh)
                          </span>
                        </div>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {posList.map((pos) => (
                            <div
                              key={pos.id}
                              className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 hover:border-slate-300 hover:shadow-sm transition-all"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-sm font-bold text-slate-800">
                                  {pos.name}
                                </p>
                              </div>

                              <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                                <button
                                  type="button"
                                  onClick={() => openEditModal(pos)}
                                  className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                                  title="Chỉnh sửa"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(pos)}
                                  className="rounded p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 transition-colors"
                                  title="Xóa"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl border border-slate-100 animate-slide-up">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-950">
                {editingPosition ? "Chỉnh sửa bộ phận" : "Thêm bộ phận mới"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              {modalError && (
                <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-semibold text-red-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{modalError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Tên bộ phận tùy chỉnh <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Bếp La Plage, Bếp bánh, Nhà hàng Table 88..."
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">
                  Thuộc danh mục gốc <span className="text-red-500">*</span>
                </label>
                <select
                  value={formCatalogId}
                  onChange={(e) => setFormCatalogId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold outline-none focus:border-[#009643]"
                >
                  {catalogPositions.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.name}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-slate-400 leading-relaxed font-medium">
                  Chọn nhóm danh mục phù hợp sẽ giúp thuật toán AI dễ dàng tìm kiếm và gợi ý ca làm việc này tới người lao động có kỹ năng tương ứng.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 mt-5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={modalSaving}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:pointer-events-none transition-colors"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={modalSaving}
                  className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-[#00B14F] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#009643] disabled:pointer-events-none disabled:bg-slate-200 disabled:text-slate-500 transition-colors"
                >
                  {modalSaving && <Loader2 className="h-3 w-3 animate-spin" />}
                  {editingPosition ? "Lưu thay đổi" : "Thêm mới"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
