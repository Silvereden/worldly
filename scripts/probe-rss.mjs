// Phase 2 : vérifie quels flux RSS de médias répondent réellement.
// Usage : node scripts/probe-rss.mjs > docs/sources-rss-test.json
// Ne télécharge que les flux publics (titre, lien, date), comme un lecteur RSS.
const FEEDS = [
  // [région, média, langue, url]
  ["Europe occidentale", "BBC News – World", "en", "https://feeds.bbci.co.uk/news/world/rss.xml"],
  ["Europe occidentale", "France 24", "fr", "https://www.france24.com/fr/rss"],
  ["Europe occidentale", "Deutsche Welle", "en", "https://rss.dw.com/rdf/rss-en-all"],
  ["Europe occidentale", "The Guardian – World", "en", "https://www.theguardian.com/world/rss"],
  ["Europe occidentale", "Le Monde – International", "fr", "https://www.lemonde.fr/international/rss_full.xml"],
  ["Europe occidentale", "El País", "es", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/portada"],
  ["Europe occidentale", "Financial Times – World", "en", "https://www.ft.com/world?format=rss"],
  ["Europe occidentale", "RFI", "fr", "https://www.rfi.fr/fr/rss"],
  ["Europe occidentale", "Reuters (flux public)", "en", "https://www.reutersagency.com/feed/"],
  ["Europe orientale", "Kyiv Independent", "en", "https://kyivindependent.com/rss/"],
  ["Europe orientale", "Meduza (anglais)", "en", "https://meduza.io/rss/en/all"],
  ["Europe orientale", "Balkan Insight", "en", "https://balkaninsight.com/feed/"],
  ["Europe orientale", "Notes from Poland", "en", "https://notesfrompoland.com/feed/"],
  ["Amérique du Nord", "NPR – World", "en", "https://feeds.npr.org/1004/rss.xml"],
  ["Amérique du Nord", "CBC – World", "en", "https://www.cbc.ca/webfeed/rss/rss-world"],
  ["Amérique du Nord", "New York Times – World", "en", "https://rss.nytimes.com/services/xml/rss/nyt/World.xml"],
  ["Amérique du Nord", "Washington Post – World", "en", "https://feeds.washingtonpost.com/rss/world"],
  ["Amérique centrale", "El Faro", "es", "https://elfaro.net/rss/"],
  ["Amérique centrale", "Confidencial", "es", "https://confidencial.digital/feed/"],
  ["Amérique centrale", "Plaza Pública", "es", "https://www.plazapublica.com.gt/rss.xml"],
  ["Amérique du Sud", "Agência Brasil", "pt", "https://agenciabrasil.ebc.com.br/rss/ultimasnoticias/feed.xml"],
  ["Amérique du Sud", "Folha de S.Paulo – Mundo", "pt", "https://feeds.folha.uol.com.br/mundo/rss091.xml"],
  ["Amérique du Sud", "La Nación (Argentine)", "es", "https://www.lanacion.com.ar/arc/outboundfeeds/rss/?outputType=xml"],
  ["Amérique du Sud", "El Tiempo – Mundo", "es", "https://www.eltiempo.com/rss/mundo.xml"],
  ["Amérique du Sud", "El País América", "es", "https://feeds.elpais.com/mrss-s/pages/ep/site/elpais.com/section/america/portada"],
  ["Amérique du Sud", "MercoPress", "en", "https://en.mercopress.com/rss"],
  ["Afrique du Nord", "Jeune Afrique", "fr", "https://www.jeuneafrique.com/feed/"],
  ["Afrique du Nord", "Le 360 (Maroc)", "fr", "https://fr.le360.ma/rss"],
  ["Afrique du Nord", "Ahram Online", "en", "https://english.ahram.org.eg/rss.aspx"],
  ["Afrique subsaharienne", "Africanews", "en", "https://www.africanews.com/feed/rss"],
  ["Afrique subsaharienne", "Africanews (français)", "fr", "https://fr.africanews.com/feed/rss"],
  ["Afrique subsaharienne", "Daily Maverick", "en", "https://www.dailymaverick.co.za/dmrss/"],
  ["Afrique subsaharienne", "The Africa Report", "en", "https://www.theafricareport.com/feed/"],
  ["Afrique subsaharienne", "Nation Africa", "en", "https://nation.africa/kenya/rss.xml"],
  ["Afrique subsaharienne", "Premium Times (Nigeria)", "en", "https://www.premiumtimesng.com/feed"],
  ["Afrique subsaharienne", "Mail & Guardian", "en", "https://mg.co.za/feed/"],
  ["Afrique subsaharienne", "BBC Afrique", "fr", "https://www.bbc.com/afrique/index.xml"],
  ["Moyen-Orient", "Al Jazeera", "en", "https://www.aljazeera.com/xml/rss/all.xml"],
  ["Moyen-Orient", "Middle East Eye", "en", "https://www.middleeasteye.net/rss"],
  ["Moyen-Orient", "Arab News", "en", "https://www.arabnews.com/rss.xml"],
  ["Moyen-Orient", "The National", "en", "https://www.thenationalnews.com/arc/outboundfeeds/rss/?outputType=xml"],
  ["Moyen-Orient", "Asharq Al-Awsat (anglais)", "en", "https://english.aawsat.com/feed"],
  ["Moyen-Orient", "L'Orient-Le Jour", "fr", "https://www.lorientlejour.com/rss"],
  ["Asie de l'Est", "Nikkei Asia", "en", "https://asia.nikkei.com/rss/feed/nar"],
  ["Asie de l'Est", "The Japan Times", "en", "https://www.japantimes.co.jp/feed/"],
  ["Asie de l'Est", "South China Morning Post – World", "en", "https://www.scmp.com/rss/91/feed"],
  ["Asie de l'Est", "Yonhap (anglais)", "en", "https://en.yna.co.kr/RSS/news.xml"],
  ["Asie du Sud", "The Hindu – International", "en", "https://www.thehindu.com/news/international/feeder/default.rss"],
  ["Asie du Sud", "Dawn (Pakistan)", "en", "https://www.dawn.com/feeds/home"],
  ["Asie du Sud", "The Daily Star (Bangladesh)", "en", "https://www.thedailystar.net/frontpage/rss.xml"],
  ["Asie du Sud-Est", "The Straits Times – World", "en", "https://www.straitstimes.com/news/world/rss.xml"],
  ["Asie du Sud-Est", "CNA (Channel News Asia)", "en", "https://www.channelnewsasia.com/rssfeeds/8395884"],
  ["Asie du Sud-Est", "Rappler", "en", "https://www.rappler.com/feed/"],
  ["Asie centrale", "Eurasianet", "en", "https://eurasianet.org/feed"],
  ["Asie centrale", "The Times of Central Asia", "en", "https://timesca.com/feed/"],
  ["Océanie", "ABC Australia – World", "en", "https://www.abc.net.au/news/feed/51120/rss.xml"],
  ["Océanie", "RNZ – World", "en", "https://www.rnz.co.nz/rss/world.xml"],
  ["Océanie", "RNZ – Pacific", "en", "https://www.rnz.co.nz/rss/pacific.xml"],
  ["Océanie", "Sydney Morning Herald – World", "en", "https://www.smh.com.au/rss/world.xml"],
  ["International", "ONU Info (UN News)", "fr", "https://news.un.org/feed/subscribe/fr/news/all/rss.xml"],
  ["International", "OMS – actualités", "en", "https://www.who.int/rss-feeds/news-english.xml"],
  ["International", "Global Voices", "en", "https://globalvoices.org/feed/"],
];

const UA = "worldly-dev/0.1 (educational app prototype; feed reader)";

async function probe([region, name, lang, url]) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml, text/xml, */*" }, signal: ctrl.signal, redirect: "follow" });
    const text = await res.text();
    const items = (text.match(/<item[\s>]/g) ?? []).length + (text.match(/<entry[\s>]/g) ?? []).length;
    const date = text.match(/<(?:pubDate|updated|dc:date)>([^<]+)</)?.[1]?.trim() ?? null;
    const isFeed = /<(rss|feed|rdf:RDF)[\s>]/.test(text.slice(0, 2000));
    return { region, name, lang, url, status: res.status, isFeed, items, latest: date };
  } catch (e) {
    return { region, name, lang, url, status: 0, isFeed: false, items: 0, latest: null, error: e.name === "AbortError" ? "timeout" : e.message };
  } finally {
    clearTimeout(t);
  }
}

const results = await Promise.all(FEEDS.map(probe));
console.log(JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 1));
