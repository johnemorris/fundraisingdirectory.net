import { SITE_ROUTES } from "./site";

export interface SpecialtyFormatOption {
  id: string;
  icon: "installation" | "keepsake" | "donation" | "reward";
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
    { label: "Compare all Product Sales providers", href: SITE_ROUTES.productSales },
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

export const CROWDFUNDING_LANDING: SpecialtyLandingConfig = {
  slug: "crowdfunding",
  introHeading: "How crowdfunding models differ",
  introLead:
    "Crowdfunding pools small contributions from many supporters online, but legal rules, fees, and supporter expectations vary sharply depending on whether a campaign is donation-based, reward-based, voluntary business support, or investment-based.",
  formats: [
    {
      id: "donation-and-support",
      icon: "donation",
      title: "Donation & voluntary support",
      points: [
        "Nonprofits, schools, personal causes (GoFundMe, Givebutter, Zeffy) and voluntary U.S. business support (Seedosity).",
        "Supporters give without expecting goods, perks, equity, or repayment; tax deductibility depends on recipient status.",
      ],
    },
    {
      id: "reward-and-investment",
      icon: "reward",
      title: "Reward & investment models",
      points: [
        "Reward campaigns (such as Bonfire apparel) send tangible items or perks in exchange for contributions.",
        "Investment crowdfunding (SEC Regulation Crowdfunding) offers equity or debt returns and is regulated separately from charitable or personal fundraising.",
      ],
    },
  ],
  beforeYouStartTitle: "Before you choose a platform",
  beforeYouStart: [
    {
      title: "Eligibility & tax status",
      description:
        "Platforms like Zeffy and Givebutter serve registered nonprofits and schools, while GoFundMe and Seedosity serve individuals or U.S. small businesses without promising charitable tax deductions.",
    },
    {
      title: "Platform vs. card fees",
      description:
        "Check both platform fees and card processing: Zeffy charges 0% using optional donor tips, GoFundMe charges 2.9% + $0.30 for U.S. fundraisers, and Seedosity deducts 10% + $0.30 plus separate Stripe processing.",
    },
    {
      title: "Fulfillment & disclosures",
      description:
        "Donation and voluntary-support pages require no product shipping, whereas reward campaigns require production and delivery. Never promise tax deductions or financial returns unless legally qualified.",
    },
  ],
  morePlanningTitle: "More about choosing a crowdfunding platform",
  morePlanningParagraphs: [
    "For registered 501(c)(3) nonprofits, schools, PTOs, and clubs, platforms built around nonprofit verification—such as Zeffy, Givebutter, Donorbox, and BetterWorld—can provide donor receipts, recurring giving, and lower or optional-tip fee models. For civic and neighborhood placemaking projects, Patronicity pairs crowdfunding with local grant-matching programs.",
    "For individuals, creators, and independent businesses, eligibility and disclosures look different. GoFundMe supports personal, emergency, and small-business fundraisers with a 2.9% + $0.30 U.S. transaction fee. Seedosity is built specifically for currently operating U.S. small businesses, shops, and working studios that share behind-the-scenes photos, videos, and notes and accept voluntary one-time or monthly support—with no goods, perks, investment returns, or charitable tax deductions promised (its Discover feed is noted as opening December 2026).",
  ],
  morePlanningLinks: [
    { label: "Seedosity profile", href: "/providers/seedosity/" },
    { label: "GoFundMe profile", href: "/providers/gofundme/" },
    { label: "Givebutter profile", href: "/providers/givebutter/" },
    { label: "Zeffy profile", href: "/providers/zeffy/" },
    { label: "Start Finder with Crowdfunding", href: "/finder/?method=crowdfunding" },
  ],
  guideEyebrow: "Planning guide",
  guideHeading: "Understanding crowdfunding benefits, limits & fees",
  guideIntro:
    "Comparing platform eligibility, fee structures, payout rules, and supporter expectations upfront helps schools, nonprofits, individuals, and independent businesses pick a sustainable tool.",
  guideSections: [
    {
      title: "Donation, reward, and investment crowdfunding",
      body: "Donation-based crowdfunding collects gifts for nonprofits, schools, medical needs, or personal causes with no product or financial return owed. Reward-based crowdfunding—including custom apparel campaigns on Bonfire—delivers merchandise or perks to backers. Investment crowdfunding (such as U.S. SEC Regulation Crowdfunding) sells securities for equity or debt repayment under federal securities rules and is distinct from the donation and voluntary-support platforms listed in this directory.",
    },
    {
      title: "Who each platform serves",
      body: "Nonprofit-first platforms like Zeffy, Givebutter, Donorbox, and GlobalGiving focus on registered charities, schools, and community groups. Classroom and youth platforms like DonorsChoose and Snap! Raise tailor workflows to teachers and teams. For individuals and independent businesses, GoFundMe covers broad personal and business needs, while Seedosity focuses on U.S. small businesses and working studios sharing ongoing work with followers.",
    },
    {
      title: "Fees, tips & net proceeds",
      body: "Total cost is the combination of any platform fee, payment processing fee, and optional donor-tip model. Zeffy operates at 0% fees for eligible nonprofits via optional donor tips, Givebutter offers a 0% platform fee with tips (or 3% on events without tips) plus card processing, and GoFundMe charges 2.9% + $0.30 per U.S. donation. Seedosity deducts a 10% platform fee plus $0.30 per successful support payment, with Stripe card processing deducted separately from business proceeds.",
    },
    {
      title: "Benefits, limitations & realistic expectations",
      body: "Crowdfunding lowers upfront costs—most platforms charge $0 to launch—and makes sharing updates across social channels and email straightforward. However, platforms do not guarantee funding: campaigns still depend on your own audience outreach, clear storytelling, and timely updates. Always verify payout schedules, identity/Stripe verification checks, refund policies, and whether contributions are tax-deductible before publishing.",
    },
  ],
  faqEyebrow: "Common questions",
  faqHeading: "Frequently asked questions",
  faqs: [
    {
      question: "What is the difference between donation-based, reward-based, and investment crowdfunding?",
      answer:
        "In donation-based crowdfunding, supporters give without receiving goods, equity, or repayment. In reward-based crowdfunding, backers receive a product or perk such as custom apparel. In investment (equity or debt) crowdfunding, backers invest money for potential financial returns under securities regulations.",
    },
    {
      question: "Are crowdfunding contributions tax-deductible?",
      answer:
        "Only contributions made to eligible tax-exempt organizations (such as qualified 501(c)(3) nonprofits or public schools) are generally tax-deductible, subject to IRS rules. Personal fundraisers and voluntary support for for-profit small businesses—including campaigns on Seedosity—do not provide charitable tax deductions.",
    },
    {
      question: "Which crowdfunding platforms work for independent businesses and creators?",
      answer:
        "Independent businesses and working studios can compare GoFundMe (for U.S. individual or business fundraisers at 2.9% + $0.30 per donation), Seedosity (for currently operating U.S. small businesses accepting voluntary one-time or monthly support at 10% + $0.30 plus Stripe processing, with no rewards or equity owed), or reward-style merchandise campaigns on Bonfire.",
    },
    {
      question: "How much do crowdfunding platforms cost?",
      answer:
        "Most platforms in this directory charge $0 upfront to create a page, then recover costs through donor tips, platform fees, or payment processing. Always check both platform and card-processing rates—for example, 0% with donor tips on Zeffy (for nonprofits), 2.9% + $0.30 on GoFundMe, or 10% + $0.30 plus separate Stripe processing on Seedosity.",
    },
    {
      question: "Do crowdfunding platforms guarantee funding or verify every business?",
      answer:
        "No. Raising funds still requires outreach to your own community, customers, or supporters. Additionally, publishing a page or confirming an email does not necessarily mean a platform independently verified a business—for example, Seedosity notes that checkout and payouts require separate Stripe checks and support cannot guarantee a business’s success.",
    },
  ],
};

export const PRODUCT_SALES_LANDING: SpecialtyLandingConfig = {
  slug: "product-sales",
  introHeading: "How product sales fundraisers work",
  introLead:
    "Product sales fundraisers let schools, sports teams, churches, and community groups earn a margin on items supporters already want to buy—ranging from snack and catalog campaigns to custom apparel and commemorative keepsakes.",
  formats: [
    {
      id: "online-ship-to-home",
      icon: "reward",
      title: "Online & ship-to-home stores",
      points: [
        "Popcorn (Double Good), custom apparel (Bonfire, Custom Ink), coffee (Giving Bean), and seasonal catalogs (Charleston Wrap).",
        "Zero inventory handling for volunteers; orders ship directly to supporters.",
      ],
    },
    {
      id: "in-person-and-bulk",
      icon: "installation",
      title: "In-person & bulk delivery",
      points: [
        "Chocolate bars (World’s Finest Chocolate), pizza kits (Little Caesars), discount cards (SaveAround), and car wash passes (Autobell).",
        "Often higher unit margins, but organizers manage minimums, cash/checks, or local pickup.",
      ],
    },
  ],
  beforeYouStartTitle: "Before you choose a product fundraiser",
  beforeYouStart: [
    {
      title: "Profit margins & minimums",
      description:
        "Compare net profit per item against minimum orders—online stores often start with $0 upfront, while bulk chocolate or print runs require case or unit minimums.",
    },
    {
      title: "Delivery & volunteer load",
      description:
        "Decide whether supporters will receive direct shipping or if volunteers will sort and distribute frozen foods, kits, or cards at school or practice.",
    },
    {
      title: "Specialty keepsakes",
      description:
        "Planning engraved bricks, student art gifts, or community cookbooks? Compare dedicated keepsake programs separately from everyday catalog goods.",
    },
  ],
  morePlanningTitle: "More about planning a product sales fundraiser",
  morePlanningParagraphs: [
    "Product sales remain one of the most reliable formats for schools, PTOs/PTAs, booster clubs, and youth teams because supporters receive a tangible item—such as gourmet popcorn, donuts, flower bulbs, discount cards, or spirit wear—rather than making an unprompted cash gift.",
    "Before committing to a provider, check whether prices are fixed or group-set, how shipping and card processing fees affect net proceeds, and whether unsold inventory can be returned. For donor-recognition walkways, student artwork gifts, or recipe books, explore our Commemorative & Custom Keepsakes category.",
  ],
  morePlanningLinks: [
    { label: "Commemorative & Custom Keepsakes", href: SITE_ROUTES.commemorativeKeepsakes },
    { label: "Double Good profile", href: "/providers/double-good/" },
    { label: "Bonfire profile", href: "/providers/bonfire/" },
    { label: "World’s Finest Chocolate profile", href: "/providers/worlds-finest-chocolate/" },
    { label: "Start Finder with Product Sales", href: "/finder/?method=product-sales" },
  ],
  guideEyebrow: "Planning guide",
  guideHeading: "Comparing product sales margins, minimums & fulfillment",
  guideIntro:
    "Matching the right product format to your group’s volunteer capacity, timeline, and supporter preferences prevents leftover inventory and surprise shipping costs.",
  guideSections: [
    {
      title: "Food, catalog & seasonal goods",
      body: "Food and seasonal catalog campaigns—such as Double Good, Little Caesars Fundraising, Krispy Kreme, World’s Finest Chocolate, Giving Bean, Dutch Mill Bulbs, and Charleston Wrap—appeal to families and neighbors. Online-only pop-up stores eliminate cash handling, while traditional order-form or case-based programs require distribution day coordination.",
    },
    {
      title: "Apparel, spirit wear & keepsakes",
      body: "On-demand apparel platforms like Bonfire and Custom Ink Fundraising let groups sell custom shirts without buying bulk inventory upfront. For permanent donor walls, student art keepsakes, or printed cookbooks, compare specialized programs under Commemorative & Custom Keepsakes.",
    },
    {
      title: "Discount cards & local service passes",
      body: "Coupon books, discount cards (SaveAround), and car wash fundraisers (such as Autobell Car Wash and Tidal Wave Auto Spa) offer high repeat value for local supporters and often work well for sports teams and band boosters selling in person or online.",
    },
    {
      title: "Margins, upfront costs & sales tax",
      body: "Online product fundraisers typically launch with $0 upfront cost and keep 30%–50% of sales depending on volume and item type, minus any card processing fees. Bulk-purchase programs may require upfront payment or minimum case orders. Always confirm shipping thresholds and whether tax-exempt certificates apply.",
    },
  ],
  faqEyebrow: "Common questions",
  faqHeading: "Frequently asked questions",
  faqs: [
    {
      question: "Which product fundraisers require no upfront cost or inventory?",
      answer:
        "Online ship-to-home platforms—including Double Good, Bonfire, Custom Ink Fundraising, Charleston Wrap (online), and Dutch Mill Bulbs—typically charge $0 upfront and ship orders directly to supporters so volunteers never handle unsold stock.",
    },
    {
      question: "How much profit do groups keep on product sales fundraisers?",
      answer:
        "Margins vary by product and volume. Many catalog, popcorn, coffee, and discount-card programs return roughly 40% to 50% of gross sales, while custom apparel and engraved keepsakes depend on the supporter price your group sets above base production costs.",
    },
    {
      question: "What is the difference between general product sales and commemorative keepsakes?",
      answer:
        "General product sales cover everyday or seasonal items like popcorn, chocolate, coffee, bulbs, spirit wear, and discount cards. Commemorative keepsakes focus on individualized items—such as engraved donor bricks, student-created art gifts, and community cookbooks.",
    },
    {
      question: "Should we choose direct shipping or group distribution?",
      answer:
        "Direct-to-supporter shipping saves volunteer hours and works well for out-of-town family members, though shipping fees may apply to small orders. Group distribution (common with frozen pizza kits, chocolate cases, or local cards) avoids individual shipping charges when your group can coordinate a pickup window.",
    },
  ],
};
