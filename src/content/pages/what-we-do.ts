import type { CompanyId } from "@/content/site";
import type { L10n } from "@/i18n/config";

/**
 * Home "What we do" (oil drops) and "Where we're heading". Source: the Group's investor presentation (2026),
 * pages 4 (positioning), 5 (track record), 6 (integrated business model), 7 (operating segments), slide on industry
 * trends and human capital. The owner confirmed on 2026-12-13 that these figures may be published.
 */

export const whatWeDoHeading = {
  eyebrow: { en: "What we do", ar: "ماذا نقدّم" } as L10n,
  title: {
    en: "One Qatari group across the oil and gas value chain.",
    ar: "مجموعة قطرية واحدة على امتداد سلسلة القيمة في قطاع النفط والغاز.",
  } as L10n,
};

export type WhatStep =
  | {
      kind: "group";
      id: "group";
      label: L10n;
      drop: L10n;
      title: L10n;
      body: L10n;
      pillars: L10n[];
    }
  | {
      kind: "segment";
      id: "epic" | "inspection" | "trading";
      label: L10n;
      drop: L10n;
      title: L10n;
      lead: L10n;
      items: L10n[];
      companies: CompanyId[];
    }
  | {
      kind: "together";
      id: "together";
      label: L10n;
      drop: L10n;
      title: L10n;
      body: L10n;
      figures: { value: string; label: L10n }[];
    };

export const whatSteps: WhatStep[] = [
  {
    kind: "group",
    id: "group",
    label: { en: "The Group", ar: "المجموعة" },
    drop: { en: "Al-Ahed Holding", ar: "العهد القابضة" },
    title: { en: "Al-Ahed Holding", ar: "العهد القابضة" },
    body: {
      en: "A 100% Qatari owned and managed group, focused solely on the energy sector since 1975. Its four fully owned companies cover the oil and gas value chain, from offshore to onshore.",
      ar: "مجموعة قطرية بالكامل ملكيةً وإدارةً، تكرّس أعمالها لقطاع الطاقة وحده منذ عام 1975. وتغطي شركاتها الأربع، المملوكة لها بالكامل، سلسلة القيمة في قطاع النفط والغاز، من المشاريع البحرية إلى البرية.",
    },
    pillars: [
      { en: "Focused solely on energy since 1975", ar: "تركيز كامل على قطاع الطاقة منذ عام 1975" },
      { en: "Services from offshore to onshore projects", ar: "خدمات تمتد من المشاريع البحرية إلى البرية" },
      { en: "Strong historical cash-flow generation", ar: "سجل تاريخي قوي في توليد التدفقات النقدية" },
      { en: "100% Qatari owned and managed", ar: "قطرية بالكامل ملكيةً وإدارةً" },
    ],
  },
  {
    kind: "segment",
    id: "epic",
    label: { en: "Projects & maintenance", ar: "المشاريع والصيانة" },
    drop: { en: "EPIC & maintenance", ar: "المشاريع والصيانة" },
    title: { en: "EPIC, maintenance & shutdown services", ar: "خدمات المشاريع والصيانة وعمليات الإيقاف" },
    lead: { en: "Execution-driven projects and services.", ar: "مشاريع وخدمات تنفيذية." },
    items: [
      { en: "EPIC, PCI and EPC-related projects", ar: "مشاريع الهندسة والتوريد والتركيب والتشغيل وما يرتبط بها (EPIC وPCI وEPC)" },
      { en: "Preventive and corrective maintenance", ar: "الصيانة الوقائية والتصحيحية" },
      { en: "Shutdown and turnaround services", ar: "خدمات الإيقاف والصيانة الشاملة" },
    ],
    companies: ["dopet"],
  },
  {
    kind: "segment",
    id: "inspection",
    label: { en: "Inspection & manpower", ar: "الفحص والقوى العاملة" },
    drop: { en: "Inspection & manpower", ar: "الفحص والقوى العاملة" },
    title: { en: "Inspection & manpower services", ar: "خدمات الفحص والقوى العاملة" },
    lead: { en: "Call-off and on-demand contracts and services.", ar: "عقود إطارية وخدمات عند الطلب." },
    items: [
      { en: "Technical manpower supply", ar: "توفير القوى العاملة الفنية" },
      { en: "Conventional and advanced NDT inspection", ar: "الاختبارات غير الإتلافية التقليدية والمتقدمة" },
      { en: "Coating and corrosion inspection", ar: "فحص الطلاءات والتآكل" },
      { en: "Rope access services", ar: "خدمات الوصول بالحبال" },
      { en: "Manpower services and equipment supply", ar: "خدمات القوى العاملة وتوريد المعدات" },
    ],
    companies: ["pemco", "dopet"],
  },
  {
    kind: "segment",
    id: "trading",
    label: { en: "Trading & workshops", ar: "التجارة والورش" },
    drop: { en: "Trading & workshops", ar: "التجارة والورش" },
    title: { en: "Trading & workshop activities", ar: "الأنشطة التجارية وأعمال الورش" },
    lead: {
      en: "Locally available products and services for leading international industrial and safety brands.",
      ar: "منتجات علامات عالمية رائدة في مجالي الصناعة والسلامة وخدماتها، متاحة محليًا.",
    },
    items: [
      { en: "Trading activities", ar: "الأنشطة التجارية" },
      { en: "OEM product repair at authorised service centres", ar: "إصلاح منتجات الشركات المصنّعة الأصلية في مراكز خدمة معتمدة" },
      {
        en: "Workshop repairs: electrical, valves, plant and machinery, pumps",
        ar: "الإصلاحات في الورش: الكهرباء والصمامات والمعدات والآليات والمضخات",
      },
      { en: "Scaffolding supply and installation", ar: "توريد السقالات وتركيبها" },
      { en: "Warehousing for international brands", ar: "خدمات التخزين لعلامات تجارية عالمية" },
    ],
    companies: ["aatc", "dst", "dopet"],
  },
  {
    kind: "together",
    id: "together",
    label: { en: "One integrated group", ar: "مجموعة متكاملة" },
    drop: { en: "One integrated group", ar: "مجموعة متكاملة" },
    title: { en: "One integrated group", ar: "مجموعة واحدة متكاملة" },
    body: {
      en: "Three complementary segments form one seamless operational ecosystem: shared resources, greater efficiency and complete solutions for the industry's evolving needs.",
      ar: "ثلاثة قطاعات أعمال متكاملة تشكّل منظومة تشغيلية واحدة، بموارد مشتركة وكفاءة أعلى وحلول شاملة تلبّي احتياجات الصناعة المتطورة.",
    },
    figures: [
      { value: "50+", label: { en: "Years of operations", ar: "عامًا من العمل" } },
      { value: "4", label: { en: "Fully owned companies", ar: "شركات مملوكة بالكامل" } },
      { value: "4,000+", label: { en: "Employees", ar: "موظف" } },
      { value: "95%", label: { en: "Of projects on time and in full", ar: "من المشاريع تُنجز في موعدها وبكامل نطاقها" } },
    ],
  },
];

