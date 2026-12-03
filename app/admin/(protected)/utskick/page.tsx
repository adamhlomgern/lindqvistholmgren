import { getProspects } from "@/lib/prospects/data";
import { ProspectTool } from "@/components/admin/ProspectTool";

export default async function AdminProspectsPage() {
  const { prospects, error } = await getProspects();
  return (
    <div>
      <h1 className="font-display text-2xl font-semibold text-fg">Utskick</h1>
      <p className="mt-1 max-w-2xl text-sm text-fg-muted">
        Kör Hemsidekollen på företag ni vill hjälpa och skicka ett personligt mejl med deras resultat och en länk till hela rapporten.
      </p>
      <div className="mt-6">
        <ProspectTool initial={prospects} loadError={error} />
      </div>
    </div>
  );
}
