import { MarketsPage } from "../../components/markets-page";
import { ErrorBoundary } from "../../components/error-boundary";

export default async function MarketsRoute({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const params = await searchParams;
  return <ErrorBoundary label="Markets"><MarketsPage category={params.category} /></ErrorBoundary>;
}
