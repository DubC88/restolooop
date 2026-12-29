"use client";
import type { ReactNode } from "react";
import { OnboardingProgress } from "./OnboardingProgress";

export function OnboardingLayout({
  chapter,
  step,
  wide = false,
  children,
}: {
  chapter: number;
  step: number;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <main className={"ob-shell" + (wide ? " ob-wide" : "")}>
      <div className="ob-frame">
        <OnboardingProgress chapter={chapter} />
        <div className="ob-screen" key={step}>
          {children}
        </div>
      </div>
    </main>
  );
}
