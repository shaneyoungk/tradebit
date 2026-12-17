import { formatMoney as sharedFormatMoney, formatPercent as sharedFormatPercent } from "./formatters";

export type Range = "1D" | "1W" | "1M" | "3M" | "1Y" | "5Y" | "ALL";

export type Stock = {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  color: string;
  sector: string;
  spark: number[];
  logo: string;
  isQuoted?: boolean;
  volume?: number;
};

export type CompanyProfile = {
  description: string;
  industry: string;
  headquarters: string;
  founded: string;
  website: string;
};

export type LiveSnapshot = {
  symbol: string;
  price: number;
  change: number;
  changePercent: number;
  updatedAt: string;
  latestTrade?: { p?: number; t?: string };
  latestQuote?: { ap?: number; bp?: number; t?: string };
  minuteBar?: { c?: number; o?: number; h?: number; l?: number; v?: number };
  dailyBar?: { c?: number; o?: number; h?: number; l?: number; v?: number };
  prevDailyBar?: { c?: number };
  volume?: number;
};

export const stocks: Stock[] = [
  { symbol: "NVDA", name: "NVIDIA Corporation", price: 138.85, change: 4.61, changePercent: 3.43, color: "#76b900", sector: "Technology", logo: "nvidia", spark: [38, 41, 36, 44, 43, 48, 46, 52, 50, 59, 56, 64, 61, 68] },
  { symbol: "AAPL", name: "Apple Inc.", price: 247.77, change: 1.12, changePercent: 0.45, color: "#6f7782", sector: "Technology", logo: "apple", spark: [55, 53, 57, 55, 58, 57, 59, 62, 60, 61, 64, 63, 66, 67] },
  { symbol: "MSFT", name: "Microsoft Corporation", price: 447.27, change: -2.16, changePercent: -0.48, color: "#737373", sector: "Technology", logo: "microsoft", spark: [70, 66, 68, 64, 65, 61, 63, 60, 62, 58, 61, 56, 57, 54] },
  { symbol: "AMZN", name: "Amazon.com Inc.", price: 225.94, change: 2.83, changePercent: 1.27, color: "#d97706", sector: "Consumer", logo: "amazon", spark: [40, 42, 45, 43, 46, 49, 48, 51, 50, 54, 53, 56, 55, 59] },
  { symbol: "TSLA", name: "Tesla Inc.", price: 389.22, change: -8.47, changePercent: -2.13, color: "#e82127", sector: "Automotive", logo: "tesla", spark: [68, 72, 67, 64, 66, 61, 63, 58, 61, 55, 57, 51, 53, 48] },
  { symbol: "META", name: "Meta Platforms Inc.", price: 612.79, change: 6.37, changePercent: 1.05, color: "#1877f2", sector: "Technology", logo: "meta", spark: [48, 45, 49, 50, 53, 51, 55, 54, 59, 58, 62, 61, 65, 69] },
  { symbol: "VOO", name: "Vanguard S&P 500 ETF", price: 594.21, change: 0.62, changePercent: 0.1, color: "#b42318", sector: "ETF", logo: "vanguard", spark: [50, 51, 50, 52, 51, 52, 53, 52, 54, 54, 55, 55, 56, 57] },
  { symbol: "GOOGL", name: "Alphabet Inc.", price: 191.42, change: 1.84, changePercent: 0.97, color: "#4285f4", sector: "Communication", logo: "google", spark: [45, 47, 46, 49, 48, 52, 51, 54, 53, 57, 56, 60, 59, 63] },
  { symbol: "AMD", name: "Advanced Micro Devices", price: 125.64, change: -1.22, changePercent: -0.96, color: "#ed1c24", sector: "Semiconductors", logo: "amd", spark: [64, 62, 65, 61, 59, 60, 56, 58, 53, 55, 51, 49, 52, 48] },
  { symbol: "JPM", name: "JPMorgan Chase & Co.", price: 232.18, change: 2.11, changePercent: 0.92, color: "#117aca", sector: "Financials", logo: "jpmorgan", spark: [42, 44, 43, 46, 48, 47, 50, 52, 51, 54, 56, 55, 58, 61] },
  { symbol: "NFLX", name: "Netflix Inc.", price: 934.73, change: 8.04, changePercent: 0.87, color: "#e50914", sector: "Communication", logo: "netflix", spark: [49, 50, 48, 53, 55, 54, 58, 57, 61, 60, 64, 66, 65, 69] },
  { symbol: "SPY", name: "SPDR S&P 500 ETF Trust", price: 681.42, change: 0.94, changePercent: 0.14, color: "#22664a", sector: "ETF", logo: "spdr", spark: [52, 52, 53, 52, 54, 55, 54, 55, 56, 56, 57, 58, 58, 59] },
  { symbol: "QQQ", name: "Invesco QQQ Trust", price: 610.36, change: 1.35, changePercent: 0.22, color: "#1d4f91", sector: "ETF", logo: "invesco", spark: [50, 51, 53, 52, 54, 55, 54, 57, 58, 57, 59, 60, 61, 62] },
  { symbol: "AVGO", name: "Broadcom Inc.", price: 178.42, change: 2.44, changePercent: 1.39, color: "#cc092f", sector: "Semiconductors", logo: "broadcom", spark: [46, 48, 47, 51, 50, 54, 53, 57, 56, 60, 59, 63, 62, 66] },
  { symbol: "ORCL", name: "Oracle Corporation", price: 167.31, change: -1.09, changePercent: -0.65, color: "#c74634", sector: "Technology", logo: "oracle", spark: [64, 62, 65, 61, 60, 58, 59, 56, 55, 53, 55, 51, 52, 49] },
  { symbol: "CRM", name: "Salesforce Inc.", price: 338.17, change: 3.92, changePercent: 1.17, color: "#0d9dda", sector: "Technology", logo: "salesforce", spark: [41, 43, 42, 46, 48, 47, 51, 53, 52, 56, 59, 58, 62, 65] },
  { symbol: "PLTR", name: "Palantir Technologies", price: 72.18, change: 4.65, changePercent: 6.88, color: "#111827", sector: "Software", logo: "palantir", spark: [36, 40, 39, 44, 43, 49, 48, 55, 53, 61, 60, 66, 64, 72] },
  { symbol: "INTC", name: "Intel Corporation", price: 22.49, change: -0.84, changePercent: -3.60, color: "#0071c5", sector: "Semiconductors", logo: "intel", spark: [70, 67, 68, 64, 62, 63, 58, 60, 55, 53, 51, 48, 49, 45] },
  { symbol: "BAC", name: "Bank of America", price: 51.72, change: 0.83, changePercent: 1.63, color: "#012169", sector: "Financials", logo: "bankofamerica", spark: [43, 45, 44, 47, 49, 48, 51, 50, 54, 55, 57, 56, 59, 61] },
  { symbol: "XOM", name: "Exxon Mobil Corporation", price: 116.83, change: -0.42, changePercent: -0.36, color: "#f15a24", sector: "Energy", logo: "exxonmobil", spark: [59, 57, 58, 56, 57, 54, 55, 53, 54, 51, 52, 50, 51, 49] },
  { symbol: "UNH", name: "UnitedHealth Group", price: 295.44, change: 1.71, changePercent: 0.58, color: "#002677", sector: "Healthcare", logo: "unitedhealthgroup", spark: [48, 49, 47, 50, 51, 50, 52, 54, 53, 55, 56, 55, 58, 59] },
  { symbol: "COST", name: "Costco Wholesale", price: 1002.56, change: 5.21, changePercent: 0.52, color: "#e31837", sector: "Consumer", logo: "costco", spark: [45, 47, 46, 49, 51, 50, 52, 54, 53, 55, 57, 56, 59, 61] },
  { symbol: "DIA", name: "SPDR Dow Jones Industrial ETF", price: 478.26, change: 0.71, changePercent: 0.15, color: "#22664a", sector: "ETF", logo: "spdr", spark: [51, 52, 52, 53, 53, 54, 55, 55, 56, 56, 57, 58, 58, 59] },
  { symbol: "IWM", name: "iShares Russell 2000 ETF", price: 244.12, change: -0.27, changePercent: -0.11, color: "#1b5e9e", sector: "ETF", logo: "ishares", spark: [55, 54, 55, 53, 54, 52, 53, 51, 52, 50, 51, 49, 50, 48] },
  { symbol: "XLK", name: "Technology Select Sector SPDR", price: 231.48, change: 1.89, changePercent: 0.82, color: "#22664a", sector: "ETF", logo: "spdr", spark: [43, 45, 44, 48, 47, 51, 50, 54, 53, 57, 56, 60, 59, 63] },
  { symbol: "GLD", name: "SPDR Gold Shares", price: 245.11, change: 0.96, changePercent: 0.39, color: "#9b7624", sector: "Commodities", logo: "spdr", spark: [47, 48, 49, 48, 50, 51, 50, 52, 53, 52, 54, 55, 55, 56] },
];

