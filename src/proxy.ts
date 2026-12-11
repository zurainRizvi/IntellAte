import { NextResponse, type NextRequest } from "next/server";

/**
 * The studio's films and pictures play on the site but can't be opened on
 * their own (to save them) or shown on other sites. A page's <video> and
 * <img> ask with Sec-Fetch-Dest "video"/"image"; opening the file in a tab is
 * "document", "Save video as" and scripts are "empty", other sites are
 * "cross-site". Those are refused.
 */
export function proxy(request: NextRequest) {
  const dest = request.headers.get("sec-fetch-dest");
  const site = request.headers.get("sec-fetch-site");
  const video = /\.(mp4|webm|mov|m4v)$/i.test(request.nextUrl.pathname);
  const blocked = dest === "document" || dest === "iframe" || site === "cross-site" || (video && dest === "empty");
  if (blocked) return new NextResponse("This file can only be viewed on the IntellAte site.", { status: 403, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });
  const res = NextResponse.next();
  res.headers.set("content-disposition", "inline");
  res.headers.set("x-robots-tag", "noindex, noimageindex");
  return res;
}

export const config = {
  matcher: ["/cards/:path*"],
};
