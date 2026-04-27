import { useI18n } from "@/lib/i18n";
import heroMain from "@/assets/hero-main.jpg";
import heroLearning from "@/assets/hero-learning.jpg";
import heroWorkspace from "@/assets/hero-workspace.jpg";
import wameedhLogoFull from "@/assets/wameedh-logo-full.png";
import heroTextDark from "@/assets/hero-text-dark.png";
import { useTheme } from "@/lib/theme";

export const Hero = () => {
  const { t } = useI18n();
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return (
    <section id="home" className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
      {/* Subtle pastel glow */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute top-1/4 right-0 h-[28rem] w-[28rem] rounded-full bg-secondary/40 blur-[120px]" />
        <div className="absolute bottom-0 left-1/3 h-80 w-80 rounded-full bg-info/40 blur-[120px]" />
      </div>

      <div className="container grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
        <div className="relative animate-fade-in order-2 lg:order-1">
          {isDark ? (
            <div className="rounded-3xl overflow-hidden shadow-card bg-white h-[420px] sm:h-[500px] lg:h-[560px] flex items-center justify-center">
              <img
                src={heroTextDark}
                alt={t("hero.title")}
                className="w-full h-full object-contain p-4"
              />
            </div>
          ) : (
            <>
              {/* Logo as background watermark behind the text — natural size, right side */}
              <img
                src={wameedhLogoFull}
                aria-hidden="true"
                alt=""
                className="pointer-events-none select-none absolute top-1/2 -translate-y-1/2 end-0 w-[55%] max-w-[420px] object-contain opacity-90 -z-10"
              />
              <h1 className="relative text-5xl sm:text-6xl lg:text-7xl xl:text-[5.5rem] font-extrabold leading-[1.02] mb-6 text-foreground">
                {t("hero.title")}
              </h1>
              <p className="relative text-lg lg:text-xl font-semibold text-foreground max-w-xl leading-relaxed">
                {t("hero.subtitle")}
              </p>
            </>
          )}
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
