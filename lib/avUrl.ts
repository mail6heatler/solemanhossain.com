// A visitor's avatar as a picture's address (app/av/[name]/route.ts draws it once and every browser keeps it), so the places that show one,
// cards, comments, the chat, pointers and the dashboard, don't each carry the drawings (lib/avatars.ts).
const AV = /^[A-Z][a-z]+:\d$/;
export const isAv = (av: unknown): av is string => typeof av === "string" && AV.test(av);
export const avUrl = (av: string) => `/av/${av.replace(":", "-")}.svg`;
/** for the few places written as HTML by hand */
export const avTag = (av: unknown) => (isAv(av) ? `<img class="pas-av" src="${avUrl(av)}" alt="" />` : "");
