"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { OnboardingState } from "@/lib/onboarding";
import { rpc, rpcCode } from "@/lib/rpc";

export function useMemberState(path: string) {
  const router = useRouter();
  const [state, setState] = useState<OnboardingState | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    rpc<OnboardingState>("onboarding", "", "state")
      .then((result) => {
        if (!active) return;
        if (!result.member || !result.completed) {
          router.replace("/onboarding");
          return;
        }
        setState(result);
      })
      .catch((failure) => {
        if (!active) return;
        const code = rpcCode(failure);
        if (code === "login") {
          router.replace(
            "/sign-in?next=" + encodeURIComponent(path),
          );
          return;
        }
        setError(code);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [path, router]);

  return { state, setState, error, loading };
}
