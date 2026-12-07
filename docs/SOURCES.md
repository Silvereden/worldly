# Worldly — Audit des sources (phase 2)

> Date : 30 novembre 2026. Ce document dit **ce que Worldly peut réellement utiliser, à quelles conditions et à quel coût**.
>
> **Légende du niveau de preuve**
> - ✅ **Testé** : j'ai appelé la source moi-même le 30/11/2026 et elle a répondu (scripts `scripts/probe-rss.mjs` et `scripts/probe-institutions.mjs`, résultats bruts dans `docs/sources-rss-test.json` et `docs/sources-institutions-test.json`).
> - 📄 **Documenté** : confirmé par la documentation officielle du fournisseur.
> - ⚠️ **Secondaire** : trouvé seulement dans des sources tierces (comparatifs, agrégateurs). À confirmer auprès du fournisseur.
> - ❓ **Inconnu** : aucune information publique fiable (prix sur devis, conditions non publiées).
>
> Aucun tarif ni aucune possibilité technique n'a été inventé. Quand une information manque, c'est écrit.

---

## 1. Conclusions principales

1. **On peut lancer l'onglet Aujourd'hui sans budget de licence**, avec des **flux RSS publics** (titres, liens, courts résumés) de **52 médias testés dans 12 des 13 régions**, plus GDELT, les sources institutionnelles et Wikimedia. Worldly publiera alors **ses propres synthèses**, avec lien vers chaque original, sans reprendre les articles.
2. **Les agences (Reuters, AP, AFP) ne sont pas accessibles gratuitement.** Leurs contenus sont vendus sous licence, sur devis. Aucun prix public. Elles restent une option pour plus tard.
3. **Un flux RSS public n'est pas une licence.** En Europe, le droit voisin des éditeurs de presse (directive 2019/790, article 15) autorise les **liens** et les **très courts extraits**, mais pas la reprise de textes plus longs sans accord. Worldly doit donc s'en tenir à titre + court extrait + lien, et faire valider cette politique par un juriste avant le lancement public.
4. **La double vérification est faisable, mais en partie seulement de façon automatique.** Les flux donnent assez d'informations pour **repérer qu'un même événement est couvert par plusieurs sources de régions différentes**. Ils ne suffisent pas toujours à prouver que ces sources sont **indépendantes** : beaucoup reprennent une dépêche d'agence sans le dire dans le résumé. **Un vérificateur humain doit ouvrir les articles** pour les sujets publiés comme « vérifiés ».
5. **L'équilibre international est atteignable, mais pas uniforme.** L'Amérique centrale, l'Afrique du Nord et l'Asie centrale ont peu de sources testées et fonctionnelles. Il faut en chercher d'autres, notamment dans d'autres langues que l'anglais (arabe, russe, chinois, swahili…).
6. **Les réseaux sociaux sont soit payants (X), soit réservés (TikTok, LinkedIn), soit limités à l'intégration de publications (Instagram, YouTube).** Ils serviront à **intégrer** des contenus de comptes reconnus, pas à collecter de l'information.
7. **Aucune base gratuite et complète de fiabilité des médias n'existe.** NewsGuard est payant sur devis. Worldly doit tenir **son propre registre**, avec des critères documentés.
8. **La CIA a arrêté le World Factbook en février 2026.** Les fiches pays reposeront sur Wikidata et les API institutionnelles (Banque mondiale, FMI, ONU…). L'API REST Countries, souvent utilisée, renvoie désormais une erreur « version dépréciée ».

---

## 2. Agences de presse

| Agence | Accès | Conditions connues | Coût | Preuve |
|---|---|---|---|---|
| **Reuters** | Reuters Connect (API REST professionnelle : textes, photos, vidéos) | Service B2B. En 2021, l'usage éditorial était tarifé selon l'audience, l'usage commercial sur devis. Quelques flux sont proposés gratuitement sur AWS Marketplace, avec des droits limités. | ❓ Sur devis | ⚠️ (FAQ archivée de 2021, fiches AWS) |
| **Associated Press** | AP Media API / Content API (developer.ap.org) | Les clés anonymes ne renvoient pas de vraies dépêches : une licence AP est nécessaire. | ❓ Un tiers cite 150 $/mois en entrée, non confirmé | ⚠️ |
| **AFP** | AFP API (developers.afp.com), essai gratuit annoncé en 2019 | Usage en production via un accord commercial (AFP Connect) | ❓ Sur devis | ⚠️ |

