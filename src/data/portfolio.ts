import ecommerceImg from "@/assets/portfolio/project-ecommerce.jpg";
import saasImg from "@/assets/portfolio/project-saas.jpg";
import restaurantImg from "@/assets/portfolio/project-restaurant.jpg";
import realestateImg from "@/assets/portfolio/project-realestate.jpg";

export interface PortfolioProject {
  slug: string;
  title: string;
  shortDescription: string;
  image: string;
  liveUrl: string;
  isClientLive?: boolean;
  overview: string;
  problem: string;
  solution: string;
  technologies: string[];
}

export const portfolioProjects: PortfolioProject[] = [
  {
    slug: "modern-ecommerce-store",
    title: "Modern E-Commerce Store",
    shortDescription:
      "A fast, conversion-optimized online store with seamless checkout and inventory management.",
    image: ecommerceImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    overview:
      "A complete e-commerce platform built for a fashion brand to scale online sales across multiple regions with multilingual and multi-currency support.",
    problem:
      "The client's previous store had a slow checkout, poor mobile experience, and a 2.1% conversion rate — far below industry benchmarks.",
    solution:
      "We rebuilt the storefront with a headless architecture, optimized images and Core Web Vitals, and introduced a 1-step checkout. Conversions improved to 4.6% within 60 days.",
    technologies: ["React", "Next.js", "Tailwind CSS", "Stripe", "Supabase", "Vercel"],
  },
  {
    slug: "saas-analytics-dashboard",
    title: "SaaS Analytics Dashboard",
    shortDescription:
      "Real-time analytics and KPI dashboard for a B2B SaaS platform serving thousands of teams.",
    image: saasImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    overview:
      "An internal analytics suite that gives product teams real-time visibility into user behavior, revenue, and feature adoption.",
    problem:
      "The team relied on multiple disconnected tools, making it hard to answer simple questions about retention and revenue trends.",
    solution:
      "We unified data into a single warehouse and built a customizable dashboard with role-based access, exportable reports, and automated alerts.",
    technologies: ["React", "TypeScript", "Recharts", "PostgreSQL", "Edge Functions", "Tailwind CSS"],
  },
  {
    slug: "restaurant-landing-page",
    title: "Restaurant Brand Website",
    shortDescription:
      "An elegant landing page and online reservation system for a fine-dining restaurant.",
    image: restaurantImg,
    liveUrl: "https://example.com",
    isClientLive: true,
    overview:
      "A brand-first website designed to showcase the restaurant's story, menu, and atmosphere while driving direct reservations.",
    problem:
      "The restaurant relied entirely on third-party booking platforms, paying high commissions and losing direct customer relationships.",
    solution:
      "We crafted a cinematic landing page with an integrated reservation system, reducing booking commissions by 70% and growing direct traffic by 3x.",
    technologies: ["React", "Framer Motion", "Tailwind CSS", "Supabase", "Resend"],
  },
  {
    slug: "real-estate-marketplace",
    title: "Real Estate Marketplace",
    shortDescription:
      "A property listing marketplace with map search, filters, and agent dashboards.",
    image: realestateImg,
    liveUrl: "https://example.com",
    isClientLive: false,
    overview:
      "A two-sided marketplace connecting property buyers with verified agents through interactive map-based search.",
    problem:
      "Existing portals in the region had outdated UX, slow search, and no quality control on listings — eroding buyer trust.",
    solution:
      "We delivered a fast, map-driven search with verified agent profiles, saved searches, and lead routing — ranking #1 for several local search terms.",
    technologies: ["React", "Mapbox", "Tailwind CSS", "PostgreSQL", "Edge Functions"],
  },
];

export const getProjectBySlug = (slug: string) =>
  portfolioProjects.find((p) => p.slug === slug);
