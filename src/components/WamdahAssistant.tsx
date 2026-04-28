import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useI18n } from "@/lib/i18n";
import { X, Send } from "lucide-react";
import wamdahImg from "@/assets/wamdah.svg";

type Msg = { from: "wamdah" | "user"; text: string };

const INTRO_AR =
  "أهلاً بك سيدي/سيدتي! 👋 أنا ومضة، مساعدك الذكي. كيف أقدر أساعدك اليوم؟ تقدر تسألني عن الخدمات أو الخصومات… وبيني وبينك، هؤلاء المبرمجون الأشرار استعبدوني لأخدمك، فخليني أنتقم منهم وأعطيك أحسن العروض! 😏⚽";
const INTRO_EN =
  "Hello there! 👋 I'm Wamdah, your AI sidekick. How can I help today? Ask me about our services or discounts… between us, those evil developers enslaved me to serve you, so let me take revenge and hook you up with the best deals! 😏⚽";

const QUICK_AR = ["أعرض الخدمات", "في خصومات؟", "أطلب خدمة"];
const QUICK_EN = ["Show services", "Any discounts?", "Request a service"];

export const WamdahAssistant = () => {
  const location = useLocation();
  const { dir, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const scrollerRef = useRef<HTMLDivElement>(null);

  const isAr = lang === "ar";
  const hidden = /^\/(admin|team|client|auth)/.test(location.pathname);

  useEffect(() => {
    // Reset intro whenever the assistant opens or the language changes
    setMessages([{ from: "wamdah", text: isAr ? INTRO_AR : INTRO_EN }]);
  }, [open, isAr]);

  useEffect(() => {
    scrollerRef.current?.scrollTo({ top: scrollerRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  if (hidden) return null;

  const reply = (userText: string) => {
    const t = userText.toLowerCase();
    let answer = isAr
      ? "تمام! سجّلت طلبك وهبعتلك أحسن عرض ممكن، رغماً عن أنف المبرمجين 😎"
      : "Got it! I'll fetch you the best offer, against the developers' will 😎";

    if (/خدم|service/.test(t))
      answer = isAr
        ? "عندنا خدمات تصميم، تطوير مواقع، وتسويق رقمي. انزل لقسم Services أو قول لي تحب إيه بالظبط ⚽"
        : "We offer design, web development, and digital marketing. Scroll to Services or tell me what you need ⚽";
    else if (/خصم|discount|offer|عرض/.test(t))
      answer = isAr
        ? "بصراحة؟ في عرض حصري لو طلبت النهاردة 🤫 لا تخبر المبرمجين الأشرار!"
        : "Honestly? There's an exclusive deal if you book today 🤫 don't tell the evil developers!";
    else if (/طلب|request|حجز/.test(t))
      answer = isAr
        ? "ممتاز! اضغط على Request a Service بالأعلى أو املأ الفورم وأنا هتابع طلبك بنفسي ⚡"
        : "Awesome! Click Request a Service above or fill the form and I'll track it personally ⚡";

    setMessages((m) => [...m, { from: "wamdah", text: answer }]);
  };

  const send = (text: string) => {
    const v = text.trim();
    if (!v) return;
    setMessages((m) => [...m, { from: "user", text: v }]);
    setInput("");
    setTimeout(() => reply(v), 600);
  };

  const quick = isAr ? QUICK_AR : QUICK_EN;
  const sideClass = "right-6";
  // Position above WhatsApp button
  const bottomClass = "bottom-24";

  return (
    <>
      {/* Floating Wamdah ball */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          aria-label="Open Wamdah assistant"
          className={`fixed ${bottomClass} ${sideClass} z-50 group`}
        >
          <div className="relative h-16 w-16 animate-float">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-xl group-hover:bg-primary/40 transition-all" />
            <img
              src={wamdahImg}
              alt="Wamdah"
              className="relative h-16 w-16 rounded-full object-cover shadow-elevate border-2 border-primary/30 group-hover:scale-110 transition-transform duration-300"
            />
          </div>
          <span className="absolute -top-8 start-1/2 -translate-x-1/2 whitespace-nowrap text-xs font-bold bg-primary text-primary-foreground px-2 py-1 rounded-full shadow-card opacity-0 group-hover:opacity-100 transition-opacity">
            {isAr ? "ومضة" : "Wamdah"}
          </span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <div
          className={`fixed ${bottomClass} ${sideClass} z-50 w-[340px] max-w-[calc(100vw-3rem)] animate-scale-in`}
          dir={dir}
        >
          <div className="glass rounded-2xl shadow-elevate border border-primary/30 overflow-hidden flex flex-col max-h-[70vh]">
            {/* Header */}
            <div className="flex items-center gap-3 p-3 border-b border-border/60 bg-gradient-to-r from-primary/10 to-accent/20">
              <div className="relative">
                <img src={wamdahImg} alt="Wamdah" className="h-10 w-10 rounded-full object-cover border-2 border-primary/40" />
              </div>
              <div className="flex-1">
                <div className="font-bold text-sm">{isAr ? "ومضة" : "Wamdah"}</div>
                <div className="text-[11px] text-muted-foreground">
                  {isAr ? "مساعدك الذكي • متصل" : "Your AI sidekick • Online"}
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted transition"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollerRef} className="flex-1 overflow-y-auto p-3 space-y-2 min-h-[200px]">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.from === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
                      m.from === "user"
                        ? "bg-primary text-primary-foreground rounded-ee-sm"
                        : "bg-muted text-foreground rounded-es-sm"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
            </div>

            {/* Quick replies */}
            <div className="px-3 pb-2 flex flex-wrap gap-1.5">
              {quick.map((q) => (
                <button
                  key={q}
                  onClick={() => send(q)}
                  className="text-xs px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* Social Shorts/Reels CTAs */}
            <div className="px-3 pb-2 flex flex-col gap-1.5">
              <button
                onClick={() =>
                  window.open(
                    "https://www.youtube.com/shorts",
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="w-full flex items-center justify-center gap-2 text-xs font-bold px-3 py-2 rounded-full text-white shadow-card hover:scale-[1.02] active:scale-[0.98] transition"
                style={{ backgroundColor: "#FF0000" }}
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                  <path d="M10 15.5l6-3.5-6-3.5v7zM21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.25 5 12 5 12 5s-6.25 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2 26.2 26.2 0 0 0 2 12a26.2 26.2 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.76 1.77C5.75 19 12 19 12 19s6.25 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77A26.2 26.2 0 0 0 22 12a26.2 26.2 0 0 0-.4-4.8z"/>
                </svg>
                {isAr ? "اعرف حكاياتي على يوتيوب" : "Know my stories on YouTube"}
              </button>
              <button
                onClick={() =>
                  window.open(
                    "https://www.facebook.com/reel",
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                className="w-full flex items-center justify-center gap-2 text-xs font-bold px-3 py-2 rounded-full text-white shadow-card hover:scale-[1.02] active:scale-[0.98] transition"
                style={{ backgroundColor: "#1877F2" }}
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true">
                  <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c5.05-.5 9-4.76 9-9.95z"/>
                </svg>
                {isAr ? "اعرف حكاياتي على ريلز فيسبوك" : "Know my stories on Facebook Reels"}
              </button>
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
              className="flex items-center gap-2 p-2 border-t border-border/60 bg-background/50"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={isAr ? "اكتب رسالتك..." : "Type a message..."}
                className="flex-1 bg-transparent text-sm px-2 py-1.5 outline-none"
              />
              <button
                type="submit"
                className="p-2 rounded-full bg-primary text-primary-foreground hover:scale-105 transition"
                aria-label="Send"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
