import { PortfolioPage } from "../../components/portfolio-page";
import { ErrorBoundary } from "../../components/error-boundary";

export default function PortfolioRoute() {
  return <ErrorBoundary label="Portfolio"><PortfolioPage /></ErrorBoundary>;
}
