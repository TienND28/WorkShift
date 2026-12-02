import { useState, type FormEvent } from "react";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { userApi } from "@/lib/api/user.api";
import {
  OnboardingFormField,
  OnboardingGenderField,
} from "./OnboardingFormField";
import { Button } from "@/components/ui/Button";

export function WorkerBasicsForm({
  onComplete,
  label = "Lưu thông tin",
  onSavingChange,
}: {
  onComplete: () => void;
  label?: string;
  onSavingChange?: (saving: boolean) => void;
}) {
  const { user, setUser } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.dateOfBirth?.slice(0, 10) ?? "",
  );
  const [gender, setGender] = useState(
    ["MALE", "FEMALE", "OTHER"].includes(user?.gender ?? "")
      ? user!.gender!
      : "",
  );
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (
      fullName.trim().length < 2 ||
      !dateOfBirth ||
      !gender ||
      !/^(0|\+84)[0-9]{9,10}$/.test(phone.trim())
    ) {
      setError(
        "Vui lòng nhập đủ họ tên, ngày sinh, giới tính và số điện thoại Việt Nam hợp lệ.",
      );
      return;
    }
    if (dateOfBirth >= new Date().toLocaleDateString("sv-SE")) {
      setError("Ngày sinh phải trước ngày hôm nay.");
      return;
    }
    setSaving(true);
    onSavingChange?.(true);
    setError("");
    try {
      const updated = await userApi.updateMe({
        fullName: fullName.trim(),
        dateOfBirth,
        gender,
        phone: phone.trim(),
      });
      setUser(updated);
      onComplete();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Chưa thể lưu thông tin. Vui lòng thử lại.",
      );
    } finally {
      setSaving(false);
      onSavingChange?.(false);
    }
  };
  return (
    <form className="space-y-5" onSubmit={submit}>
      <p className="text-sm leading-6 text-slate-600">
        Chỉ cần vài thông tin để nhà tuyển dụng biết và liên hệ với bạn. Vị trí
        yêu thích, khu vực và lịch rảnh có thể bổ sung sau.
      </p>
      <OnboardingFormField
        id="worker-name"
        label="Họ và tên"
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        autoComplete="name"
        required
        minLength={2}
        maxLength={120}
      />
      <OnboardingFormField
        id="worker-birth"
        label="Ngày sinh"
        type="date"
        value={dateOfBirth}
        onChange={(e) => setDateOfBirth(e.target.value)}
        autoComplete="bday"
        max={new Date().toLocaleDateString("sv-SE")}
        required
      />
      <OnboardingGenderField
        label="Giới tính"
        value={gender}
        onChange={setGender}
        options={[
          { value: "MALE", label: "Nam" },
          { value: "FEMALE", label: "Nữ" },
          { value: "OTHER", label: "Khác" },
        ]}
      />
      <OnboardingFormField
        id="worker-phone"
        label="Số điện thoại"
        type="tel"
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        autoComplete="tel"
        placeholder="Nhập số điện thoại của bạn"
        required
      />
      <OnboardingFormField
        id="worker-email"
        label="Email"
        type="email"
        value={user?.email ?? ""}
        readOnly
      />
      {error && (
        <p className="text-sm text-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" loading={saving} fullWidth>
        {saving ? "Đang lưu thông tin…" : label}
      </Button>
    </form>
  );
}
