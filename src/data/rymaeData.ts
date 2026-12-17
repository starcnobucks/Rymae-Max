export type DetailKey =
  | 'nexus'
  | 'node'
  | 'reform'
  | 'forme'
  | 'frame'
  | 'dialogue'
  | 'nexus-ops'
  | 'node-kiosk'
  | 'reform-forme'
  | 'frame-dialogue';

export interface DetailItem {
  key: DetailKey;
  tag: string;
  title: string;
  headline: string;
  desc: string;
  extra: string;
  serviceOption: string;
}

export const IMAGES = {
  heroMascot:
    'https://lh3.googleusercontent.com/aida/ALJJyrDzLyAAk9D06w_PHhheXzNg9la0Ug-MwY5byVmAla5HqCex-EKN_JKMagFKIyAMPcOHH1DMRegdO2bjE2jNlUvfeK2ZQ-kzsWr1CFdorO7tiH7sFedpo9EUxH6n-ytu2t7qDaZdy0Y60EJ7WIrPQOZj9jzK6i-1_QfnNSbXlI9fTAXnkPWxl-WgRMLHN37PqvCTrMhau32-GZJ1KiPzuKzyR1zxyJ4td8VJtgLr9kktz3pynucCsqBzdfjrOxdFBSidEA',
  storyPanel1:
    'https://lh3.googleusercontent.com/aida/ALJJyrBFtd6-kuqRnU35FmtpLIVZf-6ri3kh9W_kEUG0GkmmrROd8fvnAEtMLvFY72BKdJqk_1BFXyDrOGQWMmjZBWahMX8AEr08HnBLmmTCwIqRrWV6rohDoVK47eLqkJxJUC3-hPkxAOET7QVIeaNNZuDfwhkQ41hcqQOGblp3X7ylpmpztlyHXsHbPEMVUBoWrjhRv_YpXiwoFvfaZhSF1cicXNvsyyi2NmO8RtcPULlhfhrFHbt2DeKIBvyjdfE',
  storyPanel2:
    'https://lh3.googleusercontent.com/aida/ALJJyrC8BlNBHn6Cp_hPyt5OML8teFdCkIhQie2oAl2PfoTJ8b3zG3p7Wsp6DIVAubr1PUXLx-rFAKmq14Gv9PlQXwAAm3mXmGyeQ18iQ0IcYnsMAXb0IMnUN89VnxHROBane5svL3BIyxWbAP3ySZZ8fag2gHOp8YtBE7Ac8Y7M2dZmcWNZEiNXtOP8rAsahKw_iIxfMFaNIDJdL0qYNeHINtvPTJarXoEINjVPTp1O1khFa3HqRDA2qgv-CduVjh8hSmU',
  storyPanel3:
    'https://lh3.googleusercontent.com/aida/ALJJyrBcQm0a5xEgqacS-P2a7xQF69NymUGtx4Oa5oM3EWF26-YzOuyNDsy3hGz0v9suJ29rRCxEVuoxceQICq5a7XcZCvtI8i7F4rRT3nkbnBtSan80r2FeHBvJSkJWLpMvK8RwCmHyS-08ymISUXixyQrVOi7Lcst-Q8_4mQ0s7WpRUrLQ6mTBaaZWqqxJv3JS8S5fukYnDJ5oERdiHmfgifQFH_PbPYIPmp1L_hEnyoY_QOj6LAQfgcoc0_T19pA',
  serviceNexus:
    'https://lh3.googleusercontent.com/aida/ALJJyrD02bbaGxq2iFhe_ZGkNa_-aqrVnP1siUBMPPjo9HI5pG22mOxdoBBWhqLODqFscXqxn32qqBndtCNNxbXaYQhf-cwRPCbsVhEPbNaiYIfmNDx5zjUBReu4-nt5EEz1KB4Abaf0YHnwiLvNpwgUaSPhE4yiw78dQHAM1uoQDsGIXwplF9sUfIG57k2vWQoRVmj-T3HV7M8OQZRTfv03Gfg3_rAHuW8cN8JlzHtEc6uqP0rHE2SQ8g',
  serviceNode:
    'https://lh3.googleusercontent.com/aida/ALJJyrArzBoBtvmdyC5lVis-7jeyIf1v4XA_-jfwBjUAeC_QkijrQG-bOaLsFes4xFnSoxbsDS7Je4S5YtCBXlzC4V5vQWxMcSJeigvoMO7_qTO3Hen_Uq9wNPRFGzq2tszNnqo2uiMKQxsTH1FBL60_066zbMmRxEAU202D2cUjh5prprUl4TVK2BjfR4vf-kZKMDmzndmROty60qmTzEtuWL5xxfZR1850_1VeOOubhbr3al6AZ1Ly',
  serviceReform:
    'https://lh3.googleusercontent.com/aida/ALJJyrCFpArvI5KdiDfwak7xDSRK-Htl9PrUQK_RR-0Rka_jj4aqjtCRj9zga7bJUwYVVwuL_C5dZGCYyghYIgPw1GsdQ5azuq9jjN9t8AMll0y3DsQwjzVkVpPWNzqL_cbSYNV8zd6BfS6JcZqm_cA2aof8j7Q6aWZyiKHh0W7vgjCtturqn-x-HFltv_g3P4lAsACOnD0hDVJSpf_SHxTdAX9HeIwJ2dODFFr3XFwOMN3OZwyTn0GESNH_',
  serviceForme:
    'https://lh3.googleusercontent.com/aida/ALJJyrD-6cchK7HRUupH2bOQ1M11A2tglgwCNeXef84hXr4h6BNV5FxyjNSZRLfmFc8sVvq31Wk0-O4dvaNhVpypwNiQuDSy1-kCpVac6GAUUnp9QudzOUXl_F8hLvurUEQP3sUsKCEdyhDPJbaEr_t6WorThKYGrCIFWt6TM-TGpw-vuddB2hs_b1xqSM1TCdg4FwPCO2zTAylhI29Hsz2uR87WPzIAyExzkx5z816sSGg22TWyypKX5g',
  serviceFrame:
    'https://lh3.googleusercontent.com/aida/ALJJyrCL4e5l3bihlxzLkjvQrUFfbyRZdljlzhIZZHQEyGk3DP_9RFuuudz4Nc-yGKySWJBtRrt0HdgRBhpZmOBTdWMyooxRmq6NH67L_7_VKfkbHiZ0U8M3lAvef1NXnY5uUVVFocxa2t1Vzz-newSyXpXYaf2ciFueniZBYoR8QEK8P5ZezaIRQYkkEUhih9ZPPSXfu3oYl3cWjQLXFfITtsYGkdsaM-nhOcO7XLw0OUceXpO2eWH3',
  serviceDialogue:
    'https://lh3.googleusercontent.com/aida/ALJJyrAUZN9It0aD6T0bszRB3CxMIp5V3IlHw3aS3bsLB194ba5wuF6bttGxd8Da1vzcM4MblmNS8Li9ehQPmWn3Vl3Yr6VhrnF1t-TfN2CiU5600PesWoPgo4tRMHhiH8F443G4bXqG-YiwU5zkB8APlSczQLdEuIkQ8dN49r3wrxv-8mXQvpuKFIISnEeB32guzu1xuFxsJ2QtEUPs82x1iqDpZWWq0o0fZVKGsRjCcZIp7rfvTf-xgzVO0A',
  footerSticker:
    'https://lh3.googleusercontent.com/aida/ALJJyrAHkX_AJuWi_7v9cQTF5SB5XKjf42eIk4ZyKwxHI99qXMJ6hf8qTuNDSblv-E7ucfRgtJt2zf9Y1xjJn4outASjxHr1qv6LFhpguuGGKR5bISyQD74dROK5QkBXO45ilWE-mhSmq01I7dMdvdQrmIlycbyur8hAF3kR_hcWWXHhGi5rtPoIWePisV56EBnW-4RsOCzTKnwHjA6DuHkzDQuD9ozta10itcI9B6cCrytQEZmYJacCxwBKLM8LacY',
} as const;

