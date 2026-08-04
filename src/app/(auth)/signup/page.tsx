"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { signUpWithEmail } from "@/lib/actions/auth";
import { createClient } from "@/lib/supabase/client";

function SignupForm() {
  const searchParams = useSearchParams();
  const invite = searchParams.get("invite") ?? "";
  const invitedEmail = searchParams.get("email") ?? "";

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError(null);
    if (invite) {
      formData.set("invite", invite);
    }
    const result = await signUpWithEmail(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    const supabase = createClient();
    const redirectTo = invite
      ? `${window.location.origin}/callback?invite=${encodeURIComponent(invite)}&next=${encodeURIComponent("/sutradhar/dashboard")}`
      : `${window.location.origin}/callback`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) {
      setError(error.message);
    }
  }

  return (
    <>
      {invite && (
        <p className="mt-4 rounded border border-teal/30 bg-teal/5 px-3 py-2 text-sm text-charcoal">
          You were invited to become Sutradhar of a topic. Sign up with the invited email
          and you will be assigned that role automatically.
        </p>
      )}

      {error && <p className="mt-4 text-sm text-red-600">{error}</p>}

      <form action={handleSubmit} className="mt-8 flex flex-col gap-4">
        {invite ? <input type="hidden" name="invite" value={invite} /> : null}

        <div className="flex flex-col gap-1">
          <label htmlFor="name" className="text-sm font-medium text-[#1A1A1A]">
            Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            autoComplete="name"
            className="border border-[#1A1A1A] bg-[#F9F8F6] px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#6C6863] outline-none transition-colors duration-300 focus:border-[#2B6B5E]"
            placeholder="Your full name"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="email" className="text-sm font-medium text-[#1A1A1A]">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            defaultValue={invitedEmail}
            autoComplete="email"
            className="border border-[#1A1A1A] bg-[#F9F8F6] px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#6C6863] outline-none transition-colors duration-300 focus:border-[#2B6B5E]"
            placeholder="you@example.com"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="password" className="text-sm font-medium text-[#1A1A1A]">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="new-password"
            className="border border-[#1A1A1A] bg-[#F9F8F6] px-3 py-2 text-sm text-[#1A1A1A] placeholder:text-[#6C6863] outline-none transition-colors duration-300 focus:border-[#2B6B5E]"
            placeholder="Choose a password"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-2 bg-[#1A1A1A] px-4 py-2.5 text-sm font-medium text-[#F9F8F6] transition-colors duration-300 hover:bg-[#2B6B5E] disabled:opacity-50"
        >
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <div className="mt-8 border-t border-[#1A1A1A]/10 pt-6">
        <button
          type="button"
          onClick={handleGoogle}
          className="w-full border border-[#1A1A1A] bg-[#F9F8F6] px-4 py-2.5 text-sm font-medium text-[#1A1A1A] transition-colors duration-300 hover:bg-[#EBE5DE]"
        >
          Continue with Google
        </button>
      </div>

      <p className="mt-6 text-center text-sm text-[#6C6863]">
        Already have an account?{" "}
        <Link
          href={
            invite
              ? `/login?invite=${encodeURIComponent(invite)}&email=${encodeURIComponent(invitedEmail)}`
              : "/login"
          }
          className="text-[#2B6B5E] underline-offset-2 transition-colors duration-300 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </>
  );
}

export default function SignupPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F9F8F6] px-6 py-24">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Image
            src="/logo.png"
            alt="Anekanta"
            width={64}
            height={64}
            className="object-contain"
            priority
          />
        </div>
        <h1
          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          className="text-3xl font-semibold text-[#1A1A1A]"
        >
          Create your account
        </h1>
        <p className="mt-2 text-sm text-[#6C6863]">Join the structured dialogue.</p>

        <Suspense fallback={<p className="mt-8 text-sm text-[#6C6863]">Loading…</p>}>
          <SignupForm />
        </Suspense>
      </div>
    </main>
  );
}
