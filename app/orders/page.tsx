import { ErrorBoundary } from "../../components/error-boundary";
import { PortfolioPage } from "../../components/portfolio-page";

export default function OrdersRoute() {
  return <ErrorBoundary label="Orders"><PortfolioPage initialTab="orders" /></ErrorBoundary>;
}
