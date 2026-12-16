import { SITE_ROUTES } from "./site";

export interface SpecialtyFormatOption {
  id: string;
  icon: "installation" | "keepsake";
  title: string;
  points: string[];
}

export interface SpecialtyPrepItem {
  title: string;
  description: string;
}

export interface SpecialtyGuideSection {
  title: string;
  body: string;
}

export interface SpecialtyFaqItem {
  question: string;
  answer: string;
}

export interface SpecialtyLandingConfig {
  slug: string;
  introHeading: string;
  introLead: string;
  formats: [SpecialtyFormatOption, SpecialtyFormatOption];
  beforeYouStartTitle: string;
  beforeYouStart: SpecialtyPrepItem[];
  morePlanningTitle: string;
  morePlanningParagraphs: string[];
  morePlanningLinks: Array<{ label: string; href: string }>;
  guideEyebrow: string;
  guideHeading: string;
  guideIntro: string;
  guideSections: SpecialtyGuideSection[];
  faqEyebrow: string;
  faqHeading: string;
  faqs: SpecialtyFaqItem[];
}

export const COMMEMORATIVE_KEEPSAKES_LANDING: SpecialtyLandingConfig = {
  slug: "commemorative-keepsakes",
  introHeading: "What kind of keepsake fundraiser fits your group?",
  introLead:
    "Keepsake fundraisers invite supporters to commemorate a student, family member, or community milestone in exchange for a lasting personalized piece. Most programs fall into two practical formats.",
  formats: [
    {
      id: "permanent-installations",
      icon: "installation",
      title: "Permanent installations",
      points: [
        "Engraved bricks, personalized pavers and tile walls.",
        "Suitable for lasting community and donor recognition.",
      ],
    },
    {
      id: "take-home-keepsakes",
      icon: "keepsake",
      title: "Take-home keepsakes",
      points: [
        "Student artwork, personalized gifts and community cookbooks.",
        "Suitable for families, classrooms and community groups.",
      ],
    },
  ],
  beforeYouStartTitle: "Before you get started",
  beforeYouStart: [
    {
      title: "Order minimums",
      description:
        "Minimums range from single-piece brick orders (with small-order fees on tiny batches) to 100-book print runs.",
    },
    {
      title: "Design approvals",
      description:
        "Decide early who reviews brick inscriptions, student artwork cropping, or recipe proofs before production begins.",
    },
    {
      title: "Additional costs",
      description:
        "Factor in shipping or freight exclusions, card processing fees, and site prep or installation for brick walkways and walls.",
    },
  ],
  morePlanningTitle: "More about planning a keepsake fundraiser",
  morePlanningParagraphs: [
    "Personalized keepsakes work best when supporters feel connected to what is being remembered—such as a school courtyard walkway, a child’s classroom drawing printed on a mug or ornament, or family recipes gathered into a community cookbook. Generic spirit wear or everyday catalog merchandise usually fits broader Product Sales campaigns rather than commemorative keepsakes.",
    "Before setting supporter pricing, review each provider’s upfront commitment, shipping terms, and proof timeline. Some programs launch online with zero upfront fee, while others invoice on completion or apply small-order or freight charges depending on batch size and item weight.",
  ],
  morePlanningLinks: [
    { label: "Compare all Product Sales providers", href: "/providers/?method=product-sales" },
    { label: "Start Finder with Product Sales", href: "/finder/?method=product-sales" },
    { label: "Browse every provider", href: SITE_ROUTES.directory },
  ],
  guideEyebrow: "Planning guide",
  guideHeading: "How commemorative keepsake fundraisers work",
  guideIntro:
    "Whether you are organizing an engraved brick plaza, a student art sale, or a community cookbook, planning around format, proofs, and total costs helps keep expectations clear for supporters and volunteers.",
  guideSections: [
    {
      title: "How these fundraisers work",
      body: "Groups pick a format and set supporter pricing or choose from catalog tiers. Supporters submit donor dedications, student artwork, or family recipes online or through paper order forms. After organizers sign off on final proofs, the provider produces and ships the finished items—either directly to families or in bulk to your group for local installation or distribution.",
    },
    {
      title: "Costs, pricing models & fees",
      body: "Financial structures vary across keepsake providers. Buy-a-brick campaigns let groups set supporter prices above net unit engraving costs with $0 upfront setup, whereas student art programs share a percentage of catalog sales across volume tiers and cookbook printers quote per-book production rates based on page count and binding. Always check optional logo setup, card processing, and freight exclusions.",
    },
    {
      title: "Order minimums & production timelines",
      body: "Order rules differ sharply by medium. Some engraving programs accept any order quantity (applying a small-order charge on tiny batches), while print-based fundraisers require minimum runs such as 100 cookbooks. Build calendar buffer for gathering submissions, checking proofs, and allowing several weeks for engraving, printing, and shipping.",
    },
    {
      title: "Site prep & volunteer coordination",
      body: "For permanent brick walkways, stadium plazas, or tile walls, confirm property approval and budget separately for site preparation, base materials, and installation labor—brick engravers typically ship finished pieces rather than installing them. For take-home art and cookbooks, assign volunteers to track deadlines and handle any local handoffs.",
    },
  ],
  faqEyebrow: "Common questions",
  faqHeading: "Frequently asked questions",
  faqs: [
    {
      question: "What makes a commemorative keepsake fundraiser different from general merchandise sales?",
      answer:
        "Commemorative keepsakes tie each supporter contribution to an individualized item—such as a donor-engraved brick, a tile featuring a student’s own artwork, or a cookbook compiled from community recipes—rather than generic branded apparel or seasonal catalog goods.",
    },
    {
      question: "Do brick fundraising companies install the bricks or pavers for us?",
      answer:
        "No. Providers such as Bricks R Us engrave and ship the bricks, pavers, or tiles to your organization. Your school, booster club, or nonprofit is responsible for securing site approval, preparing the base, and arranging local installation.",
    },
    {
      question: "Are there minimum order quantities for keepsake fundraisers?",
      answer:
        "Minimums depend on the product and provider. Bricks R Us has no minimum order quantity (though a $25 small-order fee applies to orders of 10 or fewer bricks depending on source wording), while Morris Press Cookbooks requires a 100-book minimum print order and Square 1 Art ties profit tiers to total sales volume.",
    },
    {
      question: "How long does a keepsake fundraiser take from launch to delivery?",
      answer:
        "Setup can take just a few days for online ordering portals, but physical production and shipping take longer. Engraved bricks generally ship two to three weeks after proof approval, and custom printed cookbooks typically require several weeks of production after final submission.",
    },
    {
      question: "What additional costs should we plan for before setting supporter prices?",
      answer:
        "Beyond the base item cost, review shipping rules (heavy granite benches or oversized bricks may exclude free freight), optional credit card processing fees, custom logo editing fees, state sales tax if no exemption certificate is on file, and local installation costs for permanent walkways or walls.",
    },
    {
      question: "Can supporters add an extra donation alongside a keepsake order?",
      answer:
        "Some online ordering portals—such as a Bricks R Us Donor Site—include an optional add-on donation field inside brick checkout. If your group mainly wants standalone online gifts or peer-to-peer pledges without product fulfillment, compare Direct Donations or Crowdfunding platforms alongside keepsakes.",
    },
  ],
};