export const MODAL_DATA: Record<DetailKey, DetailItem> = {
  nexus: {
    key: 'nexus',
    tag: '01 — NEXUS // MULTI-AGENT AI SYSTEMS',
    title: 'NEXUS',
    headline: 'SPECIALISED AGENTS THAT WORK TOGETHER.',
    desc: 'We build collaborating AI agents for business operations, research, customer support, sales workflows, and automation.',
    extra:
      'CONCRETE EXAMPLE: Ops, Research & Sales agents triaging support tickets, drafting proposals, and syncing CRM records automatically.',
    serviceOption: 'NEXUS',
  },
  node: {
    key: 'node',
    tag: '02 — NODE // AI-POWERED KIOSKS',
    title: 'NODE',
    headline: 'INTELLIGENT IN-STORE KIOSKS.',
    desc: 'We help businesses set up interactive physical kiosks with embedded AI, voice interfaces, customer assistance, and product discovery.',
    extra:
      'CONCRETE EXAMPLE: Retail & lobby kiosks answering customer questions by voice, checking live inventory, and guiding product selection.',
    serviceOption: 'NODE',
  },
  reform: {
    key: 'reform',
    tag: '03 — RE:FORM // BRAND REINVENTION',
    title: 'RE:FORM',
    headline: 'MODERNISE YOUR IDENTITY.',
    desc: 'We modernise existing business identities through branding, visual design, logo systems, brand positioning, and contemporary communication.',
    extra:
      'CONCRETE EXAMPLE: Refreshing legacy marks, typography, and messaging into a cohesive, modern brand identity system.',
    serviceOption: 'RE:FORM',
  },
  forme: {
    key: 'forme',
    tag: '04 — FORME // SUSTAINABLE PACKAGING',
    title: 'FORME',
    headline: 'ECO-CONSCIOUS PACKAGING THAT SELLS.',
    desc: 'We design aesthetic, environmentally conscious product packaging, labels, material selection, and packaging production coordination.',
    extra:
      'CONCRETE EXAMPLE: FSC-certified tactile boxes, soy-ink labels, material sourcing, and vendor-ready dielines.',
    serviceOption: 'FORME',
  },
  frame: {
    key: 'frame',
    tag: '05 — FRAME // WEBSITE DEVELOPMENT',
    title: 'FRAME',
    headline: 'FAST WEBSITES & WEB APPS.',
    desc: 'We build professional business websites, e-commerce stores, landing pages, portfolios, and custom web applications.',
    extra:
      'CONCRETE EXAMPLE: High-converting e-commerce storefronts, product launch pages, and custom client portals.',
    serviceOption: 'FRAME',
  },
  dialogue: {
    key: 'dialogue',
    tag: '06 — DIALOGUE // AI CHATBOTS',
    title: 'DIALOGUE',
    headline: '24/7 CONVERSATIONAL ASSISTANTS.',
    desc: 'We develop customer-support chatbots, WhatsApp assistants, website assistants, RAG-powered knowledge bots, and lead-generation conversational systems.',
    extra:
      'CONCRETE EXAMPLE: WhatsApp & web assistants trained on your documentation to resolve support tickets and qualify leads 24/7.',
    serviceOption: 'DIALOGUE',
  },
  'nexus-ops': {
    key: 'nexus-ops',
    tag: '01 // NEXUS MULTI-AGENT AI',
    title: 'MULTI-AGENT OPS & SALES DESK',
    headline: 'COLLABORATING AGENTS FOR DAILY OPERATIONS',
    desc: 'A coordinated multi-agent workflow where intake, research, and CRM agents qualify inbound leads and prepare client-ready briefs.',
    extra: 'DELIVERABLES: Agent orchestration · CRM sync · Human-in-the-loop approval',
    serviceOption: 'NEXUS',
  },
  'node-kiosk': {
    key: 'node-kiosk',
    tag: '02 // NODE AI KIOSKS',
    title: 'RETAIL VOICE & DISCOVERY KIOSK',
    headline: 'EMBEDDED AI FOR PHYSICAL SPACES',
    desc: 'Touchscreen + voice-enabled retail kiosk helping shoppers find products, compare specs, and check real-time stock.',
    extra: 'DELIVERABLES: Kiosk hardware setup · Voice interface · Live inventory API',
    serviceOption: 'NODE',
  },
  'reform-forme': {
    key: 'reform-forme',
    tag: '03–04 // RE:FORM × FORME',
    title: 'MODERN IDENTITY & ECO PACKAGING',
    headline: 'BRAND REFRESH + SUSTAINABLE PRODUCTION',
    desc: 'End-to-end visual rebrand paired with recyclable packaging structures, soy-ink labels, and print-vendor coordination.',
    extra: 'DELIVERABLES: Logo & brand book · Eco material spec · Print-ready dielines',
    serviceOption: 'RE:FORM',
  },
  'frame-dialogue': {
    key: 'frame-dialogue',
    tag: '05–06 // FRAME × DIALOGUE',
    title: 'E-COMMERCE & WHATSAPP RAG BOT',
    headline: 'CONVERSION STOREFRONT + 24/7 ASSISTANT',
    desc: 'Custom web storefront paired with a RAG-powered WhatsApp and web chatbot trained on product catalogues and order policies.',
    extra: 'DELIVERABLES: Custom storefront · RAG knowledge base · WhatsApp & web bot',
    serviceOption: 'FRAME',
  },
};

