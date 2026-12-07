import data from "@/data/institutions.json";

export type Institution = {
  group: string;
  qid: string;
  name: string;
  short: string;
  seats: string[];
  founded: number | null;
  summary: string | null;
  logo: string | null;
  languages?: string[];
  leaders?: { office: string | null; qid: string; name: string; image: string | null }[];
  members?: string[];
};

export const INSTITUTIONS_DATA = data as { fetchedAt: string; institutions: Institution[] };
export const INSTITUTIONS = INSTITUTIONS_DATA.institutions;
export const institutionByQid = (qid: string) => INSTITUTIONS.find((i) => i.qid === qid.toUpperCase());
export const institutionsOf = (iso: string) => INSTITUTIONS.filter((i) => i.members?.includes(iso));
