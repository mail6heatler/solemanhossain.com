/**
 * What a card of Adventures is about, which decides the small drawing on its template (lib/cardTemplates.ts) and which designs the shelf offers first: picked
 * from its tags, then its other words, or chosen in Colours & style (`m:<key>`). Adventures' own list, as Growth's is lib/growthMotif.ts. The third is the
 * icon it's drawn with.
 */
export const TRIP_MOTIFS = [
  ["sea", "Sea and beaches", "beach"],
  ["hill", "Hills and mountains", "mountain"],
  ["river", "Rivers, lakes and boats", "ship"],
  ["forest", "Forests and gardens", "trees"],
  ["camp", "Camping", "tent"],
  ["road", "Road trips", "road"],
  ["ride", "Bikes", "motorbike"],
  ["bus", "Buses", "bus"],
  ["train", "Trains and metro", "train"],
  ["fly", "Flights", "plane"],
  ["city", "Cities", "building-skyscraper"],
  ["stay", "Hotels and rooms", "key"],
  ["bag", "Packing and going home", "luggage"],
  ["food", "Food on the way", "coffee"],
  ["walk", "Walking around", "walk"],
  ["crew", "With friends", "users"],
  ["dream", "Places on the list", "star"],
  ["any", "Anything", "compass"],
] as const;
export type TripMotif = (typeof TRIP_MOTIFS)[number][0];
export const tripIcon = (motif: TripMotif) => TRIP_MOTIFS.find(([k]) => k === motif)?.[2] ?? "compass";

const WORDS: [TripMotif, RegExp][] = [
  ["dream", /\b(buckets?|dreams?|wish(es)?|someday|next on the list|one day)\b/],
  ["camp", /\b(camp\w*|tents?|bonfires?|campfires?)\b/],
  ["fly", /\b(flights?|fly(ing)?|planes?|airports?|airlines?|skydiving|sky diving)\b/],
  ["train", /\b(trains?|metro|railways?|stations?|rail)\b/],
  ["river", /\b(rivers?|lakes?|boats?|launch(es)?|ferry|ferries|ghats?|rafts?|rafting|kaptai|padma|meghna|jamuna|buriganga|barisal|haor|canyon|waterfalls?)\b/],
  ["sea", /\b(seas?|beach(es)?|oceans?|islands?|waves?|cox['’]?s bazar|saint martin|st\.? martin|kuakata|scuba|snorkel\w*)\b/],
  ["forest", /\b(forests?|jungles?|sundarbans?|tea gardens?|sreemangal|lawachara|parks?|safari)\b/],
  ["hill", /\b(hills?|mountains?|valleys?|peaks?|trek\w*|hik(e|es|ing)|sajek|bandarban|rangamati|khagrachari|himalayas?|summit)\b/],
  ["stay", /\b(hotels?|hostels?|resorts?|rooms?|check[- ]?in|airbnb|cottages?|stays?|stayed)\b/],
  ["bag", /\b(bags?|luggage|suitcases?|pack(ing|ed)?|travelling back|traveling back|going home|back home)\b/],
  ["ride", /\b(bikes?|motorbikes?|motorcycles?|cycl\w*|scooters?)\b/],
  ["bus", /\b(bus(es)?|counters?|rickshaws?|cng)\b/],
  ["road", /\b(roads?|road ?trips?|drives?|driving|highways?|km|cars?|jeeps?|long drive)\b/],
  ["food", /\b(foods?|eat\w*|breakfasts?|lunch|dinners?|cha|tea|coffee|biriyani|kacchi|street food)\b/],
  ["crew", /\b(friends?|brothers?|bhai|team|squad|gang|cousins?|family)\b/],
  ["walk", /\b(walk\w*|wander\w*|stroll\w*|explor\w*|quests?)\b/],
  ["city", /\b(cit(y|ies)|dhaka|chattogram|chittagong|sylhet|khulna|rajshahi|kolkata|delhi|dubai|london|new york|tokyo|istanbul|bangkok|towns?|downtown)\b/],
];
export function tripMotifOf(it: { category: string; title?: string; subtitle?: string; location?: string; tags?: string[] }): TripMotif {
  for (const text of [(it.tags ?? []).join(" "), `${it.title ?? ""} ${it.subtitle ?? ""}`, it.location ?? "", it.category]) {
    const t = text.toLowerCase();
    for (const [m, words] of WORDS) if (words.test(t)) return m;
  }
  return "any";
}
