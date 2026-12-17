import { SymbolWorkspace } from "../../../components/symbol-workspace";
import { ErrorBoundary } from "../../../components/error-boundary";
import { isCatalogSymbol } from "../../../lib/market-catalog";
import { notFound } from "next/navigation";

export default async function SymbolRoute({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  if (!isCatalogSymbol(symbol.toUpperCase())) notFound();
  return <ErrorBoundary label="Symbol workspace"><SymbolWorkspace symbol={symbol.toUpperCase()} /></ErrorBoundary>;
}
