import { Suspense } from "react";
import Interface from "./interface";
import { configured } from "@/lib/config";
export default function Page() {
  return (
    <Suspense fallback={<p>Restolooop…</p>}>
      <Interface
        ready={configured()}
        origin={
          process.env.NEXT_PUBLIC_RESTO_MODE === "demo"
            ? process.env.DEMO_ORIGIN || "http://localhost:3000"
            : process.env.PILOT_ORIGIN || ""
        }
      />
    </Suspense>
  );
}
