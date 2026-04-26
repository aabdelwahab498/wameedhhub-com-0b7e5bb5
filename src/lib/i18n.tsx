import { createContext, useContext, useEffect, useState, ReactNode } from "react";

type Lang = "en" | "ar";
type Dict = Record<string, string>;

const en: Dict = {
  // Brand & Nav
  "brand.name": "WAMEEDH",
  "nav.home": "Home",
  "nav.about": "About us",
  "nav.contact": "Contact us",
  "nav.signIn": "Sign In",
  "nav.dashboard": "Dashboard",
  "nav.getStarted": "Get started",

  // Hero
  "hero.title": "Unlock your full potential",
  "hero.subtitle": "Helping you build confidence, sharpen your skills, and thrive in the online world.",
  "hero.cta.primary": "Get started",

  // Flash banner
  "flash.badge": "🔥 Limited Offer",
  "flash.title": "Save 40% on annual plans",
  "flash.endsIn": "Ends in",
  "flash.days": "Days",
  "flash.hours": "Hours",
  "flash.minutes": "Minutes",
  "flash.seconds": "Seconds",

  // Our Support
  "support.title": "Our Support",
  "support.service.title": "Service",
  "support.service.f1": "Marketing Strategy & Media Buying",
  "support.service.f2": "Content Strategy & Content Creation",
  "support.service.f3": "Website & Landing Page",
  "support.service.f4": "Chatbot Automation",
  "support.service.note": "Short on time? Let us handle it for you — ask about our services.",
  "support.courses.title": "Courses",
  "support.courses.f1": "FAP (Freelancer Accelerator Program)",
  "support.courses.f2": "DPL (Digital Product Launch)",
  "support.courses.f3": "E-Commerce",
  "support.courses.f4": "Mini SaaS",
  "support.courses.f5": "Kids Stories Publishing (AI)",
  "support.courses.f6": "Marketing",
  "support.courses.f7": "Time Management",
  "support.courses.note": "Want to learn and take control? Check out our courses.",
  "support.school.title": "School",
  "support.school.f1": "Learning",
  "support.school.f2": "Consulting",
  "support.school.f3": "Ongoing Support",
  "support.school.note": "Ready to learn and get expert guidance? Join our academy today.",

  // Built-to-support
  "career.title": "Built to support every step of your career journey",
  "career.cta": "Get in touch",

  // About us section
  "about.eyebrow": "About us",
  "about.title": "A team dedicated to your career growth",
  "about.body": "We are a group of career strategists, coaches, and industry professionals united by one goal: helping ambitious people turn uncertainty into opportunity.",
  "about.cta": "Get in touch",

  // Philosophy
  "philosophy.title": "Our philosophy",
  "philosophy.body": "Collaborative. Practical. Results-driven. We believe that career growth isn't one-size-fits-all. That's why our coaching combines clarity, confidence, and execution — to help you move from where you are today to where you want to be tomorrow.",

  // Difference
  "diff.title": "The difference you'll experience",
  "diff.tailored.title": "Tailored approach",
  "diff.tailored.body": "Every session is designed around your unique goals — no generic advice, only strategies that work for you.",
  "diff.proven.title": "Proven results",
  "diff.proven.body": "Clients have landed offers at startups, agencies, and global companies — with faster timelines and stronger confidence.",
  "diff.real.title": "Real stories",
  "diff.real.body": "Hear from professionals who went from uncertainty to clarity and success through our coaching.",

  // Workshops
  "workshops.title": "Upcoming open workshops",
  "workshops.w1.title": "Mastering the job interview",
  "workshops.w1.body": "Learn how to structure answers, handle tough questions, and present your story with confidence.",
  "workshops.w2.title": "Building a standout resume",
  "workshops.w2.body": "Step-by-step guidance to create an application package that gets noticed by recruiters and hiring managers.",
  "workshops.w3.title": "Career transitions with confidence",
  "workshops.w3.body": "Practical strategies for shifting roles or industries without losing momentum.",

  // Testimonials
  "testimonials.title": "Real stories from our community",
  "t1.quote": "I felt stuck and unsure how to take the next step in my career. Working with WAMEEDH gave me clarity and a clear action plan. Within two months, I transitioned into a new role that feels both exciting and aligned with my strengths.",
  "t1.name": "Michael R.",
  "t1.role": "Marketing specialist → Product management",
  "t2.quote": "The coaching combined honesty, structure, and real warmth. I finally feel in control of my career direction.",
  "t2.name": "Layla H.",
  "t2.role": "Designer → Senior Product Designer",
  "t3.quote": "Within weeks I had a stronger CV, a clearer story, and three interviews lined up. Worth every minute.",
  "t3.name": "David C.",
  "t3.role": "Engineer → Tech Lead",

  // Pricing
  "pricing.eyebrow": "Pricing",
  "pricing.title": "Plans built to support your journey",
  "pricing.subtitle": "Start free. Scale as you grow. Cancel anytime.",
  "pricing.popular": "Most Popular",
  "pricing.basic.name": "Basic",
  "pricing.basic.tagline": "For solo founders & small teams",
  "pricing.basic.price": "$49",
  "pricing.pro.name": "Pro",
  "pricing.pro.tagline": "For growing businesses",
  "pricing.pro.price": "$149",
  "pricing.ent.name": "Enterprise",
  "pricing.ent.tagline": "Custom solutions at scale",
  "pricing.ent.price": "$499",
  "pricing.month": "/month",
  "pricing.choose": "Choose Plan",
  "pricing.feat.leads": "leads / month",
  "pricing.feat.funnels": "funnels",
  "pricing.feat.automation": "automation workflows",
  "pricing.feat.support.email": "Email support",
  "pricing.feat.support.priority": "Priority support",
  "pricing.feat.support.dedicated": "Dedicated manager",
  "pricing.feat.analytics": "Advanced analytics",
  "pricing.feat.whatsapp": "WhatsApp integration",
  "pricing.feat.webhook": "n8n / webhook automation",
  "pricing.feat.unlimited": "Unlimited",

  // Lead form
  "lead.eyebrow": "Get in touch",
  "lead.title": "Let's build the strategy that gets you hired",
  "lead.subtitle": "Drop your details — we'll respond within 24 hours.",
  "lead.name": "Full name",
  "lead.email": "Email",
  "lead.phone": "Phone (with country code)",
  "lead.message": "Tell us about your goals",
  "lead.submit": "Contact with us",
  "lead.whatsapp": "Or chat on WhatsApp",
  "lead.success": "Thanks! We've received your request.",
  "lead.error": "Something went wrong. Please try again.",
  "lead.invalid": "Please fill in your name and a valid email.",

  // Final CTA
  "finalCta.title": "Ready to take the next step?",
  "finalCta.body": "Let's build the strategy that gets you hired.",
  "finalCta.button": "Contact with us",

  // Contact section (simple)
  "contact.eyebrow": "Contact us",
  "contact.title": "Let's talk about your next career step",
  "contact.subtitle": "Have a question about coaching, pricing, or the right plan for you? Get in touch — we'll respond within 24 hours.",
  "contact.name": "Name",
  "contact.email": "Email",
  "contact.message": "Message",
  "contact.send": "Send message",

  // Follow our journey
  "follow.title": "Follow our journey",
  "follow.subtitle": "Stay inspired and get practical career tips across our social channels.",
  "follow.facebook.title": "Facebook",
  "follow.facebook.body": "Community discussions, live sessions, and event updates.",
  "follow.instagram.title": "Instagram",
  "follow.instagram.body": "Daily career tips, behind-the-scenes insights, and success stories from clients.",
  "follow.linkedin.title": "LinkedIn",
  "follow.linkedin.body": "Professional updates, career resources, and industry trends.",

  // Urgency
  "urgency.viewing": "people are viewing this offer right now",

  // Footer
  "footer.about": "About us",
  "footer.services": "Services",
  "footer.resources": "Resources",
  "footer.rights": "Your company. All right reserved. © 2025",

  // Auth
  "auth.signIn": "Sign In",
  "auth.signUp": "Sign Up",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.signInBtn": "Sign In",
  "auth.signUpBtn": "Create Account",
  "auth.toggle.toSignUp": "Don't have an account? Sign up",
  "auth.toggle.toSignIn": "Already have an account? Sign in",
  "auth.signOut": "Sign Out",

  // Dashboard
  "dash.title": "Admin Dashboard",
  "dash.leads": "Leads",
  "dash.payments": "Payments",
  "dash.analytics": "Analytics",
  "dash.totalLeads": "Total Leads",
  "dash.newLeads": "New Leads",
  "dash.converted": "Converted",
  "dash.revenue": "Revenue",
  "dash.status.new": "New",
  "dash.status.contacted": "Contacted",
  "dash.status.converted": "Converted",
  "dash.status.lost": "Lost",
  "dash.notAdmin": "You don't have admin access. Ask an admin to grant you the role.",

  // Checkout
  "checkout.title": "Checkout",
  "checkout.processing": "Redirecting to secure checkout…",
  "checkout.thanks.title": "Thank you for your purchase!",
  "checkout.thanks.subtitle": "Your payment is confirmed. We'll be in touch shortly with onboarding details.",
  "checkout.thanks.cta": "Back to home",
  "checkout.cancel.title": "Checkout cancelled",
  "checkout.cancel.subtitle": "No charge was made. Want to try again?",
  "checkout.cancel.cta": "View plans",

  // Admin — common
  "admin.loading": "Loading…",
  "admin.save": "Save",
  "admin.saving": "Saving…",
  "admin.saveChanges": "Save changes",
  "admin.cancel": "Cancel",
  "admin.edit": "Edit",
  "admin.delete": "Delete",
  "admin.view": "View",
  "admin.search": "Search…",
  "admin.signOut": "Sign out",
  "admin.notifications": "Notifications",
  "admin.accessRequired": "Admin access required",
  "admin.accessRequiredBody": "Your account does not have admin permissions.",

  // Admin — sidebar
  "admin.sidebar.main": "Main",
  "admin.sidebar.insights": "Insights",
  "admin.sidebar.admin": "Admin",
  "admin.nav.overview": "Overview",
  "admin.nav.leads": "Leads",
  "admin.nav.funnels": "Funnels",
  "admin.nav.services": "Services",
  "admin.nav.payments": "Payments",
  "admin.nav.analytics": "Analytics",
  "admin.nav.notifications": "Notifications",
  "admin.nav.users": "Users & Roles",
  "admin.nav.settings": "Settings",

  // Admin — overview
  "admin.overview.title": "Overview",
  "admin.overview.desc": "Your business at a glance.",
  "admin.overview.totalLeads": "Total leads",
  "admin.overview.newCount": "{n} new",
  "admin.overview.conversion": "Conversion rate",
  "admin.overview.convertedCount": "{n} converted",
  "admin.overview.revenueToday": "Revenue today",
  "admin.overview.totalRevenue": "Total revenue",
  "admin.overview.revenueChart": "Revenue (last 14 days)",
  "admin.overview.recent": "Recent activity",
  "admin.overview.noActivity": "No activity yet.",

  // Admin — leads
  "admin.leads.title": "Leads",
  "admin.leads.totalDesc": "{n} total leads",
  "admin.leads.searchPlaceholder": "Search name, email, phone…",
  "admin.leads.allStatuses": "All statuses",
  "admin.leads.col.name": "Name",
  "admin.leads.col.email": "Email",
  "admin.leads.col.phone": "Phone",
  "admin.leads.col.source": "Source",
  "admin.leads.col.status": "Status",
  "admin.leads.col.created": "Created",
  "admin.leads.empty": "No leads found.",
  "admin.leads.statusUpdated": "Status updated",
  "lead.status.new": "New",
  "lead.status.contacted": "Contacted",
  "lead.status.converted": "Converted",
  "lead.status.lost": "Lost",

  // Admin — lead detail
  "admin.lead.back": "Back to leads",
  "admin.lead.message": "Message",
  "admin.lead.noMessage": "No message left.",
  "admin.lead.notes": "Internal notes",
  "admin.lead.notesPlaceholder": "Add follow-up notes…",
  "admin.lead.saveNotes": "Save notes",
  "admin.lead.status": "Status",
  "admin.lead.contact": "Contact",
  "admin.lead.delete": "Delete lead",
  "admin.lead.notFound": "Lead not found",
  "admin.lead.deleted": "Deleted",
  "admin.lead.confirmDelete": "Delete this lead?",
  "admin.lead.saved": "Saved",

  // Admin — funnels
  "admin.funnels.title": "Funnels",
  "admin.funnels.desc": "Build sales funnels with reusable steps.",
  "admin.funnels.new": "New funnel",
  "admin.funnels.edit": "Edit funnel",
  "admin.funnels.empty": "No funnels yet. Create your first one.",
  "admin.funnels.steps": "{n} steps",
  "admin.funnels.name": "Name",
  "admin.funnels.description": "Description",
  "admin.funnels.status": "Status",
  "admin.funnels.nameRequired": "Name required",
  "admin.funnels.created": "Funnel created with default steps",
  "admin.funnels.updated": "Funnel updated",
  "admin.funnels.confirmDelete": "Delete funnel and all its steps?",
  "funnel.status.draft": "Draft",
  "funnel.status.active": "Active",
  "funnel.status.archived": "Archived",
  "funnel.step.landing": "Landing",
  "funnel.step.offer": "Offer",
  "funnel.step.checkout": "Checkout",
  "funnel.step.thank_you": "Thank You",

  // Admin — services
  "admin.services.title": "Services",
  "admin.services.desc": "{s} services across {c} categories",
  "admin.services.new": "New service",
  "admin.services.edit": "Edit service",
  "admin.services.empty": "No services yet.",
  "admin.services.col.name": "Name",
  "admin.services.col.category": "Category",
  "admin.services.col.price": "Price",
  "admin.services.col.funnels": "Funnels",
  "admin.services.col.active": "Active",
  "admin.services.priceLabel": "Price (USD)",
  "admin.services.category": "Category",
  "admin.services.chooseCategory": "Choose…",
  "admin.services.attachFunnels": "Attach to funnels",
  "admin.services.activeLabel": "Active (visible to customers)",
  "admin.services.active": "Active",
  "admin.services.inactive": "Inactive",
  "admin.services.saved": "Saved",
  "admin.services.deleted": "Deleted",
  "admin.services.confirmDelete": "Delete service?",

  // Admin — payments
  "admin.payments.title": "Payments",
  "admin.payments.desc": "Track transactions and revenue.",
  "admin.payments.totalRevenue": "Total revenue",
  "admin.payments.successful": "Successful payments",
  "admin.payments.pending": "Pending",
  "admin.payments.transactions": "Transactions",
  "admin.payments.empty": "No transactions.",
  "admin.payments.col.customer": "Customer",
  "admin.payments.col.plan": "Plan",
  "admin.payments.col.amount": "Amount",
  "admin.payments.col.status": "Status",
  "admin.payments.col.date": "Date",
  "admin.payments.all": "All",
  "payment.status.pending": "Pending",
  "payment.status.succeeded": "Succeeded",
  "payment.status.failed": "Failed",
  "payment.status.refunded": "Refunded",

  // Admin — analytics
  "admin.analytics.title": "Analytics",
  "admin.analytics.desc": "Conversion funnel, revenue trends, and lead sources.",
  "admin.analytics.funnel": "Conversion funnel",
  "admin.analytics.monthlyRevenue": "Monthly revenue",
  "admin.analytics.bySource": "Leads by source",
  "admin.analytics.noLeads": "No leads yet.",

  // Admin — notifications
  "admin.notif.title": "Notifications",
  "admin.notif.unread": "{n} unread",
  "admin.notif.markAll": "Mark all read",
  "admin.notif.markRead": "Mark read",
  "admin.notif.allRead": "All marked as read",
  "admin.notif.empty": "No notifications yet.",
  "admin.notif.new": "NEW",

  // Admin — users
  "admin.users.title": "Users & Roles",
  "admin.users.desc": "Manage who can access the admin dashboard.",
  "admin.users.permissions": "Permissions model",
  "admin.users.adminDesc": "full access to leads, funnels, services, payments, settings.",
  "admin.users.clientDesc": "default role for new signups. No admin access.",
  "admin.users.note": "To promote a user to admin, ask them to sign up first, then update their role here.",
  "admin.users.col.userId": "User ID",
  "admin.users.col.roles": "Roles",
  "admin.users.col.you": "You?",
  "admin.users.you": "You",
  "admin.users.empty": "No users.",

  // Admin — settings
  "admin.settings.title": "Settings",
  "admin.settings.desc": "Integrations and notification preferences.",
  "admin.settings.whatsapp": "WhatsApp",
  "admin.settings.whatsappDesc": "Number used for the floating WhatsApp CTA.",
  "admin.settings.whatsappLabel": "WhatsApp number (e.g. +201234567890)",
  "admin.settings.email": "Email",
  "admin.settings.emailDesc": "Contact email used in the footer and lead replies.",
  "admin.settings.emailLabel": "Contact email",
  "admin.settings.webhook": "Webhook",
  "admin.settings.webhookDesc": "Outbound webhook URL fired when a new lead is captured.",
  "admin.settings.webhookLabel": "Webhook URL",
  "admin.settings.gateway": "Payment gateway",
  "admin.settings.gatewayDesc": "Stripe publishable key (safe to expose).",
  "admin.settings.stripeLabel": "Stripe publishable key",
  "admin.settings.stripeNote": "Stripe secret key is stored securely as a backend secret, not here.",
  "admin.settings.notifs": "Notifications",
  "admin.settings.notifsDesc": "Get notified when something happens.",
  "admin.settings.newLead": "New lead alerts",
  "admin.settings.newPayment": "New payment alerts",
  "admin.settings.saved": "Settings saved",
};

