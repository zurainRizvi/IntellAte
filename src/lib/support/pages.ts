/**
 * What a person would call a page of the site. Used wherever a path would
 * otherwise show (a link Noor wrote as a bare path, the "where did it happen"
 * field), so visitors never see things like "/create/card".
 */
const NAMES: [RegExp, string][] = [
  [/^\/$/, "the home page"],
  [/^\/#packages$/, "Packages"],
  [/^\/#cinematics$/, "Cinematics"],
  [/^\/#how$/, "How it works"],
  [/^\/#faq$/, "the FAQ"],
  [/^\/#try$/, "the live demo"],
  [/^\/invitations\?category=([a-z-]+)/, "$1 designs"],
  [/^\/invitations\/?(\?.*)?$/, "the collection"],
  [/^\/order\//, "the order page"],
  [/^\/create\/card/, "the card editor"],
  [/^\/create\/website/, "the website brief"],
  [/^\/create\/cinematic/, "the cinematic brief"],
  [/^\/create\/?$/, "Create your own"],
  [/^\/custom/, "the custom brief"],
  [/^\/contact/, "Contact"],
  [/^\/help/, "Help & support"],
  [/^\/schedule/, "Schedule a call"],
  [/^\/report/, "Report a problem"],
];

export function pageName(path: string, titleOf?: (slug: string) => string | undefined): string {
  const design = path.match(/^\/invitations\/([a-z0-9-]+)/);
  if (design) {
    const title = titleOf?.(design[1]);
    return title ? `the ${title} design` : "a design page";
  }
  for (const [re, name] of NAMES) {
    const m = path.match(re);
    if (m) return name.replace("$1", (m[1] ?? "").replace(/-/g, " "));
  }
  return "this page";
}

/** True for text that's just a site path, like "/contact" or "/invitations/sitara". */
export const looksLikePath = (text: string) => /^\/[\w\-/?=&#.]*$/.test(text.trim());
