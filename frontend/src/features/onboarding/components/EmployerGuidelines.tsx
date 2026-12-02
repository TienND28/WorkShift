export function EmployerGuidelines() {
  return (
    <details
      className="rounded-2xl border border-[#dcd5b7] bg-[#faf6e7] p-5"
      open
    >
      <summary className="cursor-pointer text-sm font-semibold text-[#0a4b3e]">
        Lưu ý dành cho nhà tuyển dụng
      </summary>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-slate-600">
        <li>
          Sử dụng thông tin doanh nghiệp và thông tin liên hệ chính xác; chỉ đại
          diện tuyển dụng cho đơn vị bạn được phép phụ trách.
        </li>
        <li>
          Khi đăng tuyển, mô tả rõ công việc, thời gian, địa điểm và mức lương
          để người lao động cân nhắc trước khi ứng tuyển.
        </li>
        <li>
          Ở bước này, tài khoản của bạn là nhà tuyển dụng. Việc tổ chức bộ phận
          và phân quyền thành viên được quản lý riêng trong không gian doanh
          nghiệp.
        </li>
      </ul>
    </details>
  );
}
