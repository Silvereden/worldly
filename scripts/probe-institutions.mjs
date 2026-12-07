// Phase 2 : vérifie que les API de données institutionnelles répondent sans clé.
// Usage : node scripts/probe-institutions.mjs > docs/sources-institutions-test.json
const APIS = [
  ["Banque mondiale", "PIB de la France (indicateur NY.GDP.MKTP.CD)", "https://api.worldbank.org/v2/country/FR/indicator/NY.GDP.MKTP.CD?format=json&per_page=2"],
  ["FMI", "DataMapper : croissance du PIB réel", "https://www.imf.org/external/datamapper/api/v1/NGDP_RPCH/FRA"],
  ["OMS", "Global Health Observatory : espérance de vie", "https://ghoapi.azureedge.net/api/WHOSIS_000001?$top=2"],
  ["OCDE", "Explorateur SDMX (liste des jeux de données)", "https://sdmx.oecd.org/public/rest/dataflow/all?detail=allstubs"],
  ["Eurostat", "Population (demo_pjan)", "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/demo_pjan?geo=FR&sex=T&age=TOTAL&time=2024"],
  ["ONU", "API des Objectifs de développement durable", "https://unstats.un.org/sdgs/UNSDGAPIV5/v1/sdg/Goal/List?includechildren=false"],
  ["NASA", "Image astronomique du jour (clé de démonstration)", "https://api.nasa.gov/planetary/apod?api_key=DEMO_KEY"],
  ["UNESCO (UIS)", "API de données de l'Institut de statistique", "https://api.uis.unesco.org/api/public/versions"],
  ["BCE", "Taux de change EUR/USD", "https://data-api.ecb.europa.eu/service/data/EXR/D.USD.EUR.SP00.A?lastNObservations=1&format=jsondata"],
  ["Wikidata", "Requête SPARQL (dirigeants de la France)", "https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent("SELECT ?p ?pLabel WHERE { wd:Q142 wdt:P35 ?p . SERVICE wikibase:label { bd:serviceParam wikibase:language \"fr\". } }")],
  ["Wikimedia", "Ce jour-là (français)", "https://api.wikimedia.org/feed/v1/wikipedia/fr/onthisday/selected/11/30"],
  ["GDELT", "DOC 2.0 : articles récents sur un sujet", "https://api.gdeltproject.org/api/v2/doc/doc?query=climate&mode=artlist&maxrecords=5&format=json"],
  ["REST Countries", "Fiche pays (langues, monnaies)", "https://restcountries.com/v3.1/alpha/fr?fields=name,languages,currencies"],
  ["Copernicus (UE)", "Service climat – catalogue", "https://cds.climate.copernicus.eu/api/catalogue/v1/collections?limit=1"],
];

const UA = "worldly-dev/0.1 (educational app prototype)";
const results = [];
for (const [org, what, url] of APIS) {
  const t0 = Date.now();
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json, */*" }, signal: AbortSignal.timeout(25000) });
    const body = await res.text();
    results.push({ org, what, url, status: res.status, ms: Date.now() - t0, bytes: body.length, sample: body.replace(/\s+/g, " ").slice(0, 160) });
  } catch (e) {
    results.push({ org, what, url, status: 0, ms: Date.now() - t0, error: e.name === "TimeoutError" ? "timeout" : e.message });
  }
  await new Promise((r) => setTimeout(r, 1000)); // une requête par seconde, par politesse
}
console.log(JSON.stringify({ testedAt: new Date().toISOString(), results }, null, 1));
