export function mediaUrl(path: string, baseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL ?? "") {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  if (!baseUrl) return encodedPath;

  return `${baseUrl.replace(/\/+$/, "")}/${encodedPath.replace(/^\/+/, "")}`;
}
