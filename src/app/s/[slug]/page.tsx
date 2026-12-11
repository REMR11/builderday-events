import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/ui/Unavailable";
import { getSharedSol } from "@/lib/supabase/server";

/** Enlace corto de "compartir tu sol": busca la fecha en Supabase y lleva a /my-sol. */
async function Resolve({ params }: { params: PageProps<"/s/[slug]">["params"] }): Promise<never> {
  const shared = await getSharedSol((await params).slug);
  if (!shared) notFound();
  redirect(`/my-sol?date=${shared.day}&tz=${shared.tzMinutes}`);
}

export default function SharedSolPage({ params }: PageProps<"/s/[slug]">) {
  return (
    <Suspense fallback={<Loading label="el enlace" className="mx-6 my-16 sm:mx-10" />}>
      <Resolve params={params} />
    </Suspense>
  );
}
