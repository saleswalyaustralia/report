import PortalLoginCard from "@/components/PortalLoginCard";
import SalesWalyLoader from "@/components/SalesWalyLoader";

export default async function ClientLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ client?: string }>;
}) {
  const params = await searchParams;
  return <PortalLoginCard portalType="CLIENT" clientName={params.client} />;
}