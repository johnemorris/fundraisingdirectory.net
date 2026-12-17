import { CANONICAL_METHOD_ROUTES, CANONICAL_PRODUCT_ROUTES, CANONICAL_GROUP_ROUTES } from "./categoryRoutes.js";

export const SITE_ROUTES = {
  origin: "https://fundraisingdirectory.net",
  home: "/",
  finder: "/finder/",
  directory: "/providers/",
  local: "/providers/local/",
  wakeCounty: "/local/wake-county-nc/",
  about: "/about/",
  contact: "/contact/",
  forProviders: "/for-providers/",
  privacy: "/privacy/",
  disclaimer: "/disclaimer/",
  ideas: "/ideas/",
  resources: "/Fundraising-Resources.html",
  guides: "/Fundraising-Articles.html",
  cookieDough: "/Cookie-Dough.html",
  candy: "/Candy.html",
  discountCards: "/Discount-Card.html",
  elementarySchool: "/Elementary-School-Fundraising.html",
  schools: CANONICAL_GROUP_ROUTES.schools,
  sports: "/providers/?group=sports-athletics",
  churches: "/providers/?group=churches-faith",
  nonprofits: "/providers/?group=nonprofits-charities",
  community: "/providers/?group=clubs-community",
  productSales: CANONICAL_METHOD_ROUTES["product-sales"],
  commemorativeKeepsakes: CANONICAL_PRODUCT_ROUTES["commemorative-keepsakes"],
  crowdfunding: CANONICAL_METHOD_ROUTES.crowdfunding,
  onlineFundraising: CANONICAL_METHOD_ROUTES.crowdfunding,
} as const;

export const SITE_CONTACT_EMAIL = "contact@fundraisingdirectory.net";

export const PRIMARY_NAVIGATION = [
  { key: "local", label: "Local Fundraising", href: SITE_ROUTES.local },
  { key: "ideas", label: "Fundraising Ideas", href: SITE_ROUTES.ideas },
  { key: "resources", label: "Fundraising Resources", href: SITE_ROUTES.resources },
  { key: "about", label: "About", href: SITE_ROUTES.about },
  { key: "contact", label: "Contact", href: SITE_ROUTES.contact },
  { key: "for-providers", label: "For Providers", href: SITE_ROUTES.forProviders },
] as const;

export const PROVIDER_ORGANIZATION_NAVIGATION = [
  { key: "schools", label: "Schools", href: SITE_ROUTES.schools, group: "schools" },
  { key: "sports", label: "Sports Teams", href: SITE_ROUTES.sports, group: "sports-athletics" },
  { key: "churches", label: "Churches / Faith", href: SITE_ROUTES.churches, group: "churches-faith" },
  { key: "nonprofits", label: "Nonprofits / Charities", href: SITE_ROUTES.nonprofits, group: "nonprofits-charities" },
  { key: "community", label: "Community Groups", href: SITE_ROUTES.community, group: "clubs-community" },
] as const;

export const PROVIDER_METHOD_NAVIGATION = [
  { key: "product-sales", label: "Product Sales", href: SITE_ROUTES.productSales, method: "product-sales" },
  { key: "online-fundraising", label: "Crowdfunding", href: SITE_ROUTES.onlineFundraising, method: "crowdfunding" },
  { key: "events-activities", label: "Events & Activities", href: "/providers/?method=events-activities", method: "events-activities" },
  { key: "direct-donations", label: "Direct Donations", href: "/providers/?method=direct-donations", method: "direct-donations" },
] as const;
