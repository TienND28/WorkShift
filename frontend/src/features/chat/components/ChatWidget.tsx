import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Bell,
  Briefcase,
  Check,
  ChevronLeft,
  Clock,
  Edit2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  Send,
  UserRound,
  X,
} from "lucide-react";
import {
  chatApi,
  type ApplicationJobSnapshot,
  type ApplicationShift,
  type ChatMessage,
  type ChatUser,
  type ConversationListItem,
} from "@/lib/api/chat.api";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { useToast } from "@/context/ToastContext";

type ChatTab = "conversations" | "system";

type OpenChatEvent = CustomEvent<{ conversationId?: string }>;

const getUserId = (user: ChatUser) => user.id ?? user._id ?? "";

const displayName = (user?: ChatUser) =>
  user?.fullName || user?.username || user?.email || "Người dùng WorkShift";

const formatTime = (value?: string) => {
  if (!value) return "";
  return new Date(value).toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
};

const formatLastMessagePreview = (message?: string) => {
  if (!message) return "Chưa có tin nhắn";
  if (message.includes("YÊU CẦU ỨNG TUYỂN")) {
    return "📋 Yêu cầu ứng tuyển";
  }
  return message;
};

const systemMessages = [
  {
    id: "welcome",
    title: "Chào mừng đến với WorkShift",
    content:
      "Bạn có thể trao đổi trực tiếp với nhà tuyển dụng từ mỗi tin tuyển dụng phù hợp.",
    time: "Hôm nay",
  },
  {
    id: "profile",
    title: "Gợi ý hoàn thiện hồ sơ",
    content:
      "Hồ sơ có đầy đủ thông tin cá nhân, vị trí mong muốn và lịch rảnh sẽ giúp nhà tuyển dụng phản hồi nhanh hơn.",
    time: "Hệ thống",
  },
];

