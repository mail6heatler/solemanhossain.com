/**
 * What the drawn cards of Me (lib/meCard.ts), Made (lib/projectCard.ts), Adventures (lib/travelCard.ts), Influences (lib/ideaCard.ts), Growth (lib/growthCard.ts), Feed (lib/feedCard.ts) and Life (lib/lifeCard.ts) have in common, for the dashboard and an entry's own
 * page: does this look have Card details, which boxes, which hint, and which older look its page keeps. A new family of drawn cards is added here once.
 */
import { FEED_FIELDS, FEED_HINTS, FEED_PAGE, feedFacts, isFeedLook, type FeedLook } from "./feedCard";
import { GROWTH_FIELDS, GROWTH_HINTS, GROWTH_PAGE, growthFacts, isGrowthLook, type GrowthLook } from "./growthCard";
import { IDEA_FIELDS, IDEA_HINTS, IDEA_PAGE, ideaFacts, isIdeaLook, type IdeaLook } from "./ideaCard";
import { LIFE_FIELDS, LIFE_HINTS, LIFE_PAGE, isLifeLook, type LifeLook } from "./lifeCard";
import { TRAVEL_FIELDS, TRAVEL_HINTS, TRAVEL_PAGE, isTravelLook, type TravelLook } from "./travelCard";
import { ME_FIELDS, ME_HINTS, ME_PAGE, isMeLook, meFacts, type MeLook } from "./meCard";
import { TEMPLATES, TEMPLATE_HINTS, isTemplate, templateFacts, templateFields, type Row, type TemplateLook } from "./cardTemplates";
import { PROJECT_FIELDS, PROJECT_HINTS, isProjectLook, type ProjectField, type ProjectLook, type ProjectMore } from "./projectCard";

export type DrawnLook = ProjectLook | MeLook | IdeaLook | GrowthLook | FeedLook | LifeLook | TravelLook | TemplateLook;
export const isDrawnLook = (look: string): look is DrawnLook => isProjectLook(look) || isMeLook(look) || isIdeaLook(look) || isGrowthLook(look) || isFeedLook(look) || isLifeLook(look) || isTravelLook(look) || isTemplate(look);
export const drawnFields = (look: DrawnLook): ProjectField[] => (isMeLook(look) ? ME_FIELDS[look] : isIdeaLook(look) ? IDEA_FIELDS[look] : isGrowthLook(look) ? GROWTH_FIELDS[look] : isFeedLook(look) ? FEED_FIELDS[look] : isLifeLook(look) ? LIFE_FIELDS[look] : isTravelLook(look) ? TRAVEL_FIELDS[look] : isTemplate(look) ? templateFields(look) : PROJECT_FIELDS[look]);
export const DRAWN_HINTS: Record<string, string> = { ...PROJECT_HINTS, ...ME_HINTS, ...IDEA_HINTS, ...GROWTH_HINTS, ...FEED_HINTS, ...LIFE_HINTS, ...TRAVEL_HINTS, ...TEMPLATE_HINTS };
/** The older card an entry's own page is drawn as. A project's page has its own rule (EntryFull). */
export const pageLookOf = <T extends string>(look: T) => (isMeLook(look) ? ME_PAGE[look] : isIdeaLook(look) ? IDEA_PAGE[look] : isGrowthLook(look) ? GROWTH_PAGE[look] : isFeedLook(look) ? FEED_PAGE[look] : isLifeLook(look) ? LIFE_PAGE[look] : isTravelLook(look) ? TRAVEL_PAGE[look] : isTemplate(look) ? TEMPLATES[look].page : look);
/** The drawn cards with a back, which the live editor can turn over. */
export const hasBack = (look: string) => isLifeLook(look) || isGrowthLook(look) || isTravelLook(look) || isTemplate(look);
/** What the entry's own page says of its Card details. */
export const drawnFacts = (look: string, more: ProjectMore | undefined, rows?: Row[]): [string, string][] => [...meFacts(look, more), ...ideaFacts(look, more), ...growthFacts(look, more), ...feedFacts(look, more), ...templateFacts(look, rows)];
