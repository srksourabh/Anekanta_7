import { getSystemSettings } from "@/lib/actions/admin";
import SettingsForm from "./settings-form";

export default async function AdminSettingsPage() {
  const { data: settings, error } = await getSystemSettings();

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">System Settings</h1>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <SettingsForm settings={settings || []} />
    </div>
  );
}