**Les agences n'ont pas de flux RSS public utilisable.** Celui testé pour Reuters répond 404 ✅.

**Point clé pour la vérification :** quand cinq médias reprennent la même dépêche Reuters, AP ou AFP, cela ne compte que pour **une** origine. Sans licence d'agence, Worldly ne verra pas la dépêche d'origine. Il ne pourra repérer ces reprises que par les mentions « (Reuters) », « avec AFP » dans les textes, ou par la quasi-identité des titres.

Sources : [Reuters sur AWS Marketplace](https://aws.amazon.com/marketplace/pp/prodview-fenzydrvkihnm), [FAQ Reuters archivée](https://webcf.waybackmachine.org/web/20211004045531/https://www.reutersagency.com/en/about/faqs), [API AP (Jentic)](https://jentic.com/apis/developer.ap.org/associated-press.md), [AFP API (GXPress)](https://www.gxpress.net/article/5811/developers-can-customise-access-with-new-agency-api).

---

## 3. API d'actualités (agrégateurs)

| Fournisseur | Ce qu'il apporte | Gratuit | Payant | Usage commercial | Preuve |
|---|---|---|---|---|---|
| **GDELT DOC 2.0** | Recherche dans l'actualité mondiale, plus de 65 langues, pays de la source | Oui, sans clé | — | Autorisé avec citation et lien vers GDELT | ✅ Testé (répond) · 📄 conditions sur gdeltproject.org |
| **NewsAPI.org** | Titres et extraits de nombreuses sources | 100 requêtes/jour, **développement seulement**, 24 h de décalage | Business annoncé à 449 $/mois (250 000 requêtes). Un autre comparatif dit 249,99 $. | Payant obligatoire | ⚠️ |
| **NewsData.io** | 89 langues annoncées | 200 crédits/jour, 12 h de décalage | 199,99 à 1 299,99 $/mois | ❓ | ⚠️ |
| **Event Registry (NewsAPI.ai)** | 150 000 sources, plus de 50 langues annoncées, regroupement par événement | ❓ | Sur devis (90 $/mois cité par un tiers) | ❓ | ⚠️ |
| **GNews** | 22 langues (13 selon un autre tiers) | 100 requêtes/jour | À partir de 11,99 $/mois | ❓ | ⚠️ |
| **Perigon** | Regroupement d'articles, enrichissements | Essai | 250 à 550 $/mois annoncés par Perigon | ❓ | ⚠️ (source du vendeur) |

**À retenir :**
- **GDELT est la seule option gratuite, autorisée commercialement et vraiment mondiale.** Mais elle est inégale : un développeur signale de nombreux refus de l'API, et les limites de débit officielles ne sont pas claires. GDELT servira à **découvrir** et **mesurer la couverture**, pas comme source de faits.
- **Event Registry** regroupe déjà les articles par événement : c'est exactement le besoin de la double vérification. Il faut demander un devis avant de développer notre propre regroupement.

Sources : [à propos de GDELT](https://www.gdeltproject.org/about.html), [GDELT : retour d'expérience](https://jwatte.com/blog/gdelt-open-data-kalev-leetaru/), [tarifs NewsAPI](https://newsapi.org/pricing), [comparatif Geekflare 2026](https://geekflare.com/guides/global-news-api/), [comparatif Perigon 2026](https://perigon.io/blog/best-news-apis-in-2026), [NewsData.io sur G2](https://www.g2.com/products/algodom-media-llp-newsdata-io-news-api/pricing).

---

## 4. API des médias

| Média | API | Conditions | Preuve |
|---|---|---|---|
| **The Guardian** | Open Platform (texte intégral) | Clé gratuite **non commerciale**, clé commerciale payante. Un utilisateur cite une clause interdisant l'usage pour l'apprentissage automatique et la fouille de texte. | ⚠️ Conditions officielles à lire |
| **New York Times** | Article Search, Top Stories… (titre, résumé, métadonnées) | Usage **non commercial** selon des sources universitaires | ⚠️ |

**Conséquence :** utilisables pour un prototype non commercial. Il faut un accord avant tout lancement commercial.

Sources : [groupe Guardian API](https://groups.google.com/g/guardian-api-talk), [lancement commercial de l'Open Platform](https://www.journalism.co.uk/guardian-039-s-open-platform-launches-commercially/), [API du NYT (Berkeley D-Lab)](https://dlab.berkeley.edu/news/getting-started-nyt-api).

---

## 5. Flux RSS : test réel de 62 flux (30/11/2026)

**52 flux sur 62 fonctionnent** (réponse 200, flux valide, articles récents). Détail brut : `docs/sources-rss-test.json`.

| Région | ✅ Fonctionne | ❌ Échec (code) |
|---|---|---|
| **Europe occidentale** | BBC World, France 24, Deutsche Welle, The Guardian, Le Monde International, El País, Financial Times, RFI | Reuters (404) |
| **Europe orientale** | Meduza (anglais), Balkan Insight, Notes from Poland | Kyiv Independent (404 : adresse à corriger) |
| **Amérique du Nord** | NPR, CBC, New York Times, Washington Post | — |
| **Amérique centrale** | Confidencial (Nicaragua) | El Faro (404), Plaza Pública (404) |
| **Amérique du Sud** | Agência Brasil, Folha de S.Paulo, La Nación, El Tiempo, El País América, MercoPress | — |
| **Afrique du Nord** | Jeune Afrique (basé à Paris) · **ajout du 30/11 :** Hespress (arabe et français), TelQuel, Le Desk, Yabiladi (Maroc) | Le 360 (404), Ahram Online (403 : refuse les robots), **2M, SNRT/Al Oula et MAP (403 : refusent les accès automatiques ; pistes : chaînes YouTube officielles via l'API YouTube, ou demande de partenariat)**, Médias24, H24info (pas de flux) |
| **Afrique subsaharienne** | Africanews (anglais et français), Daily Maverick, The Africa Report, Nation Africa, Premium Times, BBC Afrique | Mail & Guardian (404) |
| **Moyen-Orient** | Al Jazeera, Middle East Eye, Arab News, The National, Asharq Al-Awsat | L'Orient-Le Jour (403) |
| **Asie de l'Est** | Nikkei Asia, The Japan Times, South China Morning Post, Yonhap | — |
| **Asie du Sud** | The Hindu, Dawn | The Daily Star (répond, mais **flux figé en 2022**) |
| **Asie du Sud-Est** | The Straits Times, CNA, Rappler | — |
| **Asie centrale** | The Times of Central Asia | Eurasianet (403) |
| **Océanie** | ABC Australia, RNZ Pacific, Sydney Morning Herald | RNZ World (flux vide) |
| **International** | ONU Info, OMS, Global Voices | — |

**Limites à connaître :**
- **Un flux RSS donne un titre, un lien, une date et un court résumé**, rarement le texte complet. Les flux du FT, du NYT, de Nikkei Asia ou du Washington Post renvoient vers des **articles payants**. Worldly ne doit jamais contourner ces paywalls.
- **Les conditions d'utilisation des flux varient** et sont souvent limitées à l'usage personnel. ❓ Elles n'ont pas encore été lues média par média. Ce sera l'étape suivante pour le registre (§9).
- **Langues :** le test ne couvre que l'anglais, le français, l'espagnol et le portugais. Il manque des sources en **arabe, chinois, russe, hindi, swahili, japonais, coréen, turc, persan**… C'est indispensable pour un vrai « Vu d'ailleurs ».
- **Régions fragiles :** Amérique centrale (1 source), Afrique du Nord (1), Asie centrale (1). C'est la priorité des prochaines recherches de sources.
- **Médias d'État :** certains médias utiles pour connaître la position officielle d'un pays sont financés ou contrôlés par un État (par exemple Al Jazeera par le Qatar, Agência Brasil par l'État brésilien). Ils doivent être **étiquetés comme tels** dans le registre. Ils peuvent servir à présenter la position officielle d'un pays, jamais de seconde source indépendante sur un fait qui concerne ce même État.

---

## 6. Sources institutionnelles : test réel (30/11/2026)

| Institution | API testée | Résultat | Clé | Usage dans Worldly |
|---|---|---|---|---|
| **Banque mondiale** | Indicateurs (PIB…) | ✅ 200, données mises à jour le 11/11/2026 | Non | PIB, population, indicateurs des fiches pays |
| **FMI** | DataMapper (croissance du PIB) | ✅ 200 | Non | Prévisions économiques |
| **OMS** | Global Health Observatory (espérance de vie) | ✅ 200 | Non | Santé par pays |
| **OCDE** | SDMX | ✅ 200 | Non | Statistiques des pays membres |
| **Eurostat** | Statistiques (population) | ✅ 200 | Non | Europe |
| **ONU** | API des Objectifs de développement durable | ✅ 200 | Non | Indicateurs mondiaux |
| **UNESCO** | Institut de statistique (UIS) | ✅ 200 | Non | Éducation |
| **BCE** | Taux de change | ✅ 200 | Non | Économie, monnaies |
| **Copernicus (UE)** | Catalogue du service climat | ✅ 200 | Pour télécharger les données | Climat |
| **NASA** | Image du jour (clé de démonstration) | ❌ 500 au moment du test | Clé gratuite | Le savais-tu, sciences (à retester avec une vraie clé) |
| **Wikidata** | SPARQL (dirigeants) | ✅ 200 | Non | Pays, dirigeants, capitales (déjà utilisé) |
| **Wikimedia** | Ce jour-là (français) | ✅ 200 | Non | Ce jour-là, Le savais-tu |
| **REST Countries** | v3.1 | ❌ « version dépréciée » | — | **À ne pas utiliser** |
| **GIEC** | — | Pas d'API : rapports PDF | — | Références citées manuellement |
| **Banques centrales, instituts statistiques nationaux** | Non testés | ❓ | — | À recenser pays par pays |

**Licences :** les données de la Banque mondiale sont en général sous licence CC BY 4.0, Wikidata sous CC0, Wikipédia sous CC BY-SA ✅ (déjà appliqué dans le jeu). Les conditions de chaque autre institution doivent être relevées dans le registre (❓ pas encore fait).

**World Factbook de la CIA :** publication **arrêtée le 4 février 2026** 📄. Ce n'est plus une source.

Sources : [NBC News](https://www.nbcnews.com/politics/politics-news/cia-discontinues-publication-world-factbook-reference-tool-rcna257515), [RNZ](https://www.rnz.co.nz/news/world/586171/cia-terminates-world-factbook-overthrowing-reference-regime).

---

## 7. Réseaux sociaux

| Réseau | Accès officiel | Coût | Usage possible pour Worldly | Preuve |
|---|---|---|---|---|
| **X** | API en paiement à l'usage | 0,005 $ par publication lue d'un autre compte, 0,01 $ par profil. Plafond mensuel de 2 ou 3 millions de lectures selon les sources. Entreprise sur devis. | Suivre une liste courte de comptes vérifiés (agences, institutions). Budget à plafonner. | 📄 docs.x.com |
| **YouTube** | Data API v3 | Gratuit, 10 000 unités/jour par projet. Au-delà, audit de conformité. | Rechercher et intégrer des vidéos de vulgarisateurs et de médias reconnus | 📄 |
| **TikTok** | Research API **réservée aux chercheurs non commerciaux**. Display API (contenus d'un créateur avec son accord). Intégration de vidéos publiques (« Embed Player »). | — | **Uniquement intégrer** des vidéos publiques choisies par la rédaction. Pas de collecte. | 📄 developers.tiktok.com |
| **Instagram / Facebook / Threads** | oEmbed. **Depuis le 15 juin 2026, sans jeton ni validation de l'app** pour les contenus publics. | Gratuit | Intégrer des publications publiques choisies | 📄 blog Meta |
| **LinkedIn** | Accès soumis à approbation ; lecture limitée aux publications de l'utilisateur ou des pages qu'il administre | — | **Pas d'usage réaliste** pour de la veille | 📄 Microsoft Learn |

**Règle :** les réseaux sociaux servent à **découvrir** des sujets et à **intégrer** des contenus de comptes reconnus (journalistes, institutions, scientifiques, vulgarisateurs). **Jamais de preuve de vérification**, jamais d'aspiration non autorisée.

Sources : [tarifs de l'API X](https://docs.x.com/x-api/getting-started/pricing), [quotas YouTube](https://developers.google.com/youtube/v3/guides/quota_and_compliance_audits), [FAQ Research API de TikTok](https://developers.tiktok.com/doc/research-api-faq), [Display API de TikTok](https://developers.tiktok.com/docs/en/display-api-overview), [oEmbed Meta sans jeton](https://developers.facebook.com/blog/post/2026/06/15/tokenless-access-to-meta-oembed-apis/), [accès aux API LinkedIn](https://learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access).

---

## 8. Contenus payants sous licence

| Fournisseur | Ce qu'il propose | Prix | Preuve |
|---|---|---|---|
| **Dow Jones Factiva** | Plus de 8 000 sources sous licence, y compris pour l'IA générative. API de recherche, flux. Rémunère les éditeurs. | ❓ Sur devis | ⚠️ |
| **Newstex** | Réseau de plus de 1 600 éditeurs sous licence pour applications et API, attribution incluse | ❓ Sur devis | ⚠️ (site du vendeur) |
| **LexisNexis** | API d'actualités professionnelle | ❓ | ⚠️ |
| **PressReader** | Distribution de journaux numériques. Pas de programme d'API de licence trouvé. | ❓ | ⚠️ |
| **Wikimedia Enterprise** | Accès commercial à Wikipédia. Gratuit jusqu'à un volume défini (10 000 requêtes Snapshot), puis 0,01 $ par requête. Illimité à partir de 100 000 $/an. | Partiellement publié | ⚠️ Page de tarifs possiblement ancienne |

**Recommandation :** ne pas acheter de licence avant d'avoir des utilisateurs. Demander toutefois **3 devis** (Event Registry, une agence, Factiva ou Newstex) pour chiffrer la version suivante.

**Interdits rappelés :** pas de contournement de paywall, pas de reproduction d'article protégé, pas de service d'« API » tiers qui aspire des sites sans licence (plusieurs existent pour Reuters et AP sur Apify, au moins un pour AFP sur parse.bot ; ils ne donnent aucun droit).

Sources : [Factiva : 8 000 sources](https://www.journalism.co.uk/dow-jones-factiva-surpasses-8-000-licensed-sources-for-genai-applications/), [Newstex](https://www.newstex.com/), [tarifs Wikimedia Enterprise](https://enterprise.wikimedia.com/pricing/), [principes de Wikimedia Enterprise](https://meta.wikimedia.org/wiki/Wikimedia_Enterprise/Principles).

---

## 9. Évaluer la fiabilité des sources

**Aucune base gratuite et complète n'existe.** Il faut donc un registre maison, fondé sur des critères publics.

| Outil | Ce qu'il apporte | Accès | Preuve |
|---|---|---|---|
| **NewsGuard** | Notes de fiabilité de plus de 35 000 sites selon 9 critères journalistiques, revues chaque année | Licence payante sur devis (API, tableau de bord) | 📄 newsguardtech.com |
| **Indice RSF de la liberté de la presse 2026** | Contexte par pays (180 pays, 5 indicateurs). Ne note pas les médias un par un. | Consultable sur rsf.org. Téléchargement 2026 non trouvé. | 📄 |
| **Google Fact Check Tools API** | Recherche dans les vérifications publiées par les fact-checkeurs (balisage ClaimReview) | Clé API. Gratuité non confirmée. Version « v1alpha1 ». | 📄 |
| **Media Ownership Monitor (RSF)** | Propriété des médias par pays | ❓ Non trouvé dans cette recherche | ❓ |
| **Journalism Trust Initiative (RSF), signataires de l'IFCN** | Certifications de pratiques journalistiques et de fact-checking | ❓ À vérifier | ❓ Hypothèse |

**Critères proposés pour le registre de Worldly**, chacun documenté par un lien :
1. **Propriété et financement** : privé, public indépendant, contrôlé par un État, partisan.
2. **Transparence** : mentions légales, direction de la rédaction identifiée, politique de corrections publiée.
3. **Historique** : corrections et rétractations notables, condamnations.
4. **Méthode** : sources citées, séparation entre faits et opinions.
5. **Contexte du pays** : score RSF (un média d'un pays très peu libre peut être fiable s'il est indépendant, ou au contraire sous contrainte).
6. **Certifications externes**, si disponibles (JTI, IFCN, note NewsGuard si licence).

**Format du registre** (sera créé en phase 4) : nom · pays · région · langue · domaine · type · propriétaire · méthode d'accès · URL du flux · conditions d'utilisation (lien et résumé) · niveau de fiabilité et justification · utilisable comme source indépendante (oui/non) · date de dernière vérification.

Sources : [NewsGuard](https://www.newsguardtech.com/solutions/news-reliability-ratings/), [Indice RSF 2026](https://rsf.org/en/2026-rsf-index-press-freedom-25-year-low?year=2026), [méthodologie RSF 2026](https://rsf.org/en/methodology-used-compiling-world-press-freedom-index-2026), [Google Fact Check Tools API](https://developers.google.com/fact-check/tools/api/).

---

## 10. Données politiques (cercle politique, phase 7)

| Jeu de données | Contenu | Licence | Preuve |
|---|---|---|---|
| **Chapel Hill Expert Survey (CHES)** | Positions des partis européens sur plusieurs dimensions, notées par des experts, depuis 1999 | CC BY 4.0 (copie hébergée par l'université d'Essex) | ⚠️ À confirmer sur chesdata.eu |
| **Manifesto Project** | Analyse de milliers de programmes électoraux | ❓ Conditions de l'API non trouvées | ⚠️ |
| **V-Party (V-Dem)** | Identité et organisation des partis dans le monde entier | ❓ Licence non trouvée | ⚠️ |

**Conséquence :** V-Party est la piste la plus mondiale (pas seulement l'Europe). Ses conditions d'utilisation doivent être vérifiées avant la phase 7.

Sources : [CHES à l'université d'Essex](https://researchdata.essex.ac.uk/145/), [V-Party (QoG)](https://datafinder.qog.gu.se/dataset/vparty), [Party Facts](https://partyfacts.herokuapp.com/documentation/datasets).

---

## 11. Musique (phase 7)

| Fournisseur | Situation | Preuve |
|---|---|---|
| **Spotify** | Mode Développement limité aux projets personnels non commerciaux (Premium, 5 utilisateurs) depuis février 2026. Recommandations, artistes similaires et playlists éditoriales fermés aux nouvelles apps depuis fin 2024. Mode étendu réservé aux organisations qui remplissent les critères. | 📄 (vérifié pour la v1 de la conception) |
| **Last.fm** | API gratuite, mais données **réservées à l'usage non commercial**. Usage commercial possible avec un accord (partners@last.fm). | 📄 last.fm/api/tos |
| **Deezer** | ❓ Conditions non trouvées | ❓ |

**Conséquence :** la musique reste une extension. Dès qu'il y a un projet commercial, il faudra un accord avec Last.fm ou une autre source.

Sources : [conditions de l'API Last.fm](https://www.last.fm/api/tos), [blog Spotify, février 2026](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security).

---

## 12. Ce qui est possible pour la vérification croisée

| Étape (CONCEPTION §5) | Faisable avec les sources gratuites ? | Comment |
|---|---|---|
| Identifier la source originale | 🟡 Partiellement | Lien de l'article. Pour les dépêches, seulement si l'agence est mentionnée. |
| Trouver une 2e source indépendante | 🟢 Souvent | Regrouper les titres de 52 flux et de GDELT par événement (mots-clés, entités, dates), en privilégiant des **régions et propriétaires différents** |
| Comparer dates, chiffres, lieux | 🟡 Partiellement | Les résumés RSS sont courts. Le vérificateur humain ouvre les articles. |
| Détecter les reprises d'une même dépêche | 🟡 Partiellement | Mentions « Reuters/AP/AFP », titres quasi identiques. Une licence d'agence ou Event Registry améliorerait beaucoup ce point. |
| Sources primaires | 🟢 Oui | API institutionnelles, communiqués officiels (ONU, OMS…), décisions publiées |
| Vérifications de fact-checkeurs | 🟢 Oui (si la clé reste gratuite) | Google Fact Check Tools API |
| Relecture humaine des sujets sensibles | 🟢 Oui | Interface de relecture (phase 4/5) |

**Volume réaliste au lancement : 5 à 15 sujets vérifiés par jour**, avec au moins une personne pour relire.

---

## 13. Coûts : synthèse

| Poste | Option de départ | Coût mensuel estimé | Fiabilité du chiffre |
|---|---|---|---|
| Actualités | RSS (52 flux testés) + GDELT | 0 € | ✅ |
| Données pays et dirigeants | Wikidata + API institutionnelles | 0 € | ✅ |
| Ce jour-là, Le savais-tu | Wikimedia | 0 € (gratuit jusqu'à un certain volume pour Wikimedia Enterprise si nécessaire) | ✅ / ⚠️ |
| Fact-checks existants | Google Fact Check Tools | Probablement 0 € | ❓ |
| Réseaux sociaux | YouTube + intégrations Meta/TikTok | 0 € | 📄 |
| X (facultatif) | Paiement à l'usage | Ex. 10 000 publications lues = 50 $ | 📄 |
| Agrégateur d'actualités (facultatif) | NewsData.io / Event Registry / NewsAPI | 200 à 500 $ (sur devis pour Event Registry) | ⚠️ |
| Licence d'agence (plus tard) | Reuters / AP / AFP | ❓ Sur devis | ❓ |
| Notes de fiabilité (facultatif) | NewsGuard | ❓ Sur devis | ❓ |
| IA (synthèses, niveaux, Professeur) | Claude | **À estimer en phase 4** selon les volumes | — |
| Hébergement et base | Vercel + Supabase | Offres gratuites pour développer. Plans payants au lancement (à chiffrer en phase 4). | — |
| **Humain** | Relecture éditoriale | **Le poste le plus important**, non chiffrable ici | — |

---

## 14. Recommandation pour le MVP

1. **Sources d'actualité :** les 52 flux RSS fonctionnels + GDELT, déclarés dans un **registre des sources** (base de données), avec type, propriétaire et région.
2. **Avant la phase 5 :**
   - lire les conditions d'utilisation des flux des 52 médias, en commençant par une quinzaine (au moins une par région) ;
   - trouver **2 à 3 sources de plus** pour l'Amérique centrale, l'Afrique du Nord et l'Asie centrale ;
   - ajouter des sources en **arabe, chinois, russe, hindi, swahili, turc, persan**.
3. **Demander 3 devis** pour la version suivante : Event Registry, une agence (AFP ou Reuters), Factiva ou Newstex.
4. **Faire valider par un juriste** la politique « titre + très court extrait + lien + synthèse propre ».
5. **Ne pas intégrer X, TikTok ni LinkedIn au MVP.** YouTube et les intégrations Meta seulement si la rédaction choisit des contenus.

## 15. Ce qui reste à vérifier

| Point | Pourquoi c'est important |
|---|---|
| Conditions d'utilisation des flux RSS, média par média | Droit de réutiliser titres et extraits |
| Conditions officielles du Guardian et du NYT (2026) | Pas confirmées à la source |
| Gratuité et quotas de Google Fact Check Tools | Coût de la vérification |
| Licences V-Party, Manifesto Project ; CHES sur le site officiel | Cercle politique |
| Conditions de l'API Deezer | Musique |
| NASA avec une vraie clé | Échec au moment du test |
| Téléchargement des données RSF 2026, Media Ownership Monitor, Journalism Trust Initiative | Registre de fiabilité |
| Devis Event Registry, agences, Factiva, Newstex | Budget de la version suivante |
| Adresses correctes des flux en échec (Kyiv Independent, El Faro, Mail & Guardian, RNZ World…) | Couverture régionale |