export const catalogSymbols = new Set(stocks.map(stock => stock.symbol));

export function isCatalogSymbol(value: unknown): value is string {
  return typeof value === "string" && /^[A-Z.]{1,8}$/.test(value) && catalogSymbols.has(value);
}

export function parseCatalogSymbols(value: string | null, max = 30) {
  return Array.from(new Set((value || "").split(",").map(symbol => symbol.trim().toUpperCase()).filter(isCatalogSymbol))).slice(0, max);
}

export type MarketGroupKey = "popular" | "gainers" | "losers" | "active" | "indices";

export type MarketGroup = {
  key: MarketGroupKey;
  label: string;
  description: string;
  icon: "trend" | "arrow-up" | "arrow-down" | "chart" | "layers";
};

export const marketGroups: MarketGroup[] = [
  { key: "popular", label: "Popular names", description: "The names investors open most", icon: "trend" },
  { key: "gainers", label: "Top gainers", description: "Strongest moves in the universe", icon: "arrow-up" },
  { key: "losers", label: "Top losers", description: "Names under the most pressure", icon: "arrow-down" },
  { key: "active", label: "Most active", description: "The highest-volume names", icon: "chart" },
  { key: "indices", label: "Index funds", description: "Broad exposure in one trade", icon: "layers" },
];

