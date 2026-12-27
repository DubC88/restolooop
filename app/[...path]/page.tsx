import { Suspense } from "react";
import { notFound } from "next/navigation";
import Page from "../page";
async function Checked({ params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (
    ["demo", "pair"].includes(path) &&
    process.env.NEXT_PUBLIC_RESTO_MODE !== "demo"
  )
    notFound();
  if (
    !/^(demo|pair|onboarding|me(\/(passport|rewards|saved|invites))?|explore|q\/[\w-]+|invite\/[\w-]+|admin|staff|dashboard|sign-in|join|restaurants(\/start)?)$/.test(
      path,
    )
  )
    notFound();
  return <Page />;
}
export default function Route({
  params,
}: {
  params: Promise<{ path: string[] }>;
}) {
  return (
    <Suspense fallback={null}>
      <Checked params={params} />
    </Suspense>
  );
}
