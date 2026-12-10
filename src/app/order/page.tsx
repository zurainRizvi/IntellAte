import { redirect } from "next/navigation";

type SearchParams = Promise<{ design?: string }>;

/** Old entry point: send buyers to the studio for a design, or to the collection. */
export default async function OrderPage({ searchParams }: { searchParams: SearchParams }) {
  const { design } = await searchParams;
  redirect(design && /^[a-z0-9-]+$/.test(design) ? `/order/${design}` : "/invitations");
}
