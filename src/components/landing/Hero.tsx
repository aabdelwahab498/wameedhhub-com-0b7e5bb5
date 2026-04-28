import { useI18n } from "@/lib/i18n";
import heroMain from "@/assets/hero-main.jpg";
import heroLearning from "@/assets/hero-learning.jpg";
import heroWorkspace from "@/assets/hero-workspace.jpg";
import wameedhLogoFull from "@/assets/wameedh-logo-full.png";
import heroTextDark from "@/assets/hero-text-dark.png";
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
              ? "bg-white/5 backdrop-blur-xl border border-white/10 shadow-elevate"
              : "bg-white shadow-card"
          }`}>
            {isArabic ? (
              <div className="flex flex-col items-center justify-center h-full w-full p-3 sm:p-4 text-center gap-3 sm:gap-4" dir="rtl">
                <h1 className={`text-xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold leading-relaxed ${isDark ? "text-white" : "text-[#0a1f5c]"}`}>
                  أطلق <span className={isDark ? "text-white/90" : "text-[#2a3eff]"}>إمكاناتك الكاملة</span>
                  <br />
                  نساعدك على بناء <span className={isDark ? "text-white/90" : "text-[#2a3eff]"}>الثقة</span>،
                  <br />
                  وصقل <span className={isDark ? "text-white/90" : "text-[#2a3eff]"}>مهاراتك</span>،
                  و<span className={isDark ? "text-white/90" : "text-[#2a3eff]"}>الازدهار</span>.
                </h1>
                {isDark ? (
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-16 sm:h-24 md:h-28 lg:h-32 overflow-hidden flex items-start justify-center">
                      <img
                        src={wameedhLogoFull}
                        alt="WAMEEDH Agency"
                        className="h-32 sm:h-48 md:h-56 lg:h-64 w-auto object-contain -mt-2"
                      />
                    </div>
                    <div className="flex flex-col items-center leading-none" dir="ltr">
                      <span className="text-white font-extrabold tracking-[0.15em] text-lg sm:text-2xl md:text-3xl lg:text-4xl">
                        WAMEEDH
                      </span>
                      <span className="text-white font-medium tracking-[0.4em] text-[10px] sm:text-xs md:text-sm mt-1">
                        AGENCY
                      </span>
                    </div>
                  </div>
                ) : (
                  <img
                    src={wameedhLogoFull}
                    alt="WAMEEDH Agency"
                    className="h-32 sm:h-48 md:h-56 lg:h-64 w-auto object-contain"
                  />
                )}
              </div>
            ) : isDark ? (
              <div className="flex flex-col items-center justify-center h-full w-full p-3 sm:p-4 text-center gap-3 sm:gap-4">
                <h1 className="text-xl sm:text-3xl md:text-4xl lg:text-5xl font-extrabold leading-tight text-white">
                  Unlock your <span className="text-white/80">full potential</span>
                  <br />
                  Helping you build <span className="text-white/80">confidence</span>,
                  <br />
                  sharpen your <span className="text-white/80">skills</span>,
                  and <span className="text-white/80">thrive</span>.
                </h1>
                <div className="flex flex-col items-center gap-2">
                  <div className="h-16 sm:h-24 md:h-28 lg:h-32 overflow-hidden flex items-start justify-center">
                    <img
                      src={wameedhLogoFull}
                      alt="WAMEEDH Agency"
                      className="h-32 sm:h-48 md:h-56 lg:h-64 w-auto object-contain -mt-2"
                    />
                  </div>
                  <div className="flex flex-col items-center leading-none">
                    <span className="text-white font-extrabold tracking-[0.15em] text-lg sm:text-2xl md:text-3xl lg:text-4xl">
                      WAMEEDH
                    </span>
                    <span className="text-white font-medium tracking-[0.4em] text-[10px] sm:text-xs md:text-sm mt-1">
                      AGENCY
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <img
                src={heroTextDark}
                alt={t("hero.title")}
                className="w-full h-full object-contain p-4"
              />
            )}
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
