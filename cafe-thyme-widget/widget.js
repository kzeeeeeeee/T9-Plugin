// Cafe Thyme weekly coffee order: when it is due (Sunday 2:30pm), whether this week's is sent, and a link to the order page.
const URL = "https://claude.ai/artifact/RGasdgAAUFTJoFFha9VUjH";
const ORDER_MIN = 14 * 60 + 30;   // Sunday 2:30pm
const ITEMS = [["Coffee beans", "kg"], ["Decaf", "bags"], ["8oz cups and lids", "qty"], ["12oz cups and lids", "qty"], ["Chocolate powder", "boxes"], ["Machine cleaner", "bottles"], ["Sugar sticks", "boxes"]];

const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  if (typeof when === "string" && /^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?$/.test(when)) return dayAt(+when.slice(0, 4), +when.slice(5, 7), +when.slice(8, 10));
  if (typeof when === "number" && Math.abs(when) < 1e7) return when;
  const date = new Date(typeof when === "number" && when >= 1e9 && when < 4e9 ? when * 1000 : when ?? NaN), p = {};
  if (isNaN(date)) return NaN;
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const count = (n, one, many = one + "s") => n + " " + (+n === 1 ? one : many);
const nextWeekday = (weekday, now, zone) => { const today = dayOf(now, zone); return today + (weekday - partsOf(today).weekday + 7) % 7; };
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });

const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const system = ({ ground = { light: "#FFFFFF", dark: "#1F1F1F" }, well = { light: "#F4F4F4", dark: "#2C2C2C" }, ink = { light: "#1A1A1A", dark: "#EFEFEF" }, gray = { light: "#1A1A1AB3", dark: "#EFEFEFB3" }, accent = ink, muted = { light: "#1A1A1A9E", dark: "#EFEFEF8C" } } = {}) => {
  const t = (s, font, weight, o = {}) => Text(String(s), { font, weight, color: ink, lineLimit: 1, ...o });
  return { ground, well, ink, gray, accent, muted, t, second: (s, font = 15, o = {}) => t(s, font, "regular", { color: gray, ...o }),
    hero: (label, value, font = 34, o = {}) => VStack({ align: "leading", spacing: 2 }, t(label, 15, "regular", { color: gray }), t(value, font, "bold", { contentTransition: "numericText", accentable: true, ...o })),
    root: { containerBackground: { linear: [ground, ground] }, tint: accent, color: ink, lineGap: 3, padding: 4, ...FULL } }; };

const P = (light, dark) => ({ light, dark }), INK = "#FFFFFF", GROUND = P("#666257", "#4E4B42"), LEFT = { maxWidth: "infinity", frameAlign: "leading" };
const { t, second, hero, root: base } = system({ ground: GROUND, well: P("#5A564C", "#43403A"), ink: INK, gray: "#FFFFFFC2", accent: INK, muted: "#FFFFFF99" });
const root = { ...base, design: "serif" };

const minutesOf = (now, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(new Date(now))) p[type] = +value; return (p.hour % 24) * 60 + p.minute; };
const clock = ctx => ctx.units?.hours === 24 ? "14:30" : "2:30pm";

// Which Sunday's order counts now: on Monday it is still yesterday's, from Tuesday the coming Sunday.
const target = (now, zone) => { const today = dayOf(now, zone); return partsOf(today).weekday === 1 ? today - 1 : nextWeekday(0, now, zone); };
const status = ctx => {
  const now = ctx.now, zone = ctx.timeZone, today = dayOf(now, zone), sun = target(now, zone), sent = !!ctx.state.sent?.[sun], mins = minutesOf(now, zone), days = sun - today;
  const kind = sent ? "sent" : days < 0 ? "late" : days === 0 ? (mins >= ORDER_MIN ? "due" : "today") : "soon";
  const value = { sent: "Sent", late: "Late", due: "Now", today: "Today", soon: count(days, "day") }[kind];
  const line = { sent: "Next " + sayDay(sun + 7, ctx.locale, { day: "numeric", month: "short" }), late: "Was due Sunday", due: "Was due " + clock(ctx), today: "At " + clock(ctx), soon: "Sun " + clock(ctx) }[kind];
  return { kind, sun, sent, value, line, days, mins, today };
};

const orderLink = (s, o = {}) => Link(URL, HStack({ spacing: 6, height: 40, padding: { horizontal: 12 }, background: INK, clip: "capsule", ...o },
  Icon("coffee", { font: 17, weight: "semibold", color: GROUND }), t("Enter order", 15, "semibold", { color: GROUND, fixedSize: true })));
const sentButton = (s, o = {}) => Button({ action: "markSent" }, HStack({ spacing: 6, height: 32, padding: { horizontal: 12 }, border: { color: { color: INK, opacity: 0.35 }, width: 1 }, clip: "capsule", ...o },
  Icon(s.sent ? "check-circle" : "circle", { font: 17, color: INK, style: s.sent ? "fill" : undefined, effect: { value: s.sent } }), t(s.sent ? "Sent" : "Mark sent", 15, "semibold", { padding: { trailing: 4 } })));