const popularSymbols = ["NVDA", "AAPL", "MSFT", "AMZN", "TSLA"];
const indexSymbols = ["SPY", "QQQ", "VOO", "DIA", "IWM"];

export function stocksForMarketGroup(group: MarketGroupKey, quotedStocks: Stock[] = stocks) {
  if (group === "popular") return popularSymbols.map(symbol => quotedStocks.find(stock => stock.symbol === symbol)).filter((stock): stock is Stock => Boolean(stock));
  if (group === "indices") return indexSymbols.map(symbol => quotedStocks.find(stock => stock.symbol === symbol)).filter((stock): stock is Stock => Boolean(stock));
  if (group === "active") return quotedStocks.filter(stock => stock.isQuoted && Number.isFinite(stock.volume)).sort((a, b) => (b.volume || 0) - (a.volume || 0)).slice(0, 5);
  const sorted = quotedStocks.filter(stock => stock.isQuoted && (group === "gainers" ? stock.changePercent > 0.5 : stock.changePercent < -0.5)).sort((a, b) => group === "gainers" ? b.changePercent - a.changePercent : a.changePercent - b.changePercent);
  return sorted.slice(0, 5);
}

export const companyProfiles: Record<string, CompanyProfile> = {
  NVDA: { description: "Designs accelerated computing platforms and graphics processors used across gaming, data centers, and artificial intelligence.", industry: "Semiconductors", headquarters: "Santa Clara, CA", founded: "1993", website: "https://www.nvidia.com" },
  AAPL: { description: "Creates consumer hardware, software, and services including iPhone, Mac, iPad, and the Apple ecosystem.", industry: "Consumer electronics", headquarters: "Cupertino, CA", founded: "1976", website: "https://www.apple.com" },
  MSFT: { description: "Builds productivity software, cloud infrastructure, operating systems, and developer tools for individuals and enterprises.", industry: "Software", headquarters: "Redmond, WA", founded: "1975", website: "https://www.microsoft.com" },
  AMZN: { description: "Operates a global commerce platform and provides cloud infrastructure, logistics, advertising, and digital services.", industry: "Internet retail", headquarters: "Seattle, WA", founded: "1994", website: "https://www.amazon.com" },
  TSLA: { description: "Develops electric vehicles, energy storage products, charging infrastructure, and related software.", industry: "Automotive", headquarters: "Austin, TX", founded: "2003", website: "https://www.tesla.com" },
  META: { description: "Builds social and messaging products, advertising systems, and immersive computing experiences.", industry: "Interactive media", headquarters: "Menlo Park, CA", founded: "2004", website: "https://about.meta.com" },
  VOO: { description: "An exchange-traded fund designed to track the S&P 500 Index and provide diversified exposure to large-cap U.S. equities.", industry: "Index fund", headquarters: "Malvern, PA", founded: "2010", website: "https://investor.vanguard.com" },
  GOOGL: { description: "Develops internet products and services including search, advertising, cloud computing, and consumer devices.", industry: "Internet services", headquarters: "Mountain View, CA", founded: "1998", website: "https://about.google" },
  AMD: { description: "Designs high-performance processors and adaptive computing products for data centers, PCs, gaming, and embedded systems.", industry: "Semiconductors", headquarters: "Santa Clara, CA", founded: "1969", website: "https://www.amd.com" },
  JPM: { description: "Provides banking, payments, lending, markets, and asset-management services to consumers, businesses, and institutions.", industry: "Banking", headquarters: "New York, NY", founded: "1799", website: "https://www.jpmorganchase.com" },
  NFLX: { description: "Provides subscription entertainment streaming with a global catalog of series, films, games, and live programming.", industry: "Entertainment", headquarters: "Los Gatos, CA", founded: "1997", website: "https://about.netflix.com" },
  SPY: { description: "An exchange-traded fund designed to track the S&P 500 Index and provide broad exposure to large-cap U.S. equities.", industry: "Index fund", headquarters: "New York, NY", founded: "1993", website: "https://www.ssga.com" },
  QQQ: { description: "An exchange-traded fund designed to track the Nasdaq-100 Index and provide exposure to large non-financial companies listed on Nasdaq.", industry: "Index fund", headquarters: "Atlanta, GA", founded: "1999", website: "https://www.invesco.com" },
  AVGO: { description: "Designs semiconductors and infrastructure software used in networking, broadband, wireless, storage, and enterprise systems.", industry: "Semiconductors", headquarters: "Palo Alto, CA", founded: "1961", website: "https://www.broadcom.com" },
  ORCL: { description: "Provides enterprise databases, cloud infrastructure, business applications, and software platforms.", industry: "Software", headquarters: "Austin, TX", founded: "1977", website: "https://www.oracle.com" },
  CRM: { description: "Provides cloud-based customer relationship management software for sales, service, marketing, and commerce teams.", industry: "Enterprise software", headquarters: "San Francisco, CA", founded: "1999", website: "https://www.salesforce.com" },
  PLTR: { description: "Builds software platforms that help organizations integrate data, make decisions, and deploy operational workflows.", industry: "Software", headquarters: "Denver, CO", founded: "2003", website: "https://www.palantir.com" },
  INTC: { description: "Designs and manufactures processors and computing technologies for personal computers, data centers, and edge systems.", industry: "Semiconductors", headquarters: "Santa Clara, CA", founded: "1968", website: "https://www.intel.com" },
  BAC: { description: "Provides consumer and commercial banking, wealth management, lending, payments, and investment banking services.", industry: "Banking", headquarters: "Charlotte, NC", founded: "1998", website: "https://www.bankofamerica.com" },
  XOM: { description: "Explores, produces, refines, and markets energy products and chemical solutions around the world.", industry: "Integrated energy", headquarters: "Spring, TX", founded: "1870", website: "https://corporate.exxonmobil.com" },
  UNH: { description: "Provides health insurance, healthcare services, technology, and data-driven care solutions.", industry: "Healthcare", headquarters: "Minnetonka, MN", founded: "1977", website: "https://www.unitedhealthgroup.com" },
  COST: { description: "Operates membership warehouses offering branded and private-label products across retail, business, and digital channels.", industry: "Consumer retail", headquarters: "Issaquah, WA", founded: "1983", website: "https://www.costco.com" },
  DIA: { description: "An exchange-traded fund designed to track the Dow Jones Industrial Average.", industry: "Index fund", headquarters: "New York, NY", founded: "1998", website: "https://www.ssga.com" },
  IWM: { description: "An exchange-traded fund designed to track the Russell 2000 Index of small-cap U.S. equities.", industry: "Index fund", headquarters: "New York, NY", founded: "2000", website: "https://www.ishares.com" },
  XLK: { description: "An exchange-traded fund offering exposure to technology companies in the S&P 500 Index.", industry: "Sector fund", headquarters: "New York, NY", founded: "1998", website: "https://www.ssga.com" },
  GLD: { description: "An exchange-traded fund designed to reflect the performance of the price of gold bullion.", industry: "Commodity fund", headquarters: "New York, NY", founded: "2004", website: "https://www.ssga.com" },
};

