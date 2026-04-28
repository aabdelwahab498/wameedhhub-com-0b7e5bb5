import { useI18n } from "@/lib/i18n";
import heroMain from "@/assets/hero-main.jpg";
import heroLearning from "@/assets/hero-learning.jpg";
import heroWorkspace from "@/assets/hero-workspace.jpg";
import wameedhFlameMask from "@/assets/wameedh-flame-mask.png";
import { useTheme } from "@/lib/theme";

export const Hero = () => {
  const { t, lang } = useI18n();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isArabic = lang === "ar";
  return (
    <section id="home" className="relative overflow-hidden pt-8 pb-12 sm:pt-12 sm:pb-20 lg:pt-20 lg:pb-28">
      {/* Subtle pastel glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 right-0 h-[20rem] sm:h-[28rem] w-[20rem] sm:w-[28rem] rounded-full bg-secondary/40 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-60 sm:h-80 w-60 sm:w-80 rounded-full bg-info/40 blur-[120px]" />
      </div>

      <div className="container grid lg:grid-cols-2 gap-6 sm:gap-10 lg:gap-16 items-center">
        <div className="relative animate-fade-in order-2 lg:order-1">
          <div className={`rounded-3xl overflow-hidden h-[300px] sm:h-[420px] md:h-[500px] lg:h-[560px] flex items-center justify-center transition-all ${
            isDark
              ? "bg-[#201928] border border-white/5 shadow-elevate"
              : "bg-white shadow-card"
          }`}>
            <div
              className="flex flex-col items-center justify-center h-full w-full p-4 sm:p-6 text-center gap-3 sm:gap-5"
              dir={isArabic ? "rtl" : "ltr"}
            >
              <h1
                className={`text-lg sm:text-2xl md:text-3xl lg:text-4xl font-extrabold ${
                  isArabic ? "leading-relaxed" : "leading-tight"
                } ${isDark ? "text-white" : "text-[#0a1f5c]"}`}
              >
                {isArabic ? (
                  <>
                    أطلق <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>إمكاناتك الكاملة</span>
                    <br />
                    نساعدك على بناء <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>الثقة</span>،
                    <br />
                    وصقل <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>مهاراتك</span>،
                    و<span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>الازدهار</span>.
                  </>
                ) : (
                  <>
                    Unlock your <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>full potential</span>
                    <br />
                    Helping you build <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>confidence</span>,
                    <br />
                    sharpen your <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>skills</span>,
                    and <span className={isDark ? "text-white/80" : "text-[#2a3eff]"}>thrive</span>.
                  </>
                )}
              </h1>
              <div className="flex flex-col items-center gap-0 min-h-0">
                <div
                  role="img"
                  aria-label="WAMEEDH Agency"
                  className="h-72 sm:h-96 md:h-[30rem] lg:h-[34rem] w-full -mt-8 sm:-mt-12 -mb-4 sm:-mb-6"
                  style={{
                    backgroundColor: isDark ? "#ffffff" : "#0a1f5c",
                    WebkitMaskImage: `url(${wameedhFlameMask})`,
                    maskImage: `url(${wameedhFlameMask})`,
                    WebkitMaskRepeat: "no-repeat",
                    maskRepeat: "no-repeat",
                    WebkitMaskPosition: "center",
                    maskPosition: "center",
                    WebkitMaskSize: "contain",
                    maskSize: "contain",
                  }}
                />
                <div className="flex flex-col items-center leading-none mt-2" dir="ltr">
                  <span
                    className={`font-extrabold tracking-[0.15em] text-base sm:text-xl md:text-2xl lg:text-3xl ${
                      isDark ? "text-white" : "text-[#0a1f5c]"
                    }`}
                  >
                    WAMEEDH
                  </span>
                  <span
                    className={`font-medium tracking-[0.4em] text-[9px] sm:text-[11px] md:text-xs mt-1 ${
                      isDark ? "text-white" : "text-[#0a1f5c]"
                    }`}
                  >
                    AGENCY
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>

        <div className="relative order-1 lg:order-2 animate-scale-in">
          {/* Soft glow halo behind images */}
          <div className="absolute -inset-6 bg-gradient-glow opacity-70 blur-3xl rounded-full -z-10" />

          <div className="grid grid-cols-5 grid-rows-2 gap-2 sm:gap-3 md:gap-4 h-[280px] sm:h-[420px] md:h-[500px] lg:h-[560px]">
            {/* Main woman image — left tall */}
            <div className="col-span-3 row-span-2 rounded-3xl overflow-hidden shadow-card">
              <img
                src={heroMain}
                alt="Professional woman working on laptop"
                width={800}
                height={1024}
                className="w-full h-full object-cover"
              />
            </div>
            {/* Top right */}
            <div className="col-span-2 row-span-1 rounded-3xl overflow-hidden shadow-card">
              <img
                src={heroLearning}
                alt="Online learning"
                width={800}
                height={512}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            {/* Bottom right */}
            <div className="col-span-2 row-span-1 rounded-3xl overflow-hidden shadow-card">
              <img
                src={heroWorkspace}
                alt="Workspace"
                width={800}
                height={640}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
