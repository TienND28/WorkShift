import { useEffect, useMemo, useRef, useState } from "react";
import {
  Bell,
  ChevronLeft,
  MessageCircle,
  Minus,
  Plus,
  Send,
  UserRound,
  X,
} from "lucide-react";
import {
  chatApi,
  type ChatMessage,
  type ChatUser,
  type ConversationListItem,
} from "@/lib/api/chat.api";
import { useAuth } from "@/hooks/useAuth";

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

export function ChatWidget() {
  const { user, isAuthenticated } = useAuth();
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
  const bottomRef = useRef<HTMLDivElement | null>(null);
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

  const loadConversations = async (preferredId?: string) => {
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
  };

  useEffect(() => {
    const handleOpen = (event: Event) => {
      const detail = (event as OpenChatEvent).detail;
      setOpen(true);
      setTab("conversations");
      void loadConversations(detail?.conversationId);
    };

    window.addEventListener("workshift:open-chat", handleOpen);
    return () => window.removeEventListener("workshift:open-chat", handleOpen);
  }, [selectedId]);

  useEffect(() => {
    if (!open || !isAuthenticated) return;
    void loadConversations();
  }, [open, isAuthenticated]);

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

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, open]);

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
                              <span className="rounded-full bg-[#00B14F] px-2 py-0.5 text-[11px] font-bold text-white">
                                {item.myParticipant.unreadCount}
                              </span>
                            ) : null}
                          </span>
                          <span className="mt-1 line-clamp-1 block text-xs text-slate-500">
                            {item.conversation.lastMessage || "Bắt đầu cuộc trò chuyện"}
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
                <div className="flex-1 overflow-y-auto bg-slate-50 p-4">
                  {isLoadingMessages ? (
                    <div className="flex h-full items-center justify-center text-sm font-semibold text-slate-500">
                      Đang tải hội thoại...
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {messages.map((message) => {
                        const mine = getUserId(message.senderId) === myUserId;
                        return (
                          <div
                            key={message._id}
                            className={`flex ${mine ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-lg px-4 py-2.5 text-sm shadow-sm ${
                                mine
                                  ? "bg-[#00B14F] text-white"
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
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#00B14F] text-white transition hover:bg-[#009643] active:bg-[#0A4B3E] disabled:bg-slate-200 disabled:text-slate-400"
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
            className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#00B14F] text-white shadow-[0_12px_32px_rgba(0,177,79,0.35)] transition hover:bg-[#009643] active:bg-[#0A4B3E]"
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
    </div>
  );
}