const lead = s => VStack({ align: "leading", spacing: 6, ...LEFT }, hero("Coffee order", s.value, 34, { minScale: 0.8 }), second(s.line, 15, { minScale: 0.8 }));
const controls = (s, w) => VStack({ align: "trailing", spacing: 8, width: w, margin: { trailing: -4 } }, orderLink(s, { width: w }), sentButton(s, { width: w }));
const top = s => HStack({ spacing: 12, align: "bottom", height: 86 }, lead(s), controls(s, 156));
const counts = (gap = 7) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t("To count", 17, "semibold", LEFT),
  Grid({ hSpacing: 12, vSpacing: gap }, ITEMS.map(([name, unit]) => GridRow(t(name, 15, "regular", LEFT), second(unit, 15, { frameAlign: "trailing" })))));
const upcoming = (ctx, s, n) => VStack({ align: "leading", spacing: 8, maxWidth: "infinity" }, t("Next orders", 17, "semibold", LEFT),
  VStack({ align: "leading", spacing: 8 }, Array.from({ length: n }, (_, i) => s.sun + 7 * (i + (s.sent ? 1 : 0))).map(day =>
    HStack({ spacing: 8 }, t(sayDay(day, ctx.locale) + ", " + clock(ctx), 15, "regular", LEFT), second("Tue " + sayDay(day + 2, ctx.locale, { day: "numeric", month: "short" }), 15, { fixedSize: true })))));

widget = {
  layout: 2,
  initialState: { sent: {} },
  refreshMinutes: 720,
  timeline(ctx) {
    const s = status(ctx), until = ((s.sun - s.today) * 1440 + ORDER_MIN - s.mins) * 60000;
    const at = [until - 30 * 60000, until].filter(ms => ms > 0 && ms < 3 * DAY).map(ms => ({ at: ctx.now + ms, state: {} }));
    return [...midnights(ctx.now), ...at].sort((a, b) => a.at - b.at);
  },
  relevantNow(ctx) { const s = status(ctx); return s.kind === "due" || s.kind === "late" || (s.kind === "today" && s.mins >= ORDER_MIN - 30); },
  actions: {
    async markSent(ctx) {
      const sun = target(ctx.now, ctx.timeZone), sent = { ...(ctx.state.sent || {}) };
      if (sent[sun]) delete sent[sun]; else sent[sun] = true;
      for (const k of Object.keys(sent)) if (+k < sun - 70) delete sent[k];
      ctx.state.sent = sent;
    },
  },
  leftOut: { small: ["markSent"] },
  render(ctx) {
    const s = status(ctx), f = ctx.family;
    if (f === "small") return VStack({ ...root, align: "leading", spacing: 0 },
      hero("Coffee order", s.value, 34, { minScale: 0.8 }), second(s.line, 13, { padding: { top: 4 }, minScale: 0.9 }), Spacer({ minLength: 8 }),
      Link(URL, HStack({ spacing: 6, height: 36, maxWidth: "infinity", background: INK, clip: "capsule", margin: { horizontal: -4 } },
        Icon("coffee", { font: 17, weight: "semibold", color: GROUND }), t("Order", 15, "semibold", { color: GROUND }))));
    if (f === "medium") return VStack({ ...root, align: "leading" }, Spacer({ minLength: 0 }), top(s));
    if (f === "extraWide") return HStack({ ...root, align: "top", spacing: 32 },
      VStack({ align: "leading", spacing: 16, ...FULL, frameAlign: "top" }, top(s), upcoming(ctx, s, 6)), VStack({ ...FULL, align: "leading", frameAlign: "top" }, counts(20)));
    return VStack({ ...root, align: "leading", spacing: 16 }, top(s), counts(), f === "extraLarge" ? upcoming(ctx, s, 5) : null, Spacer({ minLength: 0 }));
  },
  extraWide: ctx => widget.render(ctx),
  lockScreen: {
    circular: ctx => { const s = status(ctx); return VStack({ spacing: 0 }, Icon("coffee", { font: 17, label: "Coffee order" }), Text(s.kind === "soon" ? s.days + "d" : s.value, { font: 15, weight: "semibold", lineLimit: 1, minScale: 0.6 })); },
    rectangular: ctx => { const s = status(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      HStack({ spacing: 4 }, Icon("coffee", { font: 14, style: "fill" }), Text("Coffee order", { font: 15, weight: "semibold" })),
      Text(s.value, { font: 15, lineLimit: 1, minScale: 0.6 }), Text(s.line, { font: 15, color: "secondary", lineLimit: 1, minScale: 0.6 })); },
    inline: ctx => { const s = status(ctx); return Text(s.kind === "sent" ? "Coffee order sent" : s.kind === "soon" ? "Order Sun " + clock(ctx) : "Coffee order: " + s.value, { lineLimit: 1 }); },
  },
};
