import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Flame } from "lucide-react";

const TARGET_KEY = "ff_offer_end";

const getTarget = () => {
  if (typeof window === "undefined") return Date.now() + 3 * 24 * 60 * 60 * 1000;
  const stored = localStorage.getItem(TARGET_KEY);
  if (stored) {
    const ts = Number(stored);
    if (ts > Date.now()) return ts;
  }
  const next = Date.now() + 3 * 24 * 60 * 60 * 1000;
  localStorage.setItem(TARGET_KEY, String(next));
  return next;
};

export const CountdownBanner = () => {
  const { t } = useI18n();
  const [target] = useState(getTarget);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  const secs = Math.floor((diff % 60_000) / 1000);

  return (
    <div className="container">
      <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-r from-accent/10 via-primary/10 to-secondary/10 px-6 py-5">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-lg bg-accent/20 text-accent">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-accent">{t("flash.badge")}</div>
              <div className="font-bold">{t("flash.title")}</div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground hidden sm:inline">{t("flash.endsIn")}:</span>
            <div className="flex gap-2">
              {[
                { v: days, l: t("flash.days") },
                { v: hours, l: t("flash.hours") },
                { v: mins, l: t("flash.minutes") },
                { v: secs, l: t("flash.seconds") },
              ].map((b, i) => (
                <div key={i} className="grid place-items-center min-w-[3.5rem] rounded-lg bg-card border border-border px-3 py-1.5">
                  <div className="font-bold tabular-nums text-lg leading-none">{String(b.v).padStart(2, "0")}</div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wide mt-0.5">{b.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
