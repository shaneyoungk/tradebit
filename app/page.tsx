import { OverviewPage } from "../components/overview-page";
import { ErrorBoundary } from "../components/error-boundary";

export default function HomePage() {
  return <ErrorBoundary label="Overview"><OverviewPage /></ErrorBoundary>;
}
