import { useEffect, useState } from "react";
import { useLocation } from "wouter";

/**
 * Safari ITP fix: after the OAuth callback, the server redirects here
 * (same origin) instead of setting the cookie directly during the
 * cross-origin redirect. This page calls /api/oauth/set-cookie (same origin)
 * which Safari trusts, then navigates to the dashboard.
 */
export default function AuthCompletePage() {
  const [, setLocation] = useLocation();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const t = params.get("t");

    if (!t) {
      setError("Missing auth token. Please try signing in again.");
      return;
    }

    // Call the same-origin endpoint to set the session cookie.
    // Safari allows cookies set by same-origin requests.
    fetch(`/api/oauth/set-cookie?t=${encodeURIComponent(t)}`, {
      credentials: "include",
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to set session cookie");
        return res.json();
      })
      .then(() => {
        // Cookie is now set — navigate to the dashboard
        window.location.replace("/");
      })
      .catch((err) => {
        console.error("[AuthComplete] Failed to set cookie", err);
        setError("Sign-in failed. Please try again.");
      });
  }, [setLocation]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4 p-8">
          <p className="text-red-500 font-medium">{error}</p>
          <a
            href="/"
            className="inline-block px-6 py-2 bg-green-600 text-white rounded-lg text-sm font-medium"
          >
            Back to home
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="w-10 h-10 border-2 border-green-600 border-t-transparent rounded-full animate-spin" />
        <p className="text-gray-500 text-sm">Completing sign-in...</p>
      </div>
    </div>
  );
}