export const SERVICE_OPTIONS = [
  { value: 'Full Modernisation Suite', label: 'Full Modernisation Suite (All 6 Services)' },
  { value: 'NEXUS', label: '01 — NEXUS (Multi-Agent AI Systems)' },
  { value: 'NODE', label: '02 — NODE (AI-Powered Kiosks)' },
  { value: 'RE:FORM', label: '03 — RE:FORM (Brand Reinvention)' },
  { value: 'FORME', label: '04 — FORME (Sustainable Packaging)' },
  { value: 'FRAME', label: '05 — FRAME (Website Development)' },
  { value: 'DIALOGUE', label: '06 — DIALOGUE (AI Chatbots)' },
] as const;

export const CAPABILITY_PILLARS = [
  {
    key: 'nexus' as DetailKey,
    name: 'NEXUS',
    summary: 'Multi-agent AI for ops, sales & support.',
    containerClass: 'bg-electric-cyan text-ink-black border-4 border-ink-black comic-shadow-pink -rotate-1',
    badgeClass: 'bg-ink-black text-acid-lime comic-shadow-pink -rotate-2',
    textClass: 'text-ink-black',
    delayMs: 0,
  },
  {
    key: 'node' as DetailKey,
    name: 'NODE',
    summary: 'AI-powered voice & retail kiosks.',
    containerClass: 'bg-neon-pink text-ink-black border-4 border-ink-black comic-shadow-lime rotate-1',
    badgeClass: 'bg-ink-black text-neon-pink comic-shadow-lime rotate-1',
    textClass: 'text-ink-black',
    delayMs: 90,
  },
  {
    key: 'reform' as DetailKey,
    name: 'RE:FORM',
    summary: 'Brand reinvention & logo systems.',
    containerClass: 'bg-electric-violet text-comic-white border-4 border-ink-black comic-shadow-lime -rotate-1',
    badgeClass: 'bg-acid-lime text-ink-black border-2 border-ink-black comic-shadow-ink rotate-2',
    textClass: 'text-comic-white',
    delayMs: 180,
  },
  {
    key: 'forme' as DetailKey,
    name: 'FORME',
    summary: 'Sustainable packaging & production.',
    containerClass: 'bg-acid-lime text-ink-black border-4 border-ink-black comic-shadow-violet rotate-1',
    badgeClass: 'bg-ink-black text-electric-cyan comic-shadow-violet -rotate-1',
    textClass: 'text-ink-black',
    delayMs: 270,
  },
  {
    key: 'frame' as DetailKey,
    name: 'FRAME',
    summary: 'Websites, stores & custom web apps.',
    containerClass: 'bg-deep-purple text-comic-white border-4 border-electric-cyan comic-shadow-pink -rotate-1',
    badgeClass: 'bg-electric-cyan text-ink-black border-2 border-ink-black comic-shadow-ink rotate-1',
    textClass: 'text-comic-white',
    delayMs: 360,
  },
  {
    key: 'dialogue' as DetailKey,
    name: 'DIALOGUE',
    summary: 'WhatsApp, RAG & support chatbots.',
    containerClass: 'bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-lime rotate-1',
    badgeClass: 'bg-electric-violet text-comic-white border-2 border-ink-black comic-shadow-lime -rotate-1',
    textClass: 'text-ink-black',
    delayMs: 450,
  },
] as const;

