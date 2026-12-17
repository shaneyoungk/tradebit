import { ErrorBoundary } from "../../components/error-boundary";
import { PortfolioPage } from "../../components/portfolio-page";

export default function TradeHistoryRoute() {
  return <ErrorBoundary label="Trade history"><PortfolioPage initialTab="orders" /></ErrorBoundary>;
}
