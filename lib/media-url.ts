export function mediaUrl(path: string) {
  const baseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "";
  return `${baseUrl}${path.split("/").map(encodeURIComponent).join("/")}`;
}
