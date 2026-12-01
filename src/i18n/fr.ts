// Dictionnaire de l'interface en français. Les autres langues reprendront exactement les mêmes clés.
export const fr = {
  nav: { today: "Aujourd'hui", explore: "Explorer", play: "Jouer", me: "Moi" },
  regions: {
    north_africa: "Afrique du Nord",
    sub_saharan_africa: "Afrique subsaharienne",
    western_europe: "Europe occidentale",
    eastern_europe: "Europe orientale",
    north_america: "Amérique du Nord",
    central_america: "Amérique centrale et Caraïbes",
    south_america: "Amérique du Sud",
    middle_east: "Moyen-Orient",
    east_asia: "Asie de l'Est",
    south_asia: "Asie du Sud",
    southeast_asia: "Asie du Sud-Est",
    central_asia: "Asie centrale",
    oceania: "Océanie",
  },
  roles: { head_of_state: "Chef de l'État", head_of_government: "Chef du gouvernement" },
  common: {
    source: "Source",
    sources: "Sources",
    unavailable: "Indisponible pour le moment.",
    toVerify: "À vérifier",
    readMore: "Lire sur Wikipédia",
    since: "En fonction depuis le",
    back: "Retour",
  },
};

export type Dictionary = typeof fr;
export type RegionCode = keyof Dictionary["regions"];