export type ExperimentCategory = 'all' | 'ai' | 'kiosks' | 'brand' | 'web';

export interface ExperimentCardData {
  key: DetailKey;
  category: Exclude<ExperimentCategory, 'all'>;
  colSpan: string;
  cardClass: string;
  imgBorderClass: string;
  image: string;
  alt: string;
  tag: string;
  tagClass: string;
  cta: string;
  ctaClass: string;
  title: string;
  titleClass: string;
  desc: string;
  delayMs: number;
}

export const EXPERIMENT_FILTERS: { value: ExperimentCategory; label: string }[] = [
  { value: 'all', label: 'ALL' },
  { value: 'ai', label: 'MULTI-AGENT AI' },
  { value: 'kiosks', label: 'AI KIOSKS' },
  { value: 'brand', label: 'BRAND & PACKAGING' },
  { value: 'web', label: 'WEB & CHATBOTS' },
];

export const EXPERIMENT_CARDS: ExperimentCardData[] = [
  {
    key: 'nexus-ops',
    category: 'ai',
    colSpan: 'md:col-span-7',
    cardClass: 'bg-comic-white text-ink-black border-4 border-ink-black comic-shadow-lime',
    imgBorderClass: 'border-b-4 border-ink-black bg-near-black-violet',
    image: IMAGES.serviceNexus,
    alt: 'Multi-Agent Ops and Sales Desk',
    tag: '01 // NEXUS MULTI-AGENT AI',
    tagClass: 'bg-acid-lime text-ink-black border-2 border-ink-black',
    cta: 'LAUNCH CASE ↗',
    ctaClass: 'bg-ink-black text-acid-lime border-2 border-acid-lime',
    title: 'MULTI-AGENT OPS & SALES DESK',
    titleClass: 'text-ink-black',
    desc: 'Specialised AI agents collaborating across lead qualification, research briefs, support triage, and CRM updates.',
    delayMs: 0,
  },
  {
    key: 'node-kiosk',
    category: 'kiosks',
    colSpan: 'md:col-span-5',
    cardClass: 'bg-near-black-violet text-comic-white border-4 border-electric-cyan comic-shadow-pink',
    imgBorderClass: 'border-b-4 border-electric-cyan bg-deep-purple',
    image: IMAGES.serviceNode,
    alt: 'Retail Voice and Discovery Kiosk',
    tag: '02 // NODE AI KIOSKS',
    tagClass: 'bg-electric-cyan text-ink-black border-2 border-ink-black',
    cta: 'INSPECT KIOSK ↗',
    ctaClass: 'bg-acid-lime text-ink-black border-2 border-ink-black',
    title: 'RETAIL VOICE & DISCOVERY KIOSK',
    titleClass: 'text-acid-lime',
    desc: 'In-store touchscreen kiosk with voice search, live inventory lookup, and guided product assistance.',
    delayMs: 120,
  },
  {
    key: 'reform-forme',
    category: 'brand',
    colSpan: 'md:col-span-5',
    cardClass: 'bg-near-black-violet text-comic-white border-4 border-neon-pink comic-shadow-violet',
    imgBorderClass: 'border-b-4 border-neon-pink bg-deep-purple',
    image: IMAGES.serviceForme,
    alt: 'Modern Identity and Eco Packaging',
    tag: '03–04 // RE:FORM × FORME',
    tagClass: 'bg-neon-pink text-ink-black border-2 border-ink-black',
    cta: 'VIEW REBRAND ↗',
    ctaClass: 'bg-comic-white text-ink-black border-2 border-ink-black',
    title: 'MODERN IDENTITY & ECO PACKAGING',
    titleClass: 'text-electric-cyan',
    desc: 'Complete logo and visual system refresh paired with FSC-certified, soy-ink packaging and production dielines.',
    delayMs: 0,
  },
  {
    key: 'frame-dialogue',
    category: 'web',
    colSpan: 'md:col-span-7',
    cardClass: 'bg-acid-lime text-ink-black border-4 border-ink-black comic-shadow-pink',
    imgBorderClass: 'border-b-4 border-ink-black bg-near-black-violet',
    image: IMAGES.serviceFrame,
    alt: 'E-Commerce Storefront and WhatsApp RAG Bot',
    tag: '05–06 // FRAME × DIALOGUE',
    tagClass: 'bg-ink-black text-acid-lime border-2 border-acid-lime',
    cta: 'INSPECT BUILD ↗',
    ctaClass: 'bg-neon-pink text-ink-black border-2 border-ink-black',
    title: 'E-COMMERCE & WHATSAPP RAG BOT',
    titleClass: 'text-ink-black',
    desc: 'Custom e-commerce storefront integrated with a 24/7 WhatsApp and website assistant trained on product docs.',
    delayMs: 120,
  },
];
