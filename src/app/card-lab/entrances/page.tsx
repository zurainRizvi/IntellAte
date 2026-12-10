import type { Metadata } from "next";
import { entranceKind } from "@/engine/schema";
import { EntranceLab } from "@/engine/entrances/lab";

export const metadata: Metadata = {
  title: "Entrance lab · IntellAte",
  robots: { index: false, follow: false },
};

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function EntranceLabPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const kind = entranceKind.safeParse(one(sp.kind));
  return (
    <EntranceLab
      initialKind={kind.success ? kind.data : "curtain"}
      initialPalette={one(sp.palette) ?? "ivory"}
      initialLocale={one(sp.locale) === "ur" ? "ur" : "en"}
      initialReduced={one(sp.reduced) === "1"}
      bare={one(sp.bare) === "1"}
    />
  );
}
