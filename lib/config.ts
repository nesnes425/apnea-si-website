// Verified from the club Minimax catalogue/invoice rows on 25 November 2026.
// This item is individual swimming instruction, separate from seasonal tuition.
export const minimaxIndividualSwimmingItem = {
  organisationId: 241557,
  itemId: 12020024,
  name: "Vadnina za učenje plavanja",
} as const;

export const siteConfig = {
  y40: {
    postId: "921cbbd6-687f-479f-86fa-ffa89ff3c653",
    slug: "y40-performance-delavnica-in-izlet-2027",
    anchor: "prijava-y40",
    performanceUpnLimit: 14,
    performanceWaitlistCc: "samo.jeranko@apnea.si",
    options: [
      { id: "performance", label: "Performance delavnica", when: "7. in 8. februarja 2027" },
      { id: "izlet", label: "Enodnevni izlet", when: "8. februarja 2027, 12.00–16.00" },
    ],
  },
  name: "Apnea Slovenija",
  url: "https://www.apnea.si",
  email: "info@apnea.si",
  phone: "+386 41 874 187",
  // Club identity/TRR: hub posel/business-context.md, verified 19 October 2026.
  tuitionBank: {
    name: "Športno društvo Apnea Slovenija",
    address: "Saveljska cesta 70A",
    city: "1000 Ljubljana",
    iban: "SI56040000277781751",
    purposeCode: "OTHR",
  },
  description:
    "Največja šola prostega potapljanja v Sloveniji. SSI tečaji, treningi in klubsko potapljanje.",

  // Keep published agreement versions stable: invoice consent hashes include this URL/text.
  tuitionAgreement2026: {
    version: "2026-27-v1",
    title: "Dogovor o udeležbi na treningih 2026/27",
    acceptanceText: "S prijavo na treninge in plačilom vadnine soglašate z Dogovorom o udeležbi na treningih 2026/27",
    url: "https://drive.google.com/file/d/1Y3KLiXuqqajFmSBPNRKaAtj79Gk7rp2E/view",
  },

  // Legal entities
  entities: {
    courses: {
      name: "Samo Jeranko s.p.",
      description: "Courses (beginner, advanced, master, gift vouchers)",
    },
    trainings: {
      name: "ŠD Apnea Slovenija",
      description: "Club trainings and membership",
    },
  },

  // Social links
  social: {
    instagram: "https://www.instagram.com/apnea.si/",
    facebook: "https://www.facebook.com/apnea.si",
    linkedin: "https://www.linkedin.com/in/samo-jeranko-745272a0",
    googleReviews:
      "https://www.google.com/maps/place/Apnea.Si/@46.0920397,14.5002603,17z/data=!4m8!3m7!1s0x476532d7cc9bd17f:0x760c67431d22d557!8m2!3d46.092036!4d14.5028352!9m1!1b1!16s%2Fg%2F11b6jgvkgg?entry=ttu",
  },

  // Stats (for social proof sections)
  stats: {
    diversTrained: "2000+",
    googleReviews: "245+",
    googleRating: "5.0",
    yearsExperience: "15+",
    worldChampionshipMedals: "7",
    coachingMedals: "15",
    nationalRecords: "46",
  },

  // Locations
  locations: [
    "Ljubljana",
    "Nova Gorica",
    "Velenje",
    "Novo Mesto",
    "Koper",
  ] as const,

  // Course pricing (cents for Stripe, display for UI)
  // Stripe IDs are read from env vars — see lib/stripe/products.ts
  courses: {
    zacetni: {
      name: "Začetni tečaj",
      fullName: "Začetni tečaj prostega potapljanja",
      certification: "SSI Freediving Level 1",
      price: 395,
      priceInCents: 39500,
      slug: "zacetni",
      booking: {
        sidebarItems: [
          "SSI Freediving Level 1",
          "Teorija + bazen + morje",
          "Digitalno učno gradivo",
        ],
      },
    },
    nadaljevalni: {
      name: "Nadaljevalni tečaj",
      fullName: "Nadaljevalni tečaj prostega potapljanja",
      certification: "SSI Freediving Level 2",
      price: 415,
      priceInCents: 41500,
      slug: "nadaljevalni",
      booking: {
        sidebarItems: [
          "SSI Freediving Level 2",
          "Frenzel izenačevanje",
          "Ciljna globina 25–35 m",
        ],
      },
    },
    master: {
      name: "Master tečaj",
      fullName: "Master tečaj prostega potapljanja",
      certification: "SSI Freediving Level 3",
      price: 550,
      priceInCents: 55000,
      slug: "master",
      booking: {
        sidebarItems: [
          "SSI Freediving Level 3",
          "Mouthfill izenačevanje",
          "Ciljna globina 30–40 m",
          "+2 vodena treninga",
        ],
      },
    },
  },

  // Gift voucher
  giftVoucher: {
    name: "Darilni bon — Začetni tečaj",
    fullName: "Darilni bon — Začetni tečaj prostega potapljanja",
    price: 395,
    priceInCents: 39500,
    validityMonths: 12,
  },

  // Training pricing
  trainings: {
    // Only this existing group offers the explicit membership-free application.
    statikaGroupId: "training-group-tivoli-sreda-2045-statika",
    membership: {
      name: "Letna članarina",
      price: 35,
      entity: "ŠD Apnea Slovenija",
    },
  },

  // Navigation
  nav: [
    {
      label: "Tečaji",
      href: "/tecaji",
      children: [
        { label: "Začetni tečaj", href: "/tecaji/zacetni" },
        { label: "Nadaljevalni tečaj", href: "/tecaji/nadaljevalni" },
        { label: "Master tečaj", href: "/tecaji/master" },
      ],
    },
    { label: "Treningi", href: "/treningi" },
    { label: "Darilni bon", href: "/darilni-bon" },
    { label: "Predavanja", href: "/predavanja" },
    { label: "Novice", href: "/novice" },
    { label: "O nas", href: "/o-nas" },
    { label: "FAQ", href: "/vprasanja" },
    { label: "Kontakt", href: "/kontakt" },
  ] as const,

  // Footer navigation
  footerNav: {
    pages: [
      { label: "Začetni tečaj", href: "/tecaji/zacetni" },
      { label: "Nadaljevalni tečaj", href: "/tecaji/nadaljevalni" },
      { label: "Master tečaj", href: "/tecaji/master" },
      { label: "Prosto potapljanje", href: "/prosto-potapljanje" },
      { label: "Treningi", href: "/treningi" },
      { label: "Predavanja", href: "/predavanja" },
      { label: "Darilni bon", href: "/darilni-bon" },
      { label: "FAQ", href: "/vprasanja" },
    ],
    legal: [
      { label: "Zasebnost", href: "/zasebnost" },
      { label: "Pogoji poslovanja", href: "/pogoji" },
    ],
  },
} as const;

export type CourseType = keyof typeof siteConfig.courses;
export type Location = (typeof siteConfig.locations)[number];

// Private trainer portal; identity and member data live in its private database.
export const trainerPortalConfig = {
  commentRecipient: 'info@apnea.si',
  levels: { beginner: 'Začetni', advanced: 'Nadaljevalni', performance: 'Performance' },
};
