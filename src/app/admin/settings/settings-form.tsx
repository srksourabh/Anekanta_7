"use client";

import { useState, useTransition } from "react";
import { updateSystemSetting } from "@/lib/actions/admin";

interface Setting {
  id: string;
  key: string;
  value: unknown;
  updated_at: string;
}

export default function SettingsForm({ settings }: { settings: Setting[] }) {
  const [isPending, startTransition] = useTransition();
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(
      settings.map((s) => [s.key, JSON.stringify(s.value)])
    )
  );
  const [newKey, setNewKey] = useState("");
  const [newValue, setNewValue] = useState("");
  const [message, setMessage] = useState("");

  function handleSave(key: string) {
    startTransition(async () => {
      try {
        const parsed = JSON.parse(values[key]);
        const result = await updateSystemSetting(key, parsed);
        if (result.error) setMessage(`Error: ${result.error}`);
        else setMessage(`Saved "${key}"`);
      } catch {
        setMessage("Invalid JSON value");
      }
    });
  }

  function handleAdd() {
    if (!newKey.trim()) return;
    startTransition(async () => {
      try {
        const parsed = JSON.parse(newValue || '""');
        const result = await updateSystemSetting(newKey, parsed);
        if (result.error) setMessage(`Error: ${result.error}`);
        else {
          setMessage(`Added "${newKey}"`);
          setNewKey("");
          setNewValue("");
          window.location.reload();
        }
      } catch {
        setMessage("Invalid JSON value");
      }
    });
  }

  return (
    <div className="mt-8">
      {message && (
        <p className="mb-4 text-sm text-teal">{message}</p>
      )}

      {settings.length > 0 ? (
        <div className="space-y-0">
          {settings.map((setting) => (
            <div
              key={setting.id}
              className="flex items-end gap-4 border-t border-charcoal/10 py-4"
            >
              <div className="w-48">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
                  Key
                </p>
                <p className="mt-1 text-sm font-medium text-charcoal">
                  {setting.key}
                </p>
              </div>
              <div className="flex-1">
                <p className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
                  Value (JSON)
                </p>
                <input
                  type="text"
                  value={values[setting.key] || ""}
                  onChange={(e) =>
                    setValues({ ...values, [setting.key]: e.target.value })
                  }
                  className="mt-1 h-8 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
                />
              </div>
              <button
                onClick={() => handleSave(setting.key)}
                disabled={isPending}
                className="h-8 cursor-pointer bg-charcoal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal disabled:opacity-50"
              >
                Save
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-warm-grey">No settings configured yet.</p>
      )}

      <div className="mt-8 border-t border-charcoal/10 pt-6">
        <h2 className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Add Setting
        </h2>
        <div className="mt-3 flex gap-4">
          <input
            type="text"
            placeholder="Key"
            value={newKey}
            onChange={(e) => setNewKey(e.target.value)}
            className="h-8 w-48 border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
          />
          <input
            type="text"
            placeholder='Value (JSON, e.g. "text" or 42)'
            value={newValue}
            onChange={(e) => setNewValue(e.target.value)}
            className="h-8 flex-1 border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
          />
          <button
            onClick={handleAdd}
            disabled={isPending}
            className="h-8 cursor-pointer bg-charcoal px-4 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-300 hover:bg-teal disabled:opacity-50"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  );
}
