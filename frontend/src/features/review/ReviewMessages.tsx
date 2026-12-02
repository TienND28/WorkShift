import { useState } from "react";
import { useReview, type ReviewMessage } from "./review-context";

export function ReviewMessages({
  applicationId,
  sender,
}: {
  applicationId: string;
  sender: ReviewMessage["sender"];
}) {
  const { messages, setMessages } = useReview();
  const [draft, setDraft] = useState("");

  return (
    <div className="mt-5 space-y-3">
      {!messages[applicationId]?.length && (
        <p className="review-muted">Chưa có tin nhắn.</p>
      )}
      <ul className="space-y-2" aria-label="Nội dung trao đổi">
        {(messages[applicationId] ?? []).map((message) => (
          <li
            key={message.id}
            className={
              "w-fit max-w-full break-words rounded-lg p-3 text-sm " +
              (message.sender === sender
                ? "ml-auto bg-emerald-100"
                : "bg-[#eff4f1]")
            }
          >
            <span className="sr-only">
              {message.sender === "worker"
                ? "Người lao động: "
                : "Nhà tuyển dụng: "}
            </span>
            {message.content}
          </li>
        ))}
      </ul>
      <form
        className="flex flex-wrap gap-2 sm:flex-nowrap"
        onSubmit={(event) => {
          event.preventDefault();
          const content = draft.trim();
          if (!content) return;
          const message = { id: crypto.randomUUID(), sender, content };
          setMessages((items) => ({
            ...items,
            [applicationId]: [...(items[applicationId] ?? []), message],
          }));
          setDraft("");
        }}
      >
        <input
          className="review-field"
          aria-label="Nội dung tin nhắn"
          placeholder="Nhập tin nhắn…"
          value={draft}
          maxLength={1000}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button className="review-button" disabled={!draft.trim()}>
          Gửi
        </button>
      </form>
    </div>
  );
}
