import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { Eye, X } from "lucide-react";

const NAMES = ["Layla", "Omar", "Sara", "Ahmed", "Maya", "James", "Priya", "Carlos", "Yuki", "Noa"];

export const UrgencyPopup = () => {
  const { t, dir } = useI18n();
  const [visible, setVisible] = useState(false);
  const [count, setCount] = useState(3);
  const [name, setName] = useState(NAMES[0]);

  useEffect(() => {
    const showId = setTimeout(() => setVisible(true), 8000);
    const cycleId = setInterval(() => {
      setCount(2 + Math.floor(Math.random() * 8));
      setName(NAMES[Math.floor(Math.random() * NAMES.length)]);
    }, 12000);
    return () => {
      clearTimeout(showId);
      clearInterval(cycleId);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      className={`hidden md:block fixed bottom-6 z-40 max-w-xs animate-fade-in ${dir === "rtl" ? "right-6" : "left-6"}`}
    >
      <div className="glass rounded-xl shadow-elevate border border-primary/30 p-4 pe-8 relative">
        <button
          onClick={() => setVisible(false)}
          className="absolute top-2 end-2 text-muted-foreground hover:text-foreground"
          aria-label="Close"
        >
          <X className="h-4 w-4" />
        </button>
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-accent/20 text-accent shrink-0">
            <Eye className="h-4 w-4" />
          </div>
          <div className="text-sm">
            <span className="font-semibold">{name}</span>{" "}
            <span className="text-muted-foreground">+{count}</span>
            <div className="text-xs text-muted-foreground mt-0.5">{t("urgency.viewing")}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
