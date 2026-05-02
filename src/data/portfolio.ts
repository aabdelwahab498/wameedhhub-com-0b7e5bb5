import ecommerceImg from "@/assets/portfolio/project-ecommerce.jpg";
import saasImg from "@/assets/portfolio/project-saas.jpg";
import restaurantImg from "@/assets/portfolio/project-restaurant.jpg";
import realestateImg from "@/assets/portfolio/project-realestate.jpg";

export interface PortfolioProject {
  slug: string;
  /** i18n key prefix, e.g. "portfolio.p1" — translated fields: .title, .short, .overview, .problem, .solution */
  i18nKey: string;
  image: string;
  liveUrl: string;
  isClientLive?: boolean;
  /** Tech names are kept untranslated (brand/proper nouns) */
  technologies: string[];
}

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "modern-ecommerce-store",
    i18nKey: "portfolio.p1",
    image: ecommerceImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    technologies: ["React", "Next.js", "Tailwind CSS", "Stripe", "Supabase", "Vercel"],
  },
  {
    slug: "saas-analytics-dashboard",
    i18nKey: "portfolio.p2",
    image: saasImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    technologies: ["React", "TypeScript", "Recharts", "PostgreSQL", "Edge Functions", "Tailwind CSS"],
  },
  {
    slug: "restaurant-landing-page",
    i18nKey: "portfolio.p3",
    image: restaurantImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    technologies: ["React", "Framer Motion", "Tailwind CSS", "Supabase", "Resend"],
  },
  {
    slug: "real-estate-marketplace",
    i18nKey: "portfolio.p4",
    image: realestateImg,
    liveUrl: "https://example.com",
    isClientLive: false,
    technologies: ["React", "Mapbox", "Tailwind CSS", "PostgreSQL", "Edge Functions"],
  },
];

export const getProjectBySlug = (slug: string) =>
  portfolioProjects.find((p) => p.slug === slug);