function Avatar({ user }: { user?: ChatUser }) {
  if (user?.avatarUrl) {
    return (
      <img
        src={user.avatarUrl}
        alt={displayName(user)}
        className="h-10 w-10 rounded-lg object-cover ring-1 ring-slate-200"
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F8EF] text-[#0A4B3E]">
      <UserRound className="h-5 w-5" />
    </div>
  );
}

function getConversationTitle(item: ConversationListItem, myUserId?: string) {
  const participants = item.conversation.participantIds ?? [];
  const other = participants.find((participant) => getUserId(participant) !== myUserId);
  return item.conversation.title || displayName(other ?? participants[0]);
}

function ApplicationFormCard({
  message,
  isEmployer,
  onAction,
  onEdit,
}: {
  message: ChatMessage;
  isEmployer: boolean;
  onAction: (action: "SHORTLIST" | "ACCEPT" | "REJECT") => void;
  onEdit?: (message: ChatMessage) => void;
}) {
  const meta = message.metadata;
  const status = meta?.status || "PENDING";
  const isExpired = status === "EXPIRED";
  const job = meta?.jobSnapshot;
  const selectedShifts = meta?.selectedShifts || [];
  const note = meta?.applicantNote;

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden text-slate-800">
      <div className={`px-4 py-2.5 border-b flex items-center justify-between ${isExpired ? "border-slate-200 bg-slate-100" : "border-[#BDEBD0] bg-[#E8F8EF]"}`}>
        <div className="flex items-center gap-2">
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-white text-xs font-bold ${isExpired ? "bg-slate-400" : "bg-action"}`}>
            📋
          </span>
          <span className={`text-xs font-bold uppercase tracking-wide ${isExpired ? "text-slate-500" : "text-[#0A4B3E]"}`}>
            Đơn ứng tuyển ca làm
          </span>
        </div>
        {status === "PENDING" && (
          <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold border border-amber-200">
            Chờ duyệt
          </span>
        )}
        {status === "ACCEPTED" && (
          <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold border border-emerald-200">
            Đã đồng ý
          </span>
        )}
        {status === "REJECTED" && (
          <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-extrabold border border-rose-200">
            Đã từ chối
          </span>
        )}
        {status === "EXPIRED" && (
          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-extrabold border border-slate-200">
            Đã tự động hủy
          </span>
        )}
      </div>

      <div className="p-4 space-y-3">
        {/* Applicant info for employer or job title for worker */}
        {isEmployer ? (
          <div className="flex items-center gap-2.5 pb-2 border-b border-slate-100">
            <Avatar user={message.senderId} />
            <div>
              <h4 className="font-bold text-slate-900 text-sm">
                {displayName(message.senderId)}
              </h4>
              <p className="text-xs text-slate-500 font-medium">
                Ứng tuyển: {typeof job?.title === "string" ? job.title : "Bài tuyển dụng"}
              </p>
            </div>
          </div>
        ) : (
          job && (
            <div>
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Briefcase className="h-4 w-4 text-[#00B14F]" />
                {typeof job.title === "string" ? job.title : "Bài đăng tuyển dụng"}
              </h4>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs font-medium text-slate-500">
                {job.location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {typeof job.location === "string"
                      ? job.location
                      : typeof job.location === "object"
                      ? job.location.address || [job.location.wardId, job.location.districtId, job.location.provinceId].filter(Boolean).join(", ")
                      : ""}
                  </span>
                )}
              </div>
            </div>
          )
        )}

        <div>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">
            Danh sách ca ứng tuyển ({selectedShifts.length} ca):
          </p>
          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
            {selectedShifts.map((s, idx) => {
              const dateStr = new Date(s.date).toLocaleDateString("vi-VN", {
                weekday: "short",
                day: "2-digit",
                month: "2-digit",
              });

              // Find job position title if available
              const posObj = job?.jobs?.find((j) => j.id === s.jobId);
              const posName = s.positionName || (posObj ? (posObj.title || posObj.positionName) : null);

              return (
                <div
                  key={s.id || idx}
                  className="flex flex-col gap-1 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-slate-800">
                      <Clock className="h-3.5 w-3.5 text-[#00B14F]" />
                      <span>{s.startTime} - {s.endTime}</span>
                      <span className="text-slate-400 font-normal">({dateStr})</span>
                    </div>
                    <span className="font-extrabold text-[#009643]">
                      {new Intl.NumberFormat("vi-VN").format(s.salary)}đ
                    </span>
                  </div>
                  {posName && (
                    <div className="text-[11px] text-slate-500 font-semibold flex items-center gap-1">
                      <Briefcase className="h-3 w-3 text-slate-400" />
                      <span>Bộ phận: {posName}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {note && (
          <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-100 text-xs text-amber-900">
            <span className="font-bold">Ghi chú:</span> {note}
          </div>
        )}

        {status === "PENDING" && (
          <div className="pt-2 flex items-center justify-between gap-2 border-t border-slate-100">
            {!isEmployer && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(message)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" />
                Chỉnh sửa ca
              </button>
            )}

            {isEmployer && (
              <div className="flex items-center gap-2 w-full justify-end">
                <button
                  type="button"
                  onClick={() => onAction("SHORTLIST")}
                  className="px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 text-xs font-bold transition hover:bg-blue-100"
                >
                  Cân nhắc
                </button>
                <button
                  type="button"
                  onClick={() => onAction("REJECT")}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-rose-50 hover:border-rose-300 hover:text-rose-600 text-slate-600 text-xs font-bold transition cursor-pointer"
                >
                  Từ chối
                </button>
                <button
                  type="button"
                  onClick={() => onAction("ACCEPT")}
                  className="px-4 py-1.5 rounded-lg bg-action hover:bg-action-hover text-white text-xs font-bold transition shadow-sm cursor-pointer"
                >
                  Đồng ý tuyển
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function PinnedApplicationBanner({
  message,
  isEmployer,
  onAction,
  onEdit,
}: {
  message: ChatMessage;
  isEmployer: boolean;
  onAction: (action: "SHORTLIST" | "ACCEPT" | "REJECT" | "CANCEL") => void;
  onEdit?: (message: ChatMessage) => void;
}) {
  const meta = message.metadata;
  const selectedShifts = meta?.selectedShifts || [];
  const jobTitle = meta?.jobSnapshot?.title || "Công việc";
  const location = meta?.jobSnapshot?.location;
  const locationText =
    typeof location === "string"
      ? location
      : location?.address ||
        [location?.wardId, location?.districtId, location?.provinceId]
          .filter(Boolean)
          .join(", ");
  const status = meta?.status || "PENDING";
  const isExpired = status === "EXPIRED";
  const statusLabel = {
    PENDING: "Đang chờ duyệt",
    ACCEPTED: "Đã chấp nhận",
    REJECTED: "Đã từ chối",
    CANCELLED: "Đã ngừng ứng tuyển",
    SHORTLISTED: "Đang cân nhắc",
    EXPIRED: "Đã tự động hủy",
  }[status];
  const canEdit = !isEmployer && status === "PENDING";
  const canCancel =
    !isEmployer && (status === "PENDING" || status === "ACCEPTED");

  return (
    <section className={`border-b px-4 py-3 text-slate-800 ${isExpired ? "border-slate-200 bg-slate-100" : "border-emerald-200 bg-emerald-50/70"}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`text-[11px] font-extrabold uppercase tracking-wide ${isExpired ? "text-slate-500" : "text-[#0A4B3E]"}`}>
              Đơn ứng tuyển được ghim
            </span>
            <span className={`rounded-full border bg-white px-2 py-0.5 text-[10px] font-bold ${isExpired ? "border-slate-200 text-slate-500" : "border-emerald-200 text-[#009643]"}`}>
              {statusLabel}
            </span>
          </div>
          <h4 className="mt-1 truncate text-sm font-bold text-slate-950">
            {jobTitle}
          </h4>
          {locationText ? (
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{locationText}</span>
            </p>
          ) : null}
        </div>
        <span className={`shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-bold ring-1 ${isExpired ? "text-slate-500 ring-slate-200" : "text-[#0A4B3E] ring-emerald-200"}`}>
          {selectedShifts.length} ca
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {selectedShifts.slice(0, 4).map((shift) => (
          <span
            key={shift.id}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600"
          >
            {new Date(shift.date).toLocaleDateString("vi-VN", {
              day: "2-digit",
              month: "2-digit",
            })}{" "}
            · {shift.startTime}–{shift.endTime}
          </span>
        ))}
        {selectedShifts.length > 4 ? (
          <span className="px-1 py-1 text-[11px] font-semibold text-slate-500">
            +{selectedShifts.length - 4} ca khác
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        {canEdit && onEdit ? (
          <button
            type="button"
            onClick={() => onEdit(message)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:border-[#00B14F] hover:text-[#009643]"
          >
            Chỉnh sửa ca làm
          </button>
        ) : null}
        {canCancel ? (
          <button
            type="button"
            onClick={() => onAction("CANCEL")}
            className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
          >
            Ngừng ứng tuyển
          </button>
        ) : null}
        {isEmployer && (status === "PENDING" || status === "SHORTLISTED") ? (
          <>
            {status === "PENDING" ? (
              <button
                type="button"
                onClick={() => onAction("SHORTLIST")}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 transition hover:bg-blue-100"
              >
                Cân nhắc
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => onAction("REJECT")}
              className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-600 transition hover:bg-red-50"
            >
              Từ chối
            </button>
            <button
              type="button"
              onClick={() => onAction("ACCEPT")}
              className="rounded-lg bg-action px-3 py-1.5 text-xs font-bold text-white transition hover:bg-action-hover active:bg-[#0A4B3E]"
            >
              Chấp nhận
            </button>
          </>
        ) : null}
      </div>
    </section>
  );
}

export function ChatWidget() {
  const { user, isAuthenticated } = useAuth();
  const { showInfo, showWarning } = useToast();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<ChatTab>("conversations");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingMessage, setEditingMessage] = useState<ChatMessage | null>(null);
  const [editingJob, setEditingJob] = useState<ApplicationJobSnapshot | null>(null);
  const [selectedShiftIds, setSelectedShiftIds] = useState<string[]>([]);
  const [isUpdatingShifts, setIsUpdatingShifts] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const positionedConversationRef = useRef<string | null>(null);
  const previousUnreadTotalRef = useRef<number | null>(null);
  const myUserId = user?.id;

  const selectedConversation = useMemo(
    () =>
      conversations.find((item) => item.conversation._id === selectedId) ??
      null,
    [conversations, selectedId],
  );

  const unreadTotal = conversations.reduce(
    (total, item) => total + (item.myParticipant?.unreadCount ?? 0),
    0,
  );

  const pinnedApplication = useMemo(() => {
    const latestApplication = messages
      .filter(
        (message) =>
          message.type === "APPLICATION_SHARE" &&
          message.metadata?.type === "APPLICATION_FORM",
      )
      .sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime(),
      )[0];

    if (
      latestApplication?.metadata?.status === "CANCELLED" ||
      latestApplication?.metadata?.status === "EXPIRED"
    ) {
      return undefined;
    }

    return latestApplication;
  }, [messages]);

  const isEmployerInConversation =
    selectedConversation?.myParticipant?.role === "EMPLOYER";

  const loadConversations = useCallback(async (preferredId?: string) => {
    setIsLoadingConversations(true);
    setError(null);
    try {
      const data = await chatApi.listConversations();
      setConversations(data);
      const nextSelected =
        preferredId || selectedId || data[0]?.conversation._id || null;
      setSelectedId(nextSelected);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể tải tin nhắn");
    } finally {
      setIsLoadingConversations(false);
    }
  }, [selectedId]);

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as OpenChatEvent).detail;
      setOpen(true);
      setTab("conversations");
      void loadConversations(detail?.conversationId);
    };

    window.addEventListener("workshift:open-chat", handleOpen);
    return () => window.removeEventListener("workshift:open-chat", handleOpen);
  }, [loadConversations]);

  useEffect(() => {
    if (!open || !isAuthenticated) return;
    void loadConversations();
  }, [open, isAuthenticated, loadConversations]);

  useEffect(() => {
    if (!isAuthenticated) {
      previousUnreadTotalRef.current = null;
      setConversations([]);
      return;
    }

    let active = true;

    const syncUnreadMessages = async () => {
      try {
        const data = await chatApi.listConversations();
        if (!active) return;

        const nextUnreadTotal = data.reduce(
          (total, item) => total + (item.myParticipant?.unreadCount ?? 0),
          0,
        );
        const previousUnreadTotal = previousUnreadTotalRef.current;

        setConversations(data);

        if (
          previousUnreadTotal !== null &&
          nextUnreadTotal > previousUnreadTotal
        ) {
          showInfo(
            `Bạn có ${nextUnreadTotal} tin nhắn chưa đọc.`,
            "Tin nhắn mới",
          );
        }

        previousUnreadTotalRef.current = nextUnreadTotal;
      } catch {
        // Giữ nguyên dữ liệu hiện tại nếu lần đồng bộ nền thất bại.
      }
    };

    void syncUnreadMessages();
    const interval = window.setInterval(() => void syncUnreadMessages(), 9000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [isAuthenticated, showInfo]);

  useEffect(() => {
    if (!open || !selectedId || tab !== "conversations") {
      setMessages([]);
      return;
    }

    let active = true;
    const loadMessages = async (silent = false) => {
      if (!silent) setIsLoadingMessages(true);
      try {
        const data = await chatApi.listMessages(selectedId);
        if (!active) return;
        setMessages(data);
        setIsLoadingMessages(false);
        await chatApi.markAsRead(selectedId);
        setConversations((current) => {
          const nextConversations = current.map((item) =>
            item.conversation._id === selectedId && item.myParticipant
              ? {
                  ...item,
                  myParticipant: {
                    ...item.myParticipant,
                    unreadCount: 0,
                  },
                }
              : item,
          );

          previousUnreadTotalRef.current = nextConversations.reduce(
            (total, item) =>
              total + (item.myParticipant?.unreadCount ?? 0),
            0,
          );

          return nextConversations;
        });
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Không thể tải hội thoại");
        setIsLoadingMessages(false);
      }
    };

    void loadMessages();
    const interval = window.setInterval(() => void loadMessages(true), 9000);

    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, [open, selectedId, tab]);

  useLayoutEffect(() => {
    if (!open || !selectedId || isLoadingMessages || messages.length === 0) {
      return;
    }

    const isFirstPosition = positionedConversationRef.current !== selectedId;
    bottomRef.current?.scrollIntoView({
      behavior: isFirstPosition ? "auto" : "smooth",
      block: "end",
    });
    positionedConversationRef.current = selectedId;
  }, [isLoadingMessages, messages.length, open, selectedId]);

  const handleSend = async () => {
    const content = draft.trim();
    if (!selectedId || !content || isSending) return;

    setIsSending(true);
    setError(null);
    try {
      const message = await chatApi.sendMessage(selectedId, content);
      setMessages((current) => [...current, message]);
      setDraft("");
      setConversations((current) =>
        current.map((item) =>
          item.conversation._id === selectedId
            ? {
                ...item,
                conversation: {
                  ...item.conversation,
                  lastMessage: content,
                  lastMessageAt: new Date().toISOString(),
                },
              }
            : item,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể gửi tin nhắn");
    } finally {
      setIsSending(false);
    }
  };

  const handleAction = async (
    messageId: string,
    action: "SHORTLIST" | "ACCEPT" | "REJECT" | "CANCEL",
  ) => {
    if (
      action === "CANCEL" &&
      !window.confirm("Bạn có chắc muốn ngừng ứng tuyển công việc này?")
    ) {
      return;
    }

    setError(null);
    try {
      const updated = await chatApi.handleMessageAction(messageId, action);
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? updated : m))
      );
      const successMessage = {
        ACCEPT: "Đã chấp nhận đơn ứng tuyển.",
        REJECT: "Đã từ chối đơn ứng tuyển.",
        CANCEL: "Đã ngừng ứng tuyển.",
        SHORTLIST: "Đã đưa đơn vào danh sách cân nhắc.",
      }[action];
      showInfo(successMessage, "Đã cập nhật đơn ứng tuyển");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xử lý ứng tuyển");
    }
  };

  const handleEditShifts = (message: ChatMessage) => {
    const meta = message.metadata;
    if (!meta || !meta.jobSnapshot) return;
    setEditingMessage(message);
    setEditingJob(meta.jobSnapshot);
    const existingIds = (meta.selectedShifts || []).map((shift) => shift.id);
    setSelectedShiftIds(existingIds);
  };

  const handleSaveEditedShifts = async () => {
    if (!selectedId || !editingMessage || selectedShiftIds.length === 0) return;
    setIsUpdatingShifts(true);
    try {
      const updated = await chatApi.updateApplicationShifts(
        editingMessage._id,
        selectedShiftIds,
      );
      setMessages((prev) =>
        prev.map((m) => (m._id === editingMessage._id ? updated : m))
      );
      setEditingJob(null);
      setEditingMessage(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể cập nhật ca làm");
    } finally {
      setIsUpdatingShifts(false);
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <section className="flex h-[min(620px,calc(100dvh-7rem))] w-[min(860px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.18)]">
          <aside className="hidden w-[310px] shrink-0 border-r border-slate-200 bg-white sm:block">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div>
                <h2 className="text-base font-bold text-slate-950">Hộp thoại</h2>
                <p className="mt-1 text-xs text-slate-500">Tin nhắn và thông báo</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Ẩn hộp thoại"
              >
                <Minus className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-3">
              <button
                type="button"
                onClick={() => setTab("conversations")}
                className={`h-9 rounded-lg text-sm font-bold transition ${
                  tab === "conversations"
                    ? "bg-[#E8F8EF] text-[#0A4B3E]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                Tin nhắn
              </button>
              <button
                type="button"
                onClick={() => setTab("system")}
                className={`h-9 rounded-lg text-sm font-bold transition ${
                  tab === "system"
                    ? "bg-[#E8F8EF] text-[#0A4B3E]"
                    : "text-slate-500 hover:bg-slate-50"
                }`}
              >
                Hệ thống
              </button>
            </div>

            <div className="h-[calc(100%-116px)] overflow-y-auto">
              {tab === "conversations" ? (
                isLoadingConversations ? (
                  <div className="flex h-28 items-center justify-center text-sm font-semibold text-slate-500">
                    Đang tải tin nhắn...
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-5 text-center">
                    <MessageCircle className="mx-auto h-8 w-8 text-slate-300" />
                    <p className="mt-3 text-sm font-bold text-slate-700">
                      Chưa có cuộc trò chuyện
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">
                      Hãy bấm “Trao đổi” ở tin tuyển dụng để bắt đầu.
                    </p>
                  </div>
                ) : (
                  conversations.map((item) => {
                    const active = item.conversation._id === selectedId;
                    const other = item.conversation.participantIds.find(
                      (participant) => getUserId(participant) !== myUserId,
                    );

                    return (
                      <button
                        key={item.conversation._id}
                        type="button"
                        onClick={() => {
                          setSelectedId(item.conversation._id);
                          setTab("conversations");
                        }}
                        className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition ${
                          active ? "bg-[#E8F8EF]" : "hover:bg-slate-50"
                        }`}
                      >
                        <Avatar user={other} />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-bold text-slate-950">
                              {getConversationTitle(item, myUserId)}
                            </span>
                            {item.myParticipant?.unreadCount ? (
                              <span className="rounded-full bg-action px-2 py-0.5 text-[11px] font-bold text-white">
                                {item.myParticipant.unreadCount}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 line-clamp-1 block text-xs text-slate-500">
                            {formatLastMessagePreview(item.conversation.lastMessage)}
                          </span>
                        </span>
                      </button>
                    );
                  })
                )
              ) : (
                systemMessages.map((message) => (
                  <button
                    key={message.id}
                    type="button"
                    className="flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F8EF] text-[#0A4B3E]">
                      <Bell className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-bold text-slate-950">
                        {message.title}
                      </span>
                      <span className="mt-1 line-clamp-1 block text-xs text-slate-500">
                        {message.content}
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>
          </aside>

          <main className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div className="flex min-w-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 sm:hidden"
                  aria-label="Ẩn hộp thoại"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-slate-950">
                    {tab === "system"
                      ? "Tin hệ thống"
                      : selectedConversation
                        ? getConversationTitle(selectedConversation, myUserId)
                        : "Tin nhắn"}
                  </h3>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    {tab === "system"
                      ? "Thông báo từ WorkShift"
                      : "Trao đổi trực tiếp trong WorkShift"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                aria-label="Đóng hộp thoại"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tab === "system" ? (
              <div className="flex-1 overflow-y-auto bg-slate-50 p-5">
                <div className="space-y-3">
                  {systemMessages.map((message) => (
                    <article
                      key={message.id}
                      className="rounded-lg border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-start gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#E8F8EF] text-[#0A4B3E]">
                          <Bell className="h-5 w-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-3">
                            <h4 className="text-sm font-bold text-slate-950">
                              {message.title}
                            </h4>
                            <span className="text-xs font-medium text-slate-400">
                              {message.time}
                            </span>
                          </div>
                          <p className="mt-2 text-sm leading-6 text-slate-600">
                            {message.content}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            ) : selectedConversation ? (
              <>
                {pinnedApplication ? (
                  <PinnedApplicationBanner
                    message={pinnedApplication}
                    isEmployer={isEmployerInConversation}
                    onAction={(action) =>
                      void handleAction(pinnedApplication._id, action)
                    }
                    onEdit={handleEditShifts}
                  />
                ) : null}
                <div className="flex-1 overflow-y-auto bg-slate-50 p-4 relative">

                  {isLoadingMessages ? (
                    <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">
                      Đang tải hội thoại...
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((message) => {
                        if (message.type === "SYSTEM") {
                          return (
                            <div key={message._id} className="flex justify-center my-3">
                              <span className="bg-slate-100 border border-slate-200 text-slate-500 rounded-full px-3 py-1 text-[11px] font-bold">
                                {message.content}
                              </span>
                            </div>
                          );
                        }

                        const isAppForm = message.type === "APPLICATION_SHARE" && message.metadata?.type === "APPLICATION_FORM";
                        if (isAppForm) {
                          if (message._id === pinnedApplication?._id) {
                            return (
                              <div
                                key={message._id}
                                className="flex justify-center py-2"
                              >
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-bold text-[#0A4B3E]">
                                  Đơn ứng tuyển này đang được ghim ở đầu hội thoại
                                </span>
                              </div>
                            );
                          }

                          return (
                            <div key={message._id} className="w-full max-w-[85%] my-2">
                              <ApplicationFormCard
                                message={message}
                                isEmployer={isEmployerInConversation}
                                onAction={(action) =>
                                  void handleAction(message._id, action)
                                }
                                onEdit={handleEditShifts}
                              />
                            </div>
                          );
                        }

                        const mine = getUserId(message.senderId) === myUserId;
                        return (
                          <div
                            key={message._id}
                            className={`flex ${mine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-lg px-4 py-2.5 text-sm shadow-sm ${
                                mine
                                  ? "bg-action text-white"
                                  : "border border-slate-200 bg-white text-slate-800"
                              }`}
                            >
                              {message.type !== "TEXT" ? (
                                <p
                                  className={`mb-1 text-xs font-bold ${
                                    mine ? "text-white/80" : "text-[#009643]"
                                  }`}
                                >
                                  Thông tin tuyển dụng
                                </p>
                              ) : null}
                              <p className="whitespace-pre-wrap leading-6">
                                {message.content}
                              </p>
                              <p
                                className={`mt-1 text-[11px] ${
                                  mine ? "text-white/75" : "text-slate-400"
                                }`}
                              >
                                {formatTime(message.createdAt)}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={bottomRef} />
                    </div>
                  )}
                </div>

                <div className="border-t border-slate-100 p-4">
                  {error ? (
                    <p className="mb-2 text-sm font-semibold text-red-600">{error}</p>
                  ) : null}
                  <div className="flex gap-2">
                    <textarea
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey) {
                          event.preventDefault();
                          void handleSend();
                        }
                      }}
                      placeholder="Nhập tin nhắn..."
                      className="min-h-11 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none transition placeholder:text-slate-400 focus:border-[#00B14F] focus:ring-2 focus:ring-[#00B14F]/15"
                    />
                    <button
                      type="button"
                      disabled={!draft.trim() || isSending}
                      onClick={() => void handleSend()}
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-action text-white transition hover:bg-action-hover active:bg-[#0A4B3E] disabled:bg-slate-200 disabled:text-slate-400"
                      aria-label="Gửi tin nhắn"
                    >
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center bg-slate-50 p-8 text-center">
                <MessageCircle className="h-10 w-10 text-slate-300" />
                <h3 className="mt-4 text-lg font-bold text-slate-950">
                  Chọn một cuộc trò chuyện
                </h3>
                <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
                  Các trao đổi với nhà tuyển dụng sẽ xuất hiện tại đây.
                </p>
              </div>
            )}
          </main>
        </section>
      ) : (
        <div className="flex flex-col gap-3 items-end">
          {user?.onboarding?.profileType === "EMPLOYER" && (
            <button
              type="button"
              onClick={() => {
                window.location.href = "/employer/job-postings/new";
              }}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#EAF8F0] text-[#00B14F] border border-[#BDEBD0] shadow-[0_8px_24px_rgba(0,177,79,0.15)] hover:bg-[#BDEBD0] active:bg-[#EAF8F0] transition-all cursor-pointer hover:scale-105"
              title="Đăng tuyển nhanh"
            >
              <Plus className="h-5 w-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setOpen(true);
              setTab("conversations");
            }}
            className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-action text-white shadow-[0_12px_32px_rgba(0,177,79,0.35)] transition hover:bg-action-hover active:bg-[#0A4B3E]"
            aria-label="Mở hộp thoại"
          >
            <MessageCircle className="h-6 w-6" />
            {unreadTotal > 0 ? (
              <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-xs font-bold text-white">
                {unreadTotal}
              </span>
            ) : null}
          </button>
        </div>
      )}

      {editingJob && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-4xl rounded-xl bg-white p-6 shadow-2xl border border-slate-200 overflow-y-auto max-h-[85vh] text-slate-800">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">Chỉnh sửa ca làm việc ứng tuyển</h3>
                <p className="text-xs font-semibold text-slate-500 mt-0.5">{editingJob.title}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingJob(null);
                  setEditingMessage(null);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              {(() => {
                const shifts = editingJob.shiftDates || [];
                const jobsList = editingJob.jobs && editingJob.jobs.length > 0
                  ? editingJob.jobs
                  : [{ id: editingJob.id, title: editingJob.title, positionName: editingJob.title }];

                const uniqueDates = Array.from(
                  new Set(shifts.map((shift) => shift.date.split("T")[0]))
                ).sort();

                const formatDateHeader = (dateStr: string) => {
                  const date = new Date(dateStr);
                  const day = String(date.getDate()).padStart(2, "0");
                  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
                  return `${day}-${months[date.getMonth()]}`;
                };

                const dayName = (dateStr: string) => {
                  const datePart = dateStr.slice(0, 10);
                  const names = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
                  return names[new Date(`${datePart}T00:00:00`).getDay()];
                };

                const formatSalary = (amount: number) => {
                  if (!amount) return "Đang cập nhật";
                  return `${new Intl.NumberFormat("vi-VN").format(amount)}đ`;
                };

                const isMultiple = jobsList.length > 1;

                const positionRows = jobsList.map((job) => {
                  const jobShifts = shifts.filter(
                    (shift) => shift.jobId === job.id || !shift.jobId,
                  );
                  const shiftGroups: Record<string, ApplicationShift[]> = {};

                  jobShifts.forEach((shift) => {
                    const timeKey = `${shift.startTime} - ${shift.endTime}`;
                    if (!shiftGroups[timeKey]) {
                      shiftGroups[timeKey] = [];
                    }
                    shiftGroups[timeKey].push(shift);
                  });

                  const salaryVal = jobShifts[0]?.salary || 0;

                  return {
                    jobId: job.id,
                    positionName: job.title || job.positionName,
                    salary: formatSalary(salaryVal),
                    shifts: Object.entries(shiftGroups).map(([time, datesList]) => ({
                      time,
                      datesList,
                    })),
                  };
                }).filter((position) => position.shifts.length > 0);

                const toggleShiftSelection = (shift: ApplicationShift) => {
                  const isSelected = selectedShiftIds.includes(shift.id);
                  if (isSelected) {
                    setSelectedShiftIds((prev) =>
                      prev.filter((id) => id !== shift.id),
                    );
                    return;
                  }

                  const remaining =
                    shift.totalSlots -
                    shift.assignedCount -
                    (shift.reservedCount ?? 0);
                  if (!shift.isOpen || remaining <= 0) {
                    showWarning(
                      "Ca làm việc này hiện không còn nhận ứng viên.",
                      "Không thể chọn ca",
                    );
                    return;
                  }

                  const targetDateStr = shift.date.split("T")[0];
                  for (const curId of selectedShiftIds) {
                    const curShift = shifts.find(
                      (currentShift) => currentShift.id === curId,
                    );
                    if (curShift) {
                      const curDateStr = curShift.date.split("T")[0];
                      if (curDateStr === targetDateStr) {
                        showWarning("Mỗi ngày bạn chỉ được đăng ký tối đa 1 ca làm việc!", "Đăng ký ca trùng ngày");
                        return;
                      }
                    }
                  }

                  setSelectedShiftIds((prev) => [...prev, shift.id]);
                };

                if (shifts.length === 0) {
                  return (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-8 text-center">
                      <Clock className="mx-auto h-8 w-8 text-slate-300" />
                      <p className="mt-3 text-sm font-bold text-slate-700">
                        Chưa có chi tiết ca làm
                      </p>
                      <p className="mt-1 text-xs leading-5 text-slate-500">
                        Dữ liệu ca làm chưa được tải. Vui lòng đóng popup và mở lại sau.
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                    <p className="text-xs font-extrabold text-slate-500 mb-3 uppercase tracking-wide">
                      Chọn các ca muốn ứng tuyển (Tối đa 1 ca / ngày):
                    </p>

                    {isMultiple ? (
                      <div className="w-full overflow-hidden rounded-lg border border-slate-300 bg-white">
                        <div className="overflow-x-auto">
                          <table className="w-full border-collapse text-left">
                            <thead>
                              <tr className="bg-slate-700 text-white">
                                <th className="px-4 py-2.5 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[120px]">
                                  Bộ phận
                                </th>
                                <th className="px-3 py-2.5 text-center text-xs font-bold border-r border-slate-600 whitespace-nowrap min-w-[100px]">
                                  Ca
                                </th>
                                {uniqueDates.map((dateStr) => (
                                  <th
                                    key={dateStr}
                                    className="px-2 py-2 text-center border-r border-slate-600 whitespace-nowrap min-w-[65px]"
                                  >
                                    <p className="text-[10px] font-bold opacity-60">{dayName(dateStr)}</p>
                                    <p className="text-xs font-bold">{formatDateHeader(dateStr)}</p>
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {positionRows.map((posRow) =>
                                posRow.shifts.map((shiftRow, shiftIdx) => (
                                  <tr
                                    key={`${posRow.jobId}-${shiftRow.time}`}
                                    className="border-b border-slate-200 hover:bg-slate-50/80 transition-colors"
                                  >
                                    {shiftIdx === 0 && (
                                      <td
                                        rowSpan={posRow.shifts.length}
                                        className="px-3 py-3 font-bold text-[#0A4B3E] text-xs align-middle border-r border-slate-200 bg-emerald-50/30 text-center"
                                      >
                                        <div>{posRow.positionName}</div>
                                        <div className="text-[11px] font-bold text-[#009643] mt-0.5">
                                          {posRow.salary}
                                        </div>
                                      </td>
                                    )}
                                    <td className="px-3 py-2 text-xs font-bold text-slate-700 border-r border-slate-200 bg-white text-center whitespace-nowrap">
                                      {shiftRow.time}
                                    </td>
                                    {uniqueDates.map((dateStr) => {
                                      const matchedShifts = shiftRow.datesList.filter(
                                        (shift) => shift.date.split("T")[0] === dateStr
                                      );

                                      return (
                                        <td
                                          key={dateStr}
                                          className="p-1 border-r border-slate-200 text-center align-middle bg-white"
                                        >
                                          <div className="flex flex-col gap-1 items-center justify-center">
                                            {matchedShifts.map((m) => {
                                              const isSelected = selectedShiftIds.includes(m.id);
                                              const remaining = Math.max(0, m.totalSlots - m.assignedCount);
                                              let bgClass = "bg-slate-50 border-slate-200 text-slate-600";
                                              let label = "";

                                              if (m.genderRequirement === "MALE") {
                                                bgClass = "bg-blue-50 border-blue-200 text-blue-600";
                                                label = " Nam";
                                              } else if (m.genderRequirement === "FEMALE") {
                                                bgClass = "bg-rose-50 border-rose-200 text-rose-600";
                                                label = " Nữ";
                                              }

                                              if (remaining === 0) {
                                                bgClass = "bg-[#EAF8F0] border-[#BDEBD0] text-[#009643]";
                                              }

                                              return (
                                                <button
                                                  key={m.id}
                                                  type="button"
                                                  onClick={() => toggleShiftSelection(m)}
                                                  className={`w-full py-1.5 px-2 rounded-lg border text-center transition-all duration-150 cursor-pointer select-none active:scale-95 flex items-center justify-center gap-1.5 text-xs font-extrabold ${
                                                    isSelected
                                                      ? "bg-action text-white border-[#00B14F] ring-2 ring-[#00B14F]/30 shadow-sm"
                                                      : `${bgClass} hover:border-[#00B14F] hover:bg-slate-100`
                                                  }`}
                                                  title={m.genderRequirement === "MALE" ? "Nam" : m.genderRequirement === "FEMALE" ? "Nữ" : "Chung"}
                                                >
                                                  <span>{remaining}{label}</span>
                                                </button>
                                              );
                                            })}
                                            {matchedShifts.length === 0 && <span className="text-slate-300 text-xs select-none">—</span>}
                                          </div>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {shifts.map((s) => {
                          const isSelected = selectedShiftIds.includes(s.id);
                          const remaining = Math.max(0, s.totalSlots - s.assignedCount);
                          let bgClass = "bg-slate-50 border-slate-200 text-slate-600";
                          let label = "";

                          if (s.genderRequirement === "MALE") {
                            bgClass = "bg-blue-50 border-blue-200 text-blue-600";
                            label = " Nam";
                          } else if (s.genderRequirement === "FEMALE") {
                            bgClass = "bg-rose-50 border-rose-200 text-rose-600";
                            label = " Nữ";
                          }

                          if (remaining === 0) {
                            bgClass = "bg-[#EAF8F0] border-[#BDEBD0] text-[#009643]";
                          }

                          const dateStr = new Date(s.date).toLocaleDateString("vi-VN", {
                            day: "2-digit",
                            month: "2-digit",
                          });

                          return (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => toggleShiftSelection(s)}
                              className={`flex flex-col items-start p-2.5 rounded-xl border text-left transition-all duration-200 cursor-pointer min-w-[130px] flex-1 active:scale-95 ${
                                isSelected
                                  ? "bg-action/10 border-[#00B14F] ring-2 ring-[#00B14F]/20 text-[#0A4B3E]"
                                  : "bg-white border-slate-200 hover:border-[#00B14F]"
                              }`}
                            >
                              <div className="flex items-center justify-between w-full gap-1">
                                <span className="text-xs font-bold text-slate-800">{s.startTime} - {s.endTime}</span>
                                {isSelected && (
                                  <span className="w-2 h-2 rounded-full bg-action" />
                                )}
                              </div>
                              <span className="text-[10px] text-slate-500 font-medium mt-0.5">Ngày {dateStr}</span>
                              <div className="mt-1 flex items-center justify-between w-full gap-2">
                                <span className={`inline-flex px-1 py-0.5 rounded border text-[9px] font-extrabold ${bgClass}`}>
                                  {remaining}{label}
                                </span>
                                <span className="text-[10px] font-extrabold text-[#009643]">
                                  {formatSalary(s.salary)}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-4 mt-4">
              <span className="text-xs text-slate-500 font-medium">
                Đã chọn <strong className="text-[#00B14F]">{selectedShiftIds.length}</strong> ca làm việc
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingJob(null);
                    setEditingMessage(null);
                  }}
                  className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold transition cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={selectedShiftIds.length === 0 || isUpdatingShifts}
                  onClick={() => void handleSaveEditedShifts()}
                  className="px-5 py-2 rounded-lg bg-action hover:bg-action-hover text-white text-xs font-bold transition shadow-sm disabled:opacity-50 cursor-pointer flex items-center gap-1.5"
                >
                  {isUpdatingShifts ? "Đang lưu..." : (
                    <>
                      <Check className="h-4 w-4" />
                      Lưu ca đã chọn
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
