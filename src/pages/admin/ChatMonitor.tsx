import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ShieldAlert } from "lucide-react";

type SessionRow = {
  id: string;
  course_id: string;
  instructor_id: string;
  student_user_id: string;
  last_message_at: string | null;
  status: string;
  flagged: boolean;
  blocked_count: number;
  course?: { title: string } | null;
  instructor?: { display_name: string } | null;
};

type AuditRow = {
  id: string;
  session_id: string;
  sender_role: string;
  original_body: string;
  matched_patterns: string[];
  reason: string;
  created_at: string;
};

export default function AdminChatMonitor() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [userId, setUserId] = useState<string>("");
  const [filter, setFilter] = useState<"all" | "flagged">("flagged");

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (u.user) setUserId(u.user.id);
    })();
  }, []);

  useEffect(() => {
    (async () => {
      let query = supabase
        .from("chat_sessions")
        .select("id, course_id, instructor_id, student_user_id, last_message_at, status, flagged, blocked_count, courses(title_ar, title_en), instructors(full_name)")
        .order("last_message_at", { ascending: false, nullsFirst: false })
        .limit(100);
      if (filter === "flagged") query = query.eq("flagged", true);
      const { data } = await query;
      const mapped: SessionRow[] = (data || []).map((r: any) => ({
        ...r,
        course: r.courses ? { title: r.courses.title_ar || r.courses.title_en } : null,
        instructor: r.instructors ? { display_name: r.instructors.full_name } : null,
      }));
      setSessions(mapped);
    })();
  }, [filter]);

  useEffect(() => {
    if (!activeId) return;
    (async () => {
      const { data } = await supabase
        .from("chat_audit_log")
        .select("*")
        .eq("session_id", activeId)
        .order("created_at", { ascending: false });
      setAudits((data as AuditRow[]) || []);
    })();
  }, [activeId]);

  const suspend = async (id: string) => {
    await supabase.from("chat_sessions").update({ status: "suspended" }).eq("id", id);
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, status: "suspended" } : s)));
  };

  return (
    <AdminLayout title="مراقبة المحادثات" description="مراقبة جلسات الشات بين الطلاب والمدربين">
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <div className="flex gap-2">
            <Button variant={filter === "flagged" ? "default" : "outline"} size="sm" onClick={() => setFilter("flagged")}>
              المُعلَّمة فقط
            </Button>
            <Button variant={filter === "all" ? "default" : "outline"} size="sm" onClick={() => setFilter("all")}>
              الكل
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <Card className="lg:col-span-1">
            <CardHeader><CardTitle className="text-base">الجلسات ({sessions.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 max-h-[75vh] overflow-y-auto">
              {sessions.map((s) => (
                <Button
                  key={s.id}
                  variant={activeId === s.id ? "default" : "outline"}
                  className="w-full justify-start text-start h-auto py-2"
                  onClick={() => setActiveId(s.id)}
                >
                  <div className="flex flex-col items-start gap-1 w-full">
                    <span className="font-semibold text-sm">{s.course?.title}</span>
                    <span className="text-xs opacity-70">{s.instructor?.display_name}</span>
                    <div className="flex gap-1 flex-wrap">
                      {s.flagged && <Badge variant="destructive" className="text-[10px]"><ShieldAlert className="h-3 w-3 me-1" />مُعلَّمة</Badge>}
                      {s.blocked_count > 0 && <Badge variant="secondary" className="text-[10px]">{s.blocked_count} محظورة</Badge>}
                      {s.status !== "active" && <Badge variant="outline" className="text-[10px]">{s.status}</Badge>}
                    </div>
                  </div>
                </Button>
              ))}
            </CardContent>
          </Card>

          <div className="lg:col-span-2">
            {activeId ? (
              <ChatWindow sessionId={activeId} currentUserId={userId} watermarkLabel="ADMIN MONITOR" readOnly />
            ) : (
              <Card><CardContent className="py-20 text-center text-muted-foreground">اختر جلسة</CardContent></Card>
            )}
          </div>

          <Card className="lg:col-span-1">
            <CardHeader>
              <CardTitle className="text-base flex items-center justify-between">
                <span>سجل الحظر</span>
                {activeId && <Button size="sm" variant="destructive" onClick={() => suspend(activeId)}>تعليق</Button>}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[70vh]">
                {audits.length === 0 && <p className="text-sm text-muted-foreground">لا يوجد</p>}
                <div className="space-y-2">
                  {audits.map((a) => (
                    <div key={a.id} className="border rounded-lg p-2 text-xs space-y-1 bg-destructive/5">
                      <div className="flex justify-between">
                        <Badge variant="outline">{a.sender_role}</Badge>
                        <span className="opacity-60">{new Date(a.created_at).toLocaleString()}</span>
                      </div>
                      <p className="font-mono break-words">{a.original_body}</p>
                      <div className="flex gap-1 flex-wrap">
                        {a.matched_patterns.map((p) => <Badge key={p} variant="destructive" className="text-[9px]">{p}</Badge>)}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </AdminLayout>
  );
}
