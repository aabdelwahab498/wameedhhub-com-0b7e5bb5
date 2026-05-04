import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Send, Image as ImageIcon, ShieldAlert, Lock } from "lucide-react";

type Message = {
  id: string;
  session_id: string;
  sender_user_id: string | null;
  sender_role: "student" | "instructor" | "admin" | "system";
  body: string;
  status: "sent" | "blocked" | "masked";
  attachment_url: string | null;
  attachment_mime: string | null;
  created_at: string;
};

interface Props {
  sessionId: string;
  currentUserId: string;
  watermarkLabel: string; // e.g. user email + date
  readOnly?: boolean; // admin viewing
  allowAttachments?: boolean;
}

export function ChatWindow({ sessionId, currentUserId, watermarkLabel, readOnly = false, allowAttachments = true }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });
      if (!cancelled && data) setMessages(data as Message[]);
    })();

    const channel = supabase
      .channel(`chat:${sessionId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chat_messages", filter: `session_id=eq.${sessionId}` }, (payload) => {
        setMessages((prev) => [...prev, payload.new as Message]);
      })
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [sessionId]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length]);

  // Disable copy / context menu / selection for security
  useEffect(() => {
    if (readOnly) return;
    const block = (e: Event) => e.preventDefault();
    const node = document.getElementById(`chat-window-${sessionId}`);
    node?.addEventListener("contextmenu", block);
    node?.addEventListener("copy", block);
    node?.addEventListener("cut", block);
    return () => {
      node?.removeEventListener("contextmenu", block);
      node?.removeEventListener("copy", block);
      node?.removeEventListener("cut", block);
    };
  }, [sessionId, readOnly]);

  const send = async () => {
    if (!input.trim() && !fileInputRef.current?.files?.length) return;
    setSending(true);
    try {
      let attachment_url: string | null = null;
      let attachment_mime: string | null = null;
      const file = fileInputRef.current?.files?.[0];
      if (file) {
        if (!file.type.startsWith("image/")) {
          toast.error("الصور فقط مسموحة");
          setSending(false);
          return;
        }
        if (file.size > 5 * 1024 * 1024) {
          toast.error("الحد الأقصى 5MB");
          setSending(false);
          return;
        }
        setUploading(true);
        const path = `${sessionId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;
        const { error: upErr } = await supabase.storage.from("chat-attachments").upload(path, file, { contentType: file.type });
        setUploading(false);
        if (upErr) throw upErr;
        const { data: signed } = await supabase.storage.from("chat-attachments").createSignedUrl(path, 60 * 60 * 24 * 7);
        attachment_url = signed?.signedUrl || null;
        attachment_mime = file.type;
      }

      const { data, error } = await supabase.functions.invoke("send-chat-message", {
        body: { session_id: sessionId, body: input.trim(), attachment_url, attachment_mime },
      });
      if (error) {
        const msg = (data as { message?: string })?.message || "تعذّر الإرسال";
        toast.error(msg);
      } else {
        setInput("");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    } catch (e) {
      toast.error(String((e as Error).message || e));
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      id={`chat-window-${sessionId}`}
      className="relative flex flex-col h-[70vh] border rounded-xl overflow-hidden bg-card select-none"
      style={{ userSelect: readOnly ? "auto" : "none" }}
    >
      {/* Watermark overlay */}
      <div
        className="pointer-events-none absolute inset-0 z-10 opacity-[0.06] flex items-center justify-center overflow-hidden"
        aria-hidden
      >
        <div
          className="text-foreground font-bold whitespace-nowrap"
          style={{
            transform: "rotate(-30deg)",
            fontSize: "2rem",
            lineHeight: "5rem",
            backgroundImage: `repeating-linear-gradient(0deg, transparent 0 60px, currentColor 60px 61px)`,
            width: "200%",
            textAlign: "center",
          }}
        >
          {Array(20).fill(watermarkLabel).join("   •   ")}
        </div>
      </div>

      <div className="px-4 py-2 border-b bg-muted/30 text-xs flex items-center gap-2 text-muted-foreground">
        <Lock className="h-3 w-3" />
        رسائل آمنة عبر المنصة. أي محاولة لمشاركة رقم/إيميل/رابط خارجي سيتم حظرها.
      </div>

      <ScrollArea className="flex-1" ref={scrollRef as never}>
        <div className="p-4 space-y-3 relative z-20">
          {messages.map((m) => {
            const isMine = m.sender_user_id === currentUserId;
            return (
              <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                    m.status === "blocked"
                      ? "bg-destructive/10 border border-destructive/30 text-destructive"
                      : isMine
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted"
                  }`}
                >
                  {m.status === "blocked" && (
                    <div className="flex items-center gap-1 text-xs font-semibold mb-1">
                      <ShieldAlert className="h-3 w-3" /> رسالة محظورة
                    </div>
                  )}
                  {m.attachment_url && m.attachment_mime?.startsWith("image/") && (
                    <img
                      src={m.attachment_url}
                      alt="attachment"
                      className="rounded-lg mb-1 max-h-60 object-contain"
                      draggable={false}
                    />
                  )}
                  <div className="whitespace-pre-wrap break-words">{m.body}</div>
                  <div className="text-[10px] opacity-60 mt-1">
                    {new Date(m.created_at).toLocaleString()} · {m.sender_role}
                  </div>
                </div>
              </div>
            );
          })}
          {messages.length === 0 && (
            <div className="text-center text-sm text-muted-foreground py-10">لا توجد رسائل بعد</div>
          )}
        </div>
      </ScrollArea>

      {!readOnly && (
        <div className="border-t p-3 space-y-2 relative z-20 bg-background">
          <div className="flex gap-2">
            <Textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="اكتب رسالة..."
              className="min-h-[60px] resize-none"
              maxLength={4000}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) send();
              }}
            />
            <div className="flex flex-col gap-2">
              {allowAttachments && (
                <>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={() => {
                      if (fileInputRef.current?.files?.[0]) {
                        toast.success(fileInputRef.current.files[0].name);
                      }
                    }}
                  />
                  <Button variant="outline" size="icon" onClick={() => fileInputRef.current?.click()} disabled={sending}>
                    <ImageIcon className="h-4 w-4" />
                  </Button>
                </>
              )}
              <Button onClick={send} disabled={sending || uploading} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
          {uploading && <Badge variant="secondary">جاري رفع الصورة...</Badge>}
        </div>
      )}
    </div>
  );
}
