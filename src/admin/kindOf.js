import { youtubeEmbedUrl } from "../../shared/video";

export const isVideo = (item) => Boolean(youtubeEmbedUrl(item.url));

/** What an item of the content is, for the panel. */
export const kindOf = (item) => (item.is_text ? "Texto" : isVideo(item) ? "Vídeo" : item.url ? "Link" : "Arquivo");
