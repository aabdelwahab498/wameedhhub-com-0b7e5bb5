import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ChatWindow } from "@/components/chat/ChatWindow";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useNavigate } from "react-router-dom";

type SessionRow = {
  id: string;
  course_id: string;
  instructor_id: string;
  last_message_at: string | null;
  status: string;
  course?: { title: string } | null;
  instructor?: { display_name: string } | null;
};

export default function StudentChat() {
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string>("");
  const [userLabel, setUserLabel] = useState<string>("");
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) {
        navigate("/auth");
        return;
      }
      setUserId(u.user.id);
      setUserLabel(u.user.email || u.user.id.slice(0, 8));

      const { data } = await supabase
        .from("chat_sessions")
        .select("id, course_id, instructor_id, last_message_at, status, courses(title_ar, title_en)")
        .eq("student_user_id", u.user.id)
        .order("last_message_at", { ascending: false, nullsFirst: false });

      const instructorIds = Array.from(new Set((data || []).map((r: any) => r.instructor_id).filter(Boolean)));
      const instructorMap: Record<string, string> = {};
      if (instructorIds.length > 0) {
        const { data: insRows } = await supabase
          .from("instructors_public" as any)
          .select("id, full_name")
          .in("id", instructorIds);
        for (const i of (insRows || []) as any[]) instructorMap[i.id] = i.full_name;
      }

      const mapped: SessionRow[] = (data || []).map((r: any) => ({
        ...r,
        course: r.courses ? { title: r.courses.title_ar || r.courses.title_en } : null,
        instructor: instructorMap[r.instructor_id] ? { display_name: instructorMap[r.instructor_id] } : null,
      }));
      setSessions(mapped);
      if (mapped.length > 0) setActiveId(mapped[0].id);
    })();
  }, [navigate]);

  return (
    <div className="container mx-auto py-6 max-w-6xl">
      <h1 className="text-2xl font-bold mb-4">المحادثات مع المدربين</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-1">
          <CardHeader>
            <CardTitle className="text-base">جلساتي</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[70vh] overflow-y-auto">
            {sessions.length === 0 && <p className="text-sm text-muted-foreground">لا توجد جلسات بعد. سيتم فتح محادثة تلقائياً عند الاشتراك في كورس مع مدرب شريك.</p>}
            {sessions.map((s) => (
              <Button
                key={s.id}
                variant={activeId === s.id ? "default" : "outline"}
                className="w-full justify-start text-start h-auto py-2"
                onClick={() => setActiveId(s.id)}
              >
                <div className="flex flex-col items-start gap-1 w-full">
                  <span className="font-semibold text-sm">{s.course?.title || "كورس"}</span>
                  <span className="text-xs opacity-70">{s.instructor?.display_name || "المدرب"}</span>
                  {s.status !== "active" && <Badge variant="destructive" className="text-[10px]">{s.status}</Badge>}
                </div>
              </Button>
            ))}
          </CardContent>
        </Card>

        <div className="md:col-span-2">
          {activeId ? (
            <ChatWindow sessionId={activeId} currentUserId={userId} watermarkLabel={userLabel} />
          ) : (
            <Card><CardContent className="py-20 text-center text-muted-foreground">اختر جلسة</CardContent></Card>
          )}
        </div>
      </div>
    </div>
  );
}
