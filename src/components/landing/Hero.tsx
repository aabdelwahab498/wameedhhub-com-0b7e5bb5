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
    <section id="home" className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
      {/* Subtle pastel glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 right-0 h-[28rem] w-[28rem] rounded-full bg-secondary/40 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-info/40 blur-[120px]" />
      </div>

      <div className="container grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="relative animate-fade-in order-2 lg:order-1">
          <div className="rounded-3xl overflow-hidden shadow-card bg-white h-[420px] sm:h-[500px] lg:h-[560px] flex items-center justify-center">
            {isArabic ? (
              <div className="flex flex-col items-center justify-between h-full w-full p-6 sm:p-8 text-center" dir="rtl">
                <div className="flex-1 flex items-center justify-center">
                  <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-relaxed text-[#0a1f5c]">
                    أطلق <span className="text-[#2a3eff]">إمكاناتك الكاملة</span>
                    <br />
                    نساعدك على بناء <span className="text-[#2a3eff]">الثقة</span>،
                    <br />
                    وصقل <span className="text-[#2a3eff]">مهاراتك</span>،
                    و<span className="text-[#2a3eff]">الازدهار</span>.
                  </h1>
                </div>
                <img
                  src={wameedhLogoFull}
                  alt="WAMEEDH Agency"
                  className="h-32 sm:h-40 lg:h-48 w-auto object-contain"
                />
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

          <div className="grid grid-cols-5 grid-rows-2 gap-3 sm:gap-4 h-[420px] sm:h-[500px] lg:h-[560px]">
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
