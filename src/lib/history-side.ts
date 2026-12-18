// زخرفة الجانبين لكل قسم من أقسام التاريخ (scripts/side-motifs.mjs)؛ قسم بلا زخرفة خاصة يأخذ زخرفة التاريخ العامة.
const OWN = new Set(["ages", "civilizations", "states", "cities"]);
export const historySide = (section?: string) => (section && OWN.has(section) ? `history-${section}` : section === "timeline" ? "history-timeline" : "history");
