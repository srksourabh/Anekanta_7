"use client";

import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { signOut } from "@/lib/actions/auth";

interface Profile {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  profession: string | null;
  website: string | null;
  language_preference: string;
  willing_to_pay_translation_costs: string;
}

export default function ProfileForm({ profile }: { profile: Profile }) {
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState("");
  const [form, setForm] = useState({
    name: profile.name,
    bio: profile.bio || "",
    profession: profile.profession || "",
    website: profile.website || "",
    language_preference: profile.language_preference,
    willing_to_pay_translation_costs: profile.willing_to_pay_translation_costs,
  });

  function handleChange(field: string, value: string) {
    setForm({ ...form, [field]: value });
  }

  function handleSave() {
    startTransition(async () => {
      const supabase = createClient();
      const { error } = await supabase
        .from("profiles")
        .update({
          name: form.name,
          bio: form.bio || null,
          profession: form.profession || null,
          website: form.website || null,
          language_preference: form.language_preference,
          willing_to_pay_translation_costs: form.willing_to_pay_translation_costs,
        })
        .eq("id", profile.id);

      if (error) setMessage(`Error: ${error.message}`);
      else setMessage("Profile saved.");
    });
  }

  return (
    <div className="mt-8 space-y-6">
      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Full Name
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => handleChange("name", e.target.value)}
          className="mt-1 block h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Profession
        </label>
        <input
          type="text"
          value={form.profession}
          onChange={(e) => handleChange("profession", e.target.value)}
          className="mt-1 block h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Bio
        </label>
        <textarea
          value={form.bio}
          onChange={(e) => handleChange("bio", e.target.value)}
          rows={3}
          className="mt-1 block w-full resize-none border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Website
        </label>
        <input
          type="url"
          value={form.website}
          onChange={(e) => handleChange("website", e.target.value)}
          className="mt-1 block h-10 w-full border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        />
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Language Preference
        </label>
        <select
          value={form.language_preference}
          onChange={(e) => handleChange("language_preference", e.target.value)}
          className="mt-1 block h-10 w-full cursor-pointer border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        >
          <option value="en">English</option>
          <option value="bn">Bengali</option>
        </select>
      </div>

      <div>
        <label className="text-xs font-medium uppercase tracking-[0.2em] text-warm-grey">
          Willing to bear translation/publication costs?
        </label>
        <select
          value={form.willing_to_pay_translation_costs}
          onChange={(e) => handleChange("willing_to_pay_translation_costs", e.target.value)}
          className="mt-1 block h-10 w-full cursor-pointer border-b border-charcoal/20 bg-transparent text-sm focus:border-teal focus:outline-none"
        >
          <option value="yes">Yes</option>
          <option value="no">No</option>
          <option value="maybe">Maybe / Contact me first</option>
        </select>
      </div>

      {message && <p className="text-sm text-teal">{message}</p>}

      <div className="flex gap-4 pt-4">
        <button
          onClick={handleSave}
          disabled={isPending}
          className="h-12 cursor-pointer bg-charcoal px-8 text-xs font-medium uppercase tracking-[0.2em] text-alabaster transition-colors duration-500 hover:bg-teal disabled:opacity-50"
        >
          Save Profile
        </button>
        <form action={signOut}>
          <button
            type="submit"
            className="h-12 cursor-pointer border border-charcoal/20 px-8 text-xs font-medium uppercase tracking-[0.2em] text-charcoal transition-colors duration-500 hover:bg-charcoal hover:text-alabaster"
          >
            Sign Out
          </button>
        </form>
      </div>
    </div>
  );
}
