import { MarketsPage } from "../../components/markets-page";
import { ErrorBoundary } from "../../components/error-boundary";

export default function WatchlistRoute() {
  return <ErrorBoundary label="Watchlist"><MarketsPage watchlistOnly /></ErrorBoundary>;
}
