import { useNavigate } from "react-router-dom";
import { ProfileLayout } from "@/components/layout/ProfileLayout";
import { WorkerBasicsForm } from "../../components/WorkerBasicsForm";
export function WorkerPersonalPage() {
  const navigate = useNavigate();
  return (
    <ProfileLayout title="Thông tin cơ bản" backTo="/jobs/casual">
      <div className="ws-panel p-6 sm:p-8">
        <h1 className="mb-2 text-2xl font-bold">Một chút thông tin về bạn</h1>
        <p className="mb-6 text-sm text-slate-500">
          Bạn có thể hoàn tất khi sẵn sàng ứng tuyển.
        </p>
        <WorkerBasicsForm
          onComplete={() => navigate("/jobs/casual", { replace: true })}
        />
      </div>
    </ProfileLayout>
  );
}
