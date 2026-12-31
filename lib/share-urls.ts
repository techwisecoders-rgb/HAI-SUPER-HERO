export const SITE_ORIGIN = "https://www.haisuperhero.com";

export type EcosystemShareKind = "diary" | "letter" | "news" | "invitation";

const ECOSYSTEM_PATH_PREFIX: Record<EcosystemShareKind, string> = {
  diary: "/AI_Diary",
  letter: "/AI_Letter",
  news: "/AI_News",
  invitation: "/AI_Invitation",
};

export function getPostSharePath(id: string): string {
  return `/AI_POSTS/${encodeURIComponent(id)}`;
}

export function getPostShareUrl(id: string): string {
  return `${SITE_ORIGIN}${getPostSharePath(id)}`;
}

export function getEcosystemSharePath(kind: EcosystemShareKind, id: string): string {
  return `${ECOSYSTEM_PATH_PREFIX[kind]}/${encodeURIComponent(id)}`;
}

export function getEcosystemShareUrl(kind: EcosystemShareKind, id: string): string {
  return `${SITE_ORIGIN}${getEcosystemSharePath(kind, id)}`;
}
