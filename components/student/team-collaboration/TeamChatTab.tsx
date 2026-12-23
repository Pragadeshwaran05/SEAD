"use client";

import { useEffect, useRef, useState } from "react";
import {
  FileText,
  MessageCircle,
  Paperclip,
  Reply,
  Send,
  Users,
  X,
} from "lucide-react";
import type {
  SelectedTeamWorkspace,
  TeamMessageItem,
  TeamSummary,
} from "@/lib/team-types";
import {
  formatActivityTime,
  getInitials,
} from "@/components/student/team-collaboration/team-ui-utils";

interface TeamChatTabProps {
  teams: TeamSummary[];
  workspace: SelectedTeamWorkspace;
  currentUserId: string;
  onSelectTeam: (teamId: string) => void;
  onWorkspaceUpdated: (workspace: SelectedTeamWorkspace) => void;
}

export default function TeamChatTab({
  teams,
  workspace,
  currentUserId,
  onSelectTeam,
  onWorkspaceUpdated,
}: TeamChatTabProps) {
  const [content, setContent] = useState("");
  const [replyTo, setReplyTo] = useState<TeamMessageItem | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string>("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Mark messages read & poll periodically for near-real-time updates
  useEffect(() => {
    let active = true;
    const teamId = workspace.team.id;

    async function syncMessages() {
      try {
        const res = await fetch(`/api/student/teams/${teamId}/messages`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (active && res.ok && json.success && json.workspace) {
          onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
        }
      } catch {}
    }

    void syncMessages();
    const interval = setInterval(() => {
      void syncMessages();
    }, 10000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [workspace.team.id, onWorkspaceUpdated]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [workspace.messages.length]);

  async function handleSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!content.trim() && !selectedDocId) return;
    setError(null);
    setSending(true);
    try {
      const res = await fetch(
        `/api/student/teams/${workspace.team.id}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            content,
            replyToMessageId: replyTo?.id ?? null,
            sharedDocumentId: selectedDocId || null,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.success || !json.workspace) {
        setError(json.message || "Unable to send message.");
        return;
      }
      onWorkspaceUpdated(json.workspace as SelectedTeamWorkspace);
      setContent("");
      setReplyTo(null);
      setSelectedDocId("");
    } catch {
      setError("Network error while sending message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
      {/* Left Conversation List */}
      <aside className="rounded-2xl border border-[#DCE5E2] bg-white p-4 shadow-sm">
        <h2 className="text-sm font-extrabold text-[#202B2F]">
          Team Conversations
        </h2>
        <ul className="mt-3 space-y-2">
          {teams.map((t) => {
            const active = t.id === workspace.team.id;
            return (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => onSelectTeam(t.id)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                    active
                      ? "bg-[#E4EFEC] text-[#087F83] ring-1 ring-[#087F83]/30"
                      : "hover:bg-[#F8F6F0]"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#087F83] text-white">
                      <Users size={15} />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold text-[#202B2F]">
                        {t.name}
                      </p>
                      <p className="truncate text-[11px] text-[#536166]">
                        {t.memberCount} members
                      </p>
                    </div>
                  </div>
                  {t.unreadChatCount > 0 && !active && (
                    <span className="rounded-full bg-[#E5A52E] px-2 py-0.5 text-[10px] font-bold text-[#202B2F]">
                      {t.unreadChatCount}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      {/* Main Chat Feed */}
      <section className="flex h-[580px] flex-col overflow-hidden rounded-2xl border border-[#DCE5E2] bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-[#EDF2F0] px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold text-[#202B2F]">
              {workspace.team.name} – Team Chat
            </h2>
            <p className="text-xs text-[#536166]">
              Private encrypted workspace for {workspace.members.length}{" "}
              authorized members
            </p>
          </div>
          <span className="rounded-full bg-[#E4EFEC] px-3 py-1 text-xs font-bold text-[#087F83]">
            {workspace.messages.length} messages
          </span>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8F6F0]/50 p-5">
          {workspace.messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageCircle size={28} className="text-[#087F83]" />
              <p className="mt-3 text-sm font-bold text-[#202B2F]">
                No messages yet
              </p>
              <p className="mt-1 max-w-xs text-xs text-[#536166]">
                Start coordinating with your teammates or share a team document
                below.
              </p>
            </div>
          ) : (
            workspace.messages.map((msg) => {
              const isMine = msg.senderId === currentUserId;
              return (
                <div
                  key={msg.id}
                  className={`flex gap-3 ${
                    isMine ? "flex-row-reverse" : "flex-row"
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isMine
                        ? "bg-[#202B2F] text-white"
                        : "bg-[#087F83] text-white"
                    }`}
                  >
                    {getInitials(msg.senderName)}
                  </div>

                  <div
                    className={`max-w-[78%] rounded-2xl px-4 py-3 shadow-xs ${
                      isMine
                        ? "bg-[#087F83] text-white"
                        : "border border-[#DCE5E2] bg-white text-[#202B2F]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3 text-[11px]">
                      <span className="font-extrabold">
                        {msg.senderName}{" "}
                        <span
                          className={`font-normal ${
                            isMine ? "text-[#E4EFEC]" : "text-[#536166]"
                          }`}
                        >
                          • {msg.senderRole}
                        </span>
                      </span>
                      <span
                        className={isMine ? "text-[#E4EFEC]" : "text-[#536166]"}
                      >
                        {formatActivityTime(msg.createdAt)}
                      </span>
                    </div>

                    {msg.replyToPreview && (
                      <div
                        className={`mt-1.5 rounded-lg border-l-2 px-2.5 py-1 text-[11px] ${
                          isMine
                            ? "border-[#E5A52E] bg-[#06676A] text-[#E4EFEC]"
                            : "border-[#087F83] bg-[#F8F6F0] text-[#536166]"
                        }`}
                      >
                        {msg.replyToPreview}
                      </div>
                    )}

                    {msg.content && (
                      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    )}

                    {msg.attachment && (
                      <a
                        href={`/api/student/teams/${workspace.team.id}/documents/${msg.attachment.fileId}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`mt-2 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold ${
                          isMine
                            ? "bg-white/15 text-white hover:bg-white/25"
                            : "bg-[#E4EFEC] text-[#087F83] hover:bg-[#D2EAE6]"
                        }`}
                      >
                        <FileText size={14} />
                        <span>{msg.attachment.fileName}</span>
                      </a>
                    )}

                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={() => setReplyTo(msg)}
                        className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                          isMine
                            ? "text-[#E4EFEC] hover:text-white"
                            : "text-[#536166] hover:text-[#087F83]"
                        }`}
                      >
                        <Reply size={11} />
                        <span>Reply</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="border-t border-[#EDF2F0] bg-white p-4"
        >
          {replyTo && (
            <div className="mb-2 flex items-center justify-between rounded-lg bg-[#E4EFEC] px-3 py-1.5 text-xs text-[#202B2F]">
              <span className="truncate">
                Replying to <strong>{replyTo.senderName}</strong>:{" "}
                {replyTo.content.slice(0, 60)}
              </span>
              <button
                type="button"
                onClick={() => setReplyTo(null)}
                aria-label="Cancel reply"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {error && (
            <p role="alert" className="mb-2 text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              type="text"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`Message ${workspace.team.name}...`}
              className="flex-1 rounded-xl border border-[#DCE5E2] bg-[#FFFEFA] px-3.5 py-2.5 text-sm outline-none focus:border-[#087F83]"
            />

            {workspace.documents.length > 0 && (
              <div className="flex items-center gap-1.5">
                <Paperclip size={15} className="shrink-0 text-[#536166]" />
                <select
                  aria-label="Attach shared document"
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="max-w-[180px] rounded-xl border border-[#DCE5E2] bg-white px-2.5 py-2 text-xs text-[#202B2F] outline-none focus:border-[#087F83]"
                >
                  <option value="">Attach shared doc</option>
                  {workspace.documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={sending || (!content.trim() && !selectedDocId)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#087F83] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#06676A] disabled:opacity-50"
            >
              <Send size={14} />
              <span>{sending ? "Sending..." : "Send"}</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