const ar: Dict = {
  "brand.name": "وميض",
  "nav.home": "الرئيسية",
  "nav.about": "من نحن",
  "nav.contact": "تواصل معنا",
  "nav.signIn": "تسجيل الدخول",
  "nav.dashboard": "لوحة التحكم",
  "nav.getStarted": "ابدأ الآن",

  "hero.title": "أطلق إمكاناتك الكاملة",
  "hero.subtitle": "نساعدك على بناء الثقة، صقل مهاراتك، والازدهار في عالم الإنترنت.",
  "hero.cta.primary": "ابدأ الآن",

  "flash.badge": "🔥 عرض محدود",
  "flash.title": "وفّر 40٪ على الباقات السنوية",
  "flash.endsIn": "ينتهي خلال",
  "flash.days": "يوم",
  "flash.hours": "ساعة",
  "flash.minutes": "دقيقة",
  "flash.seconds": "ثانية",

  "support.title": "دعمنا لك",
  "support.service.title": "الخدمات",
  "support.service.f1": "استراتيجية التسويق وشراء الإعلانات",
  "support.service.f2": "استراتيجية المحتوى وصناعته",
  "support.service.f3": "المواقع وصفحات الهبوط",
  "support.service.f4": "أتمتة الشات بوت",
  "support.service.note": "وقتك ضيق؟ دعنا نتولى الأمر — اسألنا عن خدماتنا.",
  "support.courses.title": "الكورسات",
  "support.courses.f1": "برنامج تسريع الفريلانسر (FAP)",
  "support.courses.f2": "إطلاق منتج رقمي (DPL)",
  "support.courses.f3": "التجارة الإلكترونية",
  "support.courses.f4": "Mini SaaS",
  "support.courses.f5": "نشر قصص الأطفال (AI)",
  "support.courses.f6": "التسويق",
  "support.courses.f7": "إدارة الوقت",
  "support.courses.note": "تحب تتعلم وتمسك زمام الأمور؟ اطّلع على كورساتنا.",
  "support.school.title": "الأكاديمية",
  "support.school.f1": "التعلم",
  "support.school.f2": "الاستشارات",
  "support.school.f3": "الدعم المستمر",
  "support.school.note": "جاهز للتعلم والحصول على إرشاد خبير؟ انضم لأكاديميتنا اليوم.",

  "career.title": "مصممة لدعم كل خطوة في رحلتك المهنية",
  "career.cta": "تواصل معنا",

  "about.eyebrow": "من نحن",
  "about.title": "فريق مكرّس لنمو حياتك المهنية",
  "about.body": "نحن مجموعة من مستشاري المسار المهني والمدربين والمحترفين، يجمعنا هدف واحد: مساعدة الطموحين على تحويل الغموض إلى فرصة.",
  "about.cta": "تواصل معنا",

  "philosophy.title": "فلسفتنا",
  "philosophy.body": "تعاوني. عملي. مدفوع بالنتائج. نؤمن أن النمو المهني ليس مقاسًا واحدًا للجميع. لذلك يجمع تدريبنا بين الوضوح والثقة والتنفيذ — لمساعدتك على الانتقال من مكانك اليوم إلى حيث تريد أن تكون غدًا.",

  "diff.title": "الفرق الذي ستشعر به",
  "diff.tailored.title": "نهج مخصص",
  "diff.tailored.body": "كل جلسة مصممة حول أهدافك الفريدة — لا نصائح عامة، فقط استراتيجيات تنجح معك.",
  "diff.proven.title": "نتائج مثبتة",
  "diff.proven.body": "حصل عملاؤنا على عروض في شركات ناشئة ووكالات وشركات عالمية — بسرعة أكبر وثقة أقوى.",
  "diff.real.title": "قصص حقيقية",
  "diff.real.body": "استمع لمحترفين انتقلوا من الغموض إلى الوضوح والنجاح من خلال تدريبنا.",

  "workshops.title": "ورش العمل القادمة",
  "workshops.w1.title": "إتقان مقابلة العمل",
  "workshops.w1.body": "تعلم كيف تنظم إجاباتك، تتعامل مع الأسئلة الصعبة، وتقدم قصتك بثقة.",
  "workshops.w2.title": "بناء سيرة ذاتية مميزة",
  "workshops.w2.body": "إرشاد خطوة بخطوة لإنشاء ملف تقديم يلفت أنظار المسؤولين عن التوظيف.",
  "workshops.w3.title": "تحولات مهنية بثقة",
  "workshops.w3.body": "استراتيجيات عملية لتغيير الأدوار أو الصناعات دون فقدان الزخم.",

  "testimonials.title": "قصص حقيقية من مجتمعنا",
  "t1.quote": "كنت تائهًا وغير متأكد من خطوتي القادمة. العمل مع وميض أعطاني الوضوح وخطة عمل واضحة. خلال شهرين انتقلت لدور جديد ممتع ويتماشى مع نقاط قوتي.",
  "t1.name": "محمد ر.",
  "t1.role": "متخصص تسويق ← إدارة منتج",
  "t2.quote": "التدريب جمع بين الصراحة والبنية والدفء الحقيقي. أخيرًا أشعر أنني أتحكم في مسار حياتي المهنية.",
  "t2.name": "ليلى ح.",
  "t2.role": "مصممة ← مصممة منتج أولى",
  "t3.quote": "خلال أسابيع أصبح لدي سيرة ذاتية أقوى، قصة أوضح، وثلاث مقابلات مرتبة. تستحق كل دقيقة.",
  "t3.name": "ديفيد س.",
  "t3.role": "مهندس ← قائد تقني",

  "pricing.eyebrow": "الأسعار",
  "pricing.title": "باقات تدعم رحلتك",
  "pricing.subtitle": "ابدأ مجانًا. توسّع مع نموك. ألغِ في أي وقت.",
  "pricing.popular": "الأكثر شيوعًا",
  "pricing.basic.name": "أساسي",
  "pricing.basic.tagline": "للمؤسسين الأفراد والفرق الصغيرة",
  "pricing.basic.price": "$49",
  "pricing.pro.name": "احترافي",
  "pricing.pro.tagline": "للأعمال النامية",
  "pricing.pro.price": "$149",
  "pricing.ent.name": "مؤسسات",
  "pricing.ent.tagline": "حلول مخصصة للمؤسسات",
  "pricing.ent.price": "$499",
  "pricing.month": "/شهر",
  "pricing.choose": "اختر الباقة",
  "pricing.feat.leads": "عميل محتمل / شهر",
  "pricing.feat.funnels": "قمع",
  "pricing.feat.automation": "سير عمل",
  "pricing.feat.support.email": "دعم بالبريد",
  "pricing.feat.support.priority": "دعم أولوية",
  "pricing.feat.support.dedicated": "مدير حساب مخصص",
  "pricing.feat.analytics": "تحليلات متقدمة",
  "pricing.feat.whatsapp": "تكامل واتساب",
  "pricing.feat.webhook": "أتمتة n8n / Webhook",
  "pricing.feat.unlimited": "غير محدود",

  "lead.eyebrow": "تواصل معنا",
  "lead.title": "لنبنِ الاستراتيجية التي توصلك للوظيفة",
  "lead.subtitle": "اترك بياناتك — سنرد خلال 24 ساعة.",
  "lead.name": "الاسم الكامل",
  "lead.email": "البريد الإلكتروني",
  "lead.phone": "الهاتف (مع رمز الدولة)",
  "lead.message": "أخبرنا عن أهدافك",
  "lead.submit": "تواصل معنا",
  "lead.whatsapp": "أو راسلنا على واتساب",
  "lead.success": "شكرًا! تم استلام طلبك.",
  "lead.error": "حدث خطأ. حاول مجددًا.",
  "lead.invalid": "يرجى إدخال الاسم وبريد إلكتروني صحيح.",

  "finalCta.title": "جاهز للخطوة التالية؟",
  "finalCta.body": "لنبنِ الاستراتيجية التي توصلك للوظيفة.",
  "finalCta.button": "تواصل معنا",

  "contact.eyebrow": "تواصل معنا",
  "contact.title": "لنتحدث عن خطوتك المهنية القادمة",
  "contact.subtitle": "عندك سؤال عن التدريب، الأسعار، أو الباقة المناسبة لك؟ تواصل معنا وسنرد خلال 24 ساعة.",
  "contact.name": "الاسم",
  "contact.email": "البريد الإلكتروني",
  "contact.message": "الرسالة",
  "contact.send": "إرسال الرسالة",

  "follow.title": "تابع رحلتنا",
  "follow.subtitle": "خذ إلهامك ونصائح مهنية عملية من قنواتنا الاجتماعية.",
  "follow.facebook.title": "فيسبوك",
  "follow.facebook.body": "نقاشات المجتمع، جلسات مباشرة، وتحديثات الفعاليات.",
  "follow.instagram.title": "إنستجرام",
  "follow.instagram.body": "نصائح مهنية يومية، كواليس، وقصص نجاح العملاء.",
  "follow.linkedin.title": "لينكدإن",
  "follow.linkedin.body": "تحديثات احترافية، موارد مهنية، واتجاهات الصناعة.",

  "urgency.viewing": "شخص يشاهد هذا العرض الآن",

  "footer.about": "من نحن",
  "footer.services": "الخدمات",
  "footer.resources": "الموارد",
  "footer.rights": "شركتك. جميع الحقوق محفوظة. © 2025",

  "auth.signIn": "تسجيل الدخول",
  "auth.signUp": "إنشاء حساب",
  "auth.email": "البريد الإلكتروني",
  "auth.password": "كلمة المرور",
  "auth.signInBtn": "دخول",
  "auth.signUpBtn": "إنشاء حساب",
  "auth.toggle.toSignUp": "ليس لديك حساب؟ سجّل",
  "auth.toggle.toSignIn": "لديك حساب؟ سجّل دخول",
  "auth.signOut": "تسجيل الخروج",

  "dash.title": "لوحة تحكم المسؤول",
  "dash.leads": "العملاء المحتملون",
  "dash.payments": "المدفوعات",
  "dash.analytics": "التحليلات",
  "dash.totalLeads": "إجمالي العملاء",
  "dash.newLeads": "عملاء جدد",
  "dash.converted": "تم التحويل",
  "dash.revenue": "الإيرادات",
  "dash.status.new": "جديد",
  "dash.status.contacted": "تم التواصل",
  "dash.status.converted": "تم التحويل",
  "dash.status.lost": "مفقود",
  "dash.notAdmin": "ليس لديك صلاحية مسؤول. اطلب من مسؤول منحك الدور.",

  "checkout.title": "الدفع",
  "checkout.processing": "جارٍ التوجيه إلى الدفع الآمن…",
  "checkout.thanks.title": "شكرًا لشرائك!",
  "checkout.thanks.subtitle": "تم تأكيد الدفع. سنتواصل قريبًا بتفاصيل الانطلاق.",
  "checkout.thanks.cta": "العودة للرئيسية",
  "checkout.cancel.title": "تم إلغاء الدفع",
  "checkout.cancel.subtitle": "لم يتم خصم أي مبلغ. هل تود المحاولة مجددًا؟",
  "checkout.cancel.cta": "عرض الباقات",
};

const dicts: Record<Lang, Dict> = { en, ar };

interface I18nContextValue {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const I18nContext = createContext<I18nContextValue | undefined>(undefined);

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    if (typeof window === "undefined") return "en";
    return (localStorage.getItem("lang") as Lang) || "en";
  });

  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    localStorage.setItem("lang", lang);
  }, [lang, dir]);

  const setLang = (l: Lang) => setLangState(l);
  const t = (key: string) => dicts[lang][key] ?? dicts.en[key] ?? key;

  return (
    <I18nContext.Provider value={{ lang, setLang, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useI18n = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
};
