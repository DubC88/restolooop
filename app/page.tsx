import { Suspense } from "react";
import Interface from "./interface";
import { configured } from "@/lib/config";
export default function Page() {
  return (
    <Suspense fallback={<p>Restolooop…</p>}>
      <Interface ready={configured()} origin={process.env.APP_ORIGIN || ""} />
    </Suspense>
  );
}
