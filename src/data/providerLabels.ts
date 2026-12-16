const LABEL_OVERRIDES: Record<string, string> = {
  "candy-chocolate": "Candy & chocolate",
  "commemorative-keepsakes": "Commemorative & Custom Keepsakes",
  "gifts-seasonal": "Gifts & seasonal products",
  "cookie-dough-cookies": "Cookie dough & cookies",
  "coffee-beverages": "Coffee & beverages",
  "grant-seeking": "Grant seeking",
  "everyday-passive-fundraising": "Everyday / passive fundraising",
  "collection-reuse-fundraising": "Collection & reuse drives",
  "in-kind-resource-fundraising": "In-kind resources",
  "pto-pta": "PTO/PTA",
  "sports-athletics": "Sports Teams",
  "churches-faith": "Churches / Faith",
  "nonprofits-charities": "Nonprofits / Charities",
  "clubs-community": "Clubs / Community",
  "arts-music-performance": "Arts / Music / Performance",
  "individuals-personal-causes": "Individuals & Families",
  "events-activities": "Events & Activities",
  "peer-to-peer": "Peer-to-peer",
  "pledge-athon": "Pledge-a-thon",
  "qr-giving": "QR giving",
  "donor-crm": "Donor CRM",
  "frd-editorial-note": "FRD editorial note",
  "cj": "CJ",
  "shareasale": "ShareASale",
  "partnerstack": "PartnerStack",
  "us-nationwide": "US nationwide",
  "us-regional": "US regional",
  "us-state-specific": "US state-specific",
};

export const formatProviderLabel = (value: string) =>
  LABEL_OVERRIDES[value] ??
  value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