export const deliveredBy: L10n = { en: "Delivered by", ar: "تقدّمها" };

export const heading = {
  eyebrow: { en: "Where we're heading", ar: "إلى أين نتّجه" } as L10n,
  title: {
    en: "Positioned for growth, powered by experienced management.",
    ar: "مهيّأة للنمو، بقيادة إدارة متمرّسة.",
  } as L10n,
  intro: {
    en: "Decades of experience, sector knowledge and technical excellence, applied to the technology, automation and sustainability shifts reshaping Qatar's energy and industrial sectors, with global technology partners alongside.",
    ar: "عقود من الخبرة والمعرفة بالقطاع والتميّز الفني، في خدمة تحولات التقنية والأتمتة والاستدامة التي تعيد تشكيل قطاعي الطاقة والصناعة في قطر، بالتعاون مع شركاء تقنيين عالميين.",
  } as L10n,
};

/** The five directions of the industry-trends slide. `short` labels the node on the ripples. */
export const directions: { short: L10n; title: L10n; body: L10n }[] = [
  {
    short: { en: "Transformation", ar: "التحوّل" },
    title: { en: "Energy services transformation", ar: "تحوّل خدمات الطاقة" },
    body: {
      en: "Driven by automation, efficiency and sustainability to stay competitive.",
      ar: "تحوّلٌ تقوده الأتمتة والكفاءة والاستدامة للحفاظ على القدرة التنافسية.",
    },
  },
  {
    short: { en: "Partnerships", ar: "الشراكات" },
    title: { en: "Global technology partnerships", ar: "شراكات تقنية عالمية" },
    body: {
      en: "Access to advanced tools, automation and inspection technology.",
      ar: "الوصول إلى أدوات متقدمة وتقنيات الأتمتة والفحص.",
    },
  },
  {
    short: { en: "Emerging tech", ar: "التقنيات الناشئة" },
    title: { en: "Emerging technology integration", ar: "دمج التقنيات الناشئة" },
    body: {
      en: "Better delivery and efficiency through digital inspection, advanced NDT methods and asset-life monitoring.",
      ar: "تنفيذ أفضل وكفاءة أعلى بفضل الفحص الرقمي وأساليب الاختبار غير الإتلافي المتقدمة ومراقبة عمر الأصول.",
    },
  },
  {
    short: { en: "Sustainability", ar: "الاستدامة" },
    title: { en: "Sustainability solutions", ar: "حلول الاستدامة" },
    body: {
      en: "Adoption of Net Zero Liquid Discharge (NZLD) and renewable energy solutions.",
      ar: "تبنّي حلول التصريف الصفري للسوائل (NZLD) والطاقة المتجددة.",
    },
  },
  {
    short: { en: "Agility", ar: "المرونة" },
    title: { en: "Market agility", ar: "مرونة في السوق" },
    body: {
      en: "Continuous assessment to meet evolving client, market and regulatory needs.",
      ar: "تقييم مستمر لتلبية احتياجات العملاء والسوق والمتطلبات التنظيمية المتغيرة.",
    },
  },
];

export const people = {
  title: { en: "Strength of people and leadership", ar: "قوة الكفاءات والقيادة" } as L10n,
  figures: [
    {
      value: "70+",
      unit: { en: "years", ar: "عامًا" } as L10n,
      label: {
        en: "Combined expertise of the senior leadership across energy, industry and finance",
        ar: "مجموع خبرات القيادة العليا في قطاعات الطاقة والصناعة والمال",
      } as L10n,
    },
    {
      value: "15–30",
      unit: { en: "years", ar: "عامًا" } as L10n,
      label: {
        en: "Of senior management experience in Qatar's energy and industrial markets",
        ar: "من خبرة الإدارة العليا في أسواق الطاقة والصناعة في قطر",
      } as L10n,
    },
    {
      value: "4,000+",
      label: {
        en: "Technical professionals, with continuous investment in training and development",
        ar: "من الكفاءات الفنية، مع استثمار مستمر في التدريب والتطوير",
      } as L10n,
    },
  ],
  closing: {
    en: "Deep institutional expertise built over five decades, and a senior management team with long tenure in the sector.",
    ar: "خبرة مؤسسية عميقة تراكمت على مدى خمسة عقود، وفريق إدارة عليا يتمتع بخبرة طويلة في القطاع.",
  } as L10n,
};