export const ranges: Range[] = ["1D", "1W", "1M", "3M", "1Y", "5Y", "ALL"];

export const rangeLabels: Record<Range, string[]> = {
  "1D": ["09:30", "10:30", "11:30", "12:30", "13:30", "14:30", "15:30", "16:00"],
  "1W": ["Mon", "Tue", "Wed", "Thu", "Fri"],
  "1M": ["Nov 18", "Nov 25", "Dec 02", "Dec 09", "Dec 16"],
  "3M": ["Oct", "Nov", "Dec", "Jan", "Feb"],
  "1Y": ["Jan", "Apr", "Jul", "Oct", "Dec"],
  "5Y": ["2021", "2022", "2023", "2024", "2025"],
  "ALL": ["Earlier", "2022", "2023", "2024", "Today"],
};

export function findStock(symbol: string) {
  return stocks.find(stock => stock.symbol === symbol.toUpperCase()) || stocks[0];
}

export function findCompanyProfile(symbol: string) {
  return companyProfiles[symbol.toUpperCase()] || companyProfiles.NVDA;
}

export function withLiveData(stock: Stock, live?: LiveSnapshot): Stock {
  return live ? { ...stock, price: live.price, change: live.change, changePercent: live.changePercent, isQuoted: true, volume: live.volume } : { ...stock, isQuoted: false, volume: undefined };
}

export function formatMoney(value: number, digits = 2) {
  return sharedFormatMoney(value, digits);
}

export function formatPercent(value: number) {
  return sharedFormatPercent(value);
}
