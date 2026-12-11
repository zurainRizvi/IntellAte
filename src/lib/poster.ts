/**
 * Card posters are 720×1280 JPEGs, used full size inside the cards. Tiles and
 * phone frames show them much smaller, so they use the 540px WebP made beside
 * each one (`*-poster.sm.webp`, generated from the JPEG).
 */
export function smallPoster(src: string) {
  return /-poster\.jpg$/.test(src) ? src.replace(/\.jpg$/, ".sm.webp") : src;
}
