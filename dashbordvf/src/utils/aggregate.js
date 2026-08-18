import dayjs from "dayjs";

const MONTH_LABELS = [
  "Jan", "Fev", "Mar", "Avr", "Mai", "Juin",
  "Juil", "Aout", "Sep", "Oct", "Nov", "Dec",
];

const DAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

// Construit les N derniers mois (incluant le mois courant) sous forme de
// buckets vides {key, label} prets a etre remplis, pour ne jamais laisser
// un trou dans l'axe temporel quand un mois n'a aucune donnee.
export function lastNMonthBuckets(n = 12, ref = dayjs()) {
  const buckets = [];
  for (let i = n - 1; i >= 0; i -= 1) {
    const d = ref.subtract(i, "month");
    buckets.push({ key: d.format("YYYY-MM"), label: `${MONTH_LABELS[d.month()]} ${d.format("YY")}` });
  }
  return buckets;
}

// Agrege une liste d'objets par mois (cle YYYY-MM) a partir d'un champ date,
// en sommant un champ numerique (ou en comptant les occurrences si null).
export function groupByMonth(items, dateField, valueField, { months = 12, ref = dayjs() } = {}) {
  const buckets = lastNMonthBuckets(months, ref);
  const index = new Map(buckets.map((b) => [b.key, { ...b, total: 0, count: 0 }]));

  for (const item of items) {
    const raw = item[dateField];
    if (!raw) continue;
    const key = dayjs(raw).format("YYYY-MM");
    const bucket = index.get(key);
    if (!bucket) continue; // hors fenetre
    bucket.count += 1;
    bucket.total += valueField ? Number(item[valueField] || 0) : 1;
  }

  return Array.from(index.values());
}

// Agrege par jour de semaine (Lun -> Dim) : utile pour reperer les periodes
// de forte affluence (ex: reservations RBNB).
export function groupByWeekday(items, dateField) {
  const counts = DAY_LABELS.map((label) => ({ label, count: 0 }));
  for (const item of items) {
    const raw = item[dateField];
    if (!raw) continue;
    const iso = dayjs(raw).day(); // 0 = dimanche ... 6 = samedi
    const idx = iso === 0 ? 6 : iso - 1; // reindexe sur Lun..Dim
    counts[idx].count += 1;
  }
  return counts;
}

// Renvoie, pour chaque entite groupee par `keyFn`, la date la plus recente
// trouvee parmi plusieurs listes d'evenements dates (ex: recharges, controles,
// ordres de travail rattaches a un vehicule) -> sert a detecter l'inactivite.
export function latestActivityByKey(sources, keyFn, dateField) {
  const map = new Map();
  for (const list of sources) {
    for (const item of list) {
      const key = keyFn(item);
      if (key === null || key === undefined) continue;
      const raw = item[dateField];
      if (!raw) continue;
      const d = dayjs(raw);
      if (!d.isValid()) continue;
      const prev = map.get(key);
      if (!prev || d.isAfter(prev)) map.set(key, d);
    }
  }
  return map;
}

export function daysSince(date, ref = dayjs()) {
  if (!date) return null;
  const d = dayjs(date);
  if (!d.isValid()) return null;
  return ref.diff(d, "day");
}
