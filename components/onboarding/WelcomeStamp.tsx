"use client";
import { useId } from "react";
import { useText } from "@/app/language";

export function WelcomeStamp({
  animate = false,
  size = 96,
}: {
  animate?: boolean;
  size?: number;
}) {
  const t = useText();
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const top = `ob-ws-top-${id}`;
  const bottom = `ob-ws-bottom-${id}`;
  return (
    <span
      className={"ob-wstamp" + (animate ? " is-stamping" : "")}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 120 120"
        role="img"
        aria-label={t(
          "Étampe de bienvenue : Bienvenue chez Restolooop",
          "Welcome stamp: Welcome to Restolooop",
        )}
      >
        <defs>
          <path id={top} d="M60 60m-43 0a43 43 0 1 1 86 0" />
          <path id={bottom} d="M60 60m-45 0a45 45 0 0 0 90 0" />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="57"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
        />
        <circle
          cx="60"
          cy="60"
          r="52"
          fill="none"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle
          cx="60"
          cy="60"
          r="32"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeDasharray="2 3"
        />
        <text
          fontSize="8.2"
          fontWeight="900"
          letterSpacing="0.7"
          fill="currentColor"
          fontFamily="Lato, sans-serif"
        >
          <textPath href={`#${top}`} startOffset="50%" textAnchor="middle">
            WELCOME TO RESTOLOOP
          </textPath>
        </text>
        <text
          fontSize="7.4"
          fontWeight="900"
          letterSpacing="2"
          fill="currentColor"
          fontFamily="Lato, sans-serif"
        >
          <textPath href={`#${bottom}`} startOffset="50%" textAnchor="middle">
            BIENVENUE
          </textPath>
        </text>
        <text
          x="60"
          y="67"
          fontSize="24"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Fraunces, Georgia, serif"
          fontWeight="700"
        >
          ∞
        </text>
        <text
          x="60"
          y="80"
          fontSize="5"
          fontWeight="700"
          letterSpacing="0.9"
          textAnchor="middle"
          fill="currentColor"
          fontFamily="Lato, sans-serif"
        >
          PASSEPORT GOURMAND
        </text>
      </svg>
    </span>
  );
}
