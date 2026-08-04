import Link from "next/link";
import { getSystemSettings } from "@/lib/actions/admin";
import SettingsForm from "./settings-form";

export default async function AdminSettingsPage() {
  const { data: settings, error } = await getSystemSettings();

  return (
    <div>
      <h1 className="font-serif text-3xl font-semibold">System Settings</h1>
      <p className="mt-2 text-sm text-warm-grey">
        Platform keys and defaults. Topic performance and Sutradhar assignment
        live under{" "}
        <Link href="/admin/topics" className="text-teal hover:text-charcoal">
          Topics
        </Link>
        .
      </p>
      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
      <SettingsForm settings={settings || []} />
    </div>
  );
}
