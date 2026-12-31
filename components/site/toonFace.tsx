/**
 * The people in Feed's comic strip (tplFeed.tsx): a bust worked out from a name, so the same name always has the same face, and from what it says how it looks
 * saying it. Original drawings in the comic's thick ink. The names the owner is likeliest to write have a face of their own: a boss, someone older, a woman, a
 * kid, a chatbot, a cat.
 */
const INK = "#17110d", S = { stroke: INK, strokeWidth: 2.8, strokeLinejoin: "round", strokeLinecap: "round" } as const;
const SKIN = ["#e0a875", "#c68a56", "#a86c3f", "#efc297"], COAT = ["#2f6fd6", "#e2341f", "#1f9d6b", "#ff8f2e", "#7550d8", "#12879a"];
type Kind = "robot" | "cat" | "woman" | "old" | "boss" | "kid" | "";
const KINDS: [Kind, RegExp][] = [
  ["robot", /\b(ai|chatgpt|gpt|claude|robot|bot|computer|laptop|phone|google|siri|alexa|app|printer|wifi|the system|internet)\b/],
  ["cat", /\b(cat|kitty|billi|biral|meow)\b/],
  ["old", /\b(abbu|abba|baba|dad|daddy|father|nana|dada|uncle|chacha|mama|khalu|fupa|grandpa|old man|shopkeeper|guard)\b/],
  ["woman", /\b(ammu|amma|maa?|mom|mum|mummy|mother|nanu|nani|dadi|khala|phuphu|fupu|chachi|mami|apu|apa|bhabi|sister|aunty?|auntie|madam|miss|wife|girl|girlfriend|she|her|lady|grandma)\b/],
  ["boss", /\b(boss|manager|sir|teacher|hr|director|ceo|client|customer|interviewer|landlord|professor|lawyer|doctor|banker|officer)\b/],
  ["kid", /\b(kid|child|baby|cousin|nephew|little brother|junior)\b/],
];
const kindOf = (name: string): Kind => KINDS.find(([, re]) => re.test(name.toLowerCase()))?.[0] ?? "";
const seedOf = (name: string) => [...name.trim().toLowerCase()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
export type Feel = "flat" | "loud" | "ask" | "laugh" | "talk";
/** how someone looks saying it */
export const feelOf = (said: string): Feel => (/(ha){2,}|\blol\b|😂|🤣/i.test(said) ? "laugh" : /!/.test(said) ? "loud" : /[?？]\s*$/.test(said) ? "ask" : /^[\s.…-]*$|^(?:\.\.\.|…)|(?:\.\.\.|…)$/.test(said) ? "flat" : "talk");
/** is it the owner talking? Mini Shourobh is drawn then */
export const isMe = (name: string) => /^(me|myself|i|ami|আমি|mini shourobh)$/i.test(name.trim());

const Mouth = ({ feel }: { feel: Feel }) => (feel === "flat" ? <path d="M43 60h14" fill="none" {...S} />
  : feel === "ask" ? <ellipse cx="51" cy="61" rx="4.4" ry="5.2" fill="#7c1712" {...S} />
  : feel === "loud" ? <><path d="M38 54Q50 50 62 54Q63 69 50 70Q37 69 38 54Z" fill="#7c1712" {...S} /><path d="M41 55.6Q50 53 59 55.6V59H41Z" fill="#fff" /><path d="M43.5 66.4Q50 61 56.5 66.4Q50 69.6 43.5 66.4Z" fill="#ff7a6b" /></>
  : feel === "laugh" ? <><path d="M36.5 53H63.5Q63 69 50 69T36.5 53Z" fill="#7c1712" {...S} /><path d="M39 54.4H61L60 58.6H40Z" fill="#fff" /></>
  : <path d="M41 56.5Q50 60.5 59 56.5Q58 65 50 65T41 56.5Z" fill="#7c1712" {...S} />);
const Eyes = ({ feel, dir, lid }: { feel: Feel; dir: number; lid: string }) => (feel === "laugh"
  ? <path d="M35.5 46Q42 37.5 48 46M52 46Q58 37.5 64.5 46" fill="none" {...S} />
  : <>
    {[42, 58].map((x) => <g key={x}><ellipse cx={x} cy="44" rx="6" ry="7" fill="#fff" {...S} strokeWidth="2.2" /><circle cx={x + 1.9 * dir} cy="45" r="2.9" fill={INK} />{feel === "flat" && <path d={`M${x - 6.2} 44.6A6.2 7.4 0 0 1 ${x + 6.2} 44.6Z`} fill={lid} {...S} strokeWidth="2.2" />}</g>)}
    <path d={feel === "loud" ? "M34 32.5L47 36.5M66 32.5L53 36.5" : feel === "ask" ? "M35 35Q42 31.5 48 34.5M52 30Q59 25.5 66 30.5" : "M35 34.5Q42 30.5 48 33.5M52 33.5Q58 30.5 65 34.5"} fill="none" {...S} />
  </>);

export default function ToonFace({ name, said, dir }: { name: string; said: string; /** which way it looks: 1 right, -1 left */ dir: 1 | -1 }) {
  const kind = kindOf(name), n = seedOf(name), feel = feelOf(said), skin = SKIN[n % 4], coat = COAT[(n >> 2) % 6], hair = kind === "old" ? "#c3c8cc" : n % 5 === 0 ? "#5b3218" : "#21170f";
  const cut = kind === "boss" ? 3 : kind === "old" ? 0 : (n >> 3) % 4, beard = !kind && n % 3 === 0, glasses = kind === "boss" || kind === "old" || (!kind && n % 7 === 1);
  const box = { viewBox: "9 8 82 94", "aria-hidden": true, focusable: false } as const;
  if (kind === "robot") return (
    <svg {...box}>
      <path d="M17 103V86Q17 79 24 79H76Q83 79 83 86V103Z" fill="#8ea2b2" {...S} /><circle cx="50" cy="92" r="5.5" fill="var(--t)" {...S} /><path d="M43 66H57V80H43Z" fill="#5f7383" {...S} />
      <path d="M50 24V13" fill="none" {...S} /><circle cx="50" cy="12.5" r="3.4" fill="var(--t)" {...S} /><path d="M20 38H27V54H20ZM73 38H80V54H73Z" fill="#5f7383" {...S} />
      <rect x="26" y="23" width="48" height="46" rx="10" fill="#b8c8d4" {...S} /><rect x="31.5" y="33" width="37" height="16" rx="7" fill={INK} />
      {feel === "laugh" ? <path d="M38 43l4-5 4 5M54 43l4-5 4 5" fill="none" stroke="#4fe3ff" strokeWidth="2.8" strokeLinejoin="round" strokeLinecap="round" /> : <><circle cx={42 + dir * 2} cy="41" r={feel === "loud" ? 5 : 3.8} fill="#4fe3ff" /><circle cx={58 + dir * 2} cy="41" r={feel === "loud" ? 5 : 3.8} fill="#4fe3ff" /></>}
      {feel === "flat" ? <path d="M41 60h18" fill="none" {...S} /> : <><rect x="39" y="55" width="22" height={feel === "loud" || feel === "laugh" ? 10 : 7} rx="2.6" fill="#fff" {...S} strokeWidth="2.2" /><path d="M46 55v7M53 55v7" stroke={INK} strokeWidth="1.8" /></>}
    </svg>
  );
  if (kind === "cat") return (
    <svg {...box}>
      <path d="M22 103C20 86 30 76 50 76S80 86 78 103Z" fill="#ef8f35" {...S} /><path d="M40 103C39 92 43 86 50 86S61 92 60 103Z" fill="#fff3e0" />
      <path d="M31 38L27 14L45 28ZM69 38L73 14L55 28Z" fill="#ef8f35" {...S} /><path d="M33.5 30L31.5 21L39 27ZM66.5 30L68.5 21L61 27Z" fill="#ffc2a8" />
      <path d="M50 26C68 26 75 37 74 50C73 66 63 73 50 73S27 66 26 50C25 37 32 26 50 26Z" fill="#ef8f35" {...S} /><path d="M46 28v8M54 28v8M50 27v10" fill="none" stroke="#b45f14" strokeWidth="3" strokeLinecap="round" />
      <Eyes feel={feel === "loud" ? "talk" : feel} dir={dir} lid="#ef8f35" /><path d="M46.4 53.5h7.2L50 57.4Z" fill={INK} /><path d={feel === "loud" || feel === "laugh" ? "M44 60Q50 57 56 60Q55 68 50 68T44 60Z" : "M50 57.5V60Q46 64.5 42.5 61.5M50 60Q54 64.5 57.5 61.5"} fill={feel === "loud" || feel === "laugh" ? "#7c1712" : "none"} {...S} strokeWidth="2.2" />
      <path d="M32 55L17 52M32 60L18 62M68 55L83 52M68 60L82 62" fill="none" {...S} strokeWidth="1.8" />
    </svg>
  );
  if (kind === "woman") {
    const scarf = n % 2 === 0, cloth = COAT[(n >> 4) % 6];
    return (
      <svg {...box}>
        <path d={scarf ? "M50 10C76 10 81 32 79 56C78 72 80 80 88 103H12C20 80 22 72 21 56C19 32 24 10 50 10Z" : "M50 12C78 12 82 38 79 60C78 72 79 78 82 86H18C21 78 22 72 21 60C18 38 22 12 50 12Z"} fill={scarf ? cloth : hair} {...S} />
        <path d="M12 103C13 87 25 80 41 77Q50 85 59 77C75 80 87 87 88 103Z" fill={scarf ? cloth : coat} {...S} />{!scarf && <path d="M42 66V79Q50 86 58 79V66Z" fill={skin} {...S} />}
        <path d="M50 20C65 20 69 31 68 45C67 61 59 71 50 71S33 61 32 45C31 31 35 20 50 20Z" fill={skin} {...S} />
        {scarf ? <path d="M32 82Q50 92 68 82" fill="none" {...S} strokeWidth="2" /> : <path d="M31 46C31 34 38 30 50 24C60 31 69 33 69 46C74 26 64 15 50 15S26 26 31 46Z" fill={hair} {...S} />}
        <Eyes feel={feel} dir={dir} lid={skin} /><path d={dir > 0 ? "M51 49Q54 52.5 50.5 53.5" : "M49 49Q46 52.5 49.5 53.5"} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" /><Mouth feel={feel} />
      </svg>
    );
  }
  return (
    <svg {...box}>
      <path d="M12 103C12 86 24 80 40 77Q50 88 60 77C76 80 88 86 88 103Z" fill={kind === "boss" ? "#2b3646" : coat} {...S} />
      {kind === "boss" && <><path d="M39 78L50 98L61 78L50 84Z" fill="#fff" {...S} /><path d="M46.5 86H53.5L56 103H44Z" fill="#e2341f" {...S} /></>}
      <path d="M42 64V79Q50 87 58 79V64Z" fill={skin} {...S} /><circle cx="28.5" cy="47" r="5" fill={skin} {...S} /><circle cx="71.5" cy="47" r="5" fill={skin} {...S} />
      <path d="M50 17C66 17 72 29 71 45C70 63 61 73 50 73S30 63 29 45C28 29 34 17 50 17Z" fill={skin} {...S} />
      {beard && <path d="M29.6 50C31 67 40 74 50 74S69 67 70.4 50C68 57 63 58.5 58 58C53 56 47 56 42 58C37 58.5 32 57 29.6 50Z" fill={hair} {...S} />}
      <Mouth feel={feel} />{kind === "old" && <path d="M38 56.5Q44 49.5 50 53Q56 49.5 62 56.5Q56 58.5 50 56.5Q44 58.5 38 56.5Z" fill={hair} {...S} strokeWidth="2.2" />}
      <Eyes feel={feel} dir={dir} lid={skin} /><path d={dir > 0 ? "M51 48Q55 52 50.5 53" : "M49 48Q45 52 49.5 53"} fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {kind === "kid" ? <><path d="M28.5 36C28 20 38 12 50 12S72 20 71.5 36Q50 29 28.5 36Z" fill={coat} {...S} /><path d={dir > 0 ? "M46 32Q66 27 83 35Q66 38 48 35Z" : "M54 32Q34 27 17 35Q34 38 52 35Z"} fill={COAT[(n >> 5) % 6]} {...S} /></>
        : cut === 0 ? <path d="M28 43C24 22 38 13 51 14C66 14 76 24 72 43C69 34 63 30 57 29C48 33 36 31 32 34Q29 38 28 43Z" fill={hair} {...S} />
        : cut === 1 ? <g fill={hair} {...S}>{[[31, 33, 7], [37, 22, 8], [50, 17, 9], [63, 22, 8], [69, 33, 7], [43, 27, 7], [57, 27, 7]].map(([x, y, r]) => <circle key={`${x}`} cx={x} cy={y} r={r} />)}</g>
        : cut === 2 ? <path d="M28 42L27 26L34 29L35 15L44 23L51 10L57 22L67 14L66 27L74 25L72 42Q66 31 50 31T28 42Z" fill={hair} {...S} />
        : <path d="M28 42C25 23 37 14 53 14C68 15 76 25 72 42C70 35 67 31 62 28C52 34 42 34 35 30Q29 34 28 42Z" fill={hair} {...S} />}
      {glasses && <path d="M33 44a9 9 0 1 0 18 0a9 9 0 1 0-18 0M49 44a9 9 0 1 0 18 0a9 9 0 1 0-18 0M33 42l-5-2M67 42l5-2" fill="none" {...S} strokeWidth="2.4" />}
    </svg>
  );
}
