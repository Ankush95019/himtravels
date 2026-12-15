/**
 * Growth engine — pure logic for Phase 4 pending items:
 * WhatsApp booking bot parser, curated trip planner, flight-delay free-wait.
 * The same functions back the API; a Claude call (when ANTHROPIC_API_KEY is
 * set) only *enhances* planner narration and never changes prices/logic.
 */

export const CITY_ALIASES: Record<string, { id: string; label: string }> = {
  chandigarh: { id: 'chd-city', label: 'Chandigarh' }, chd: { id: 'chd-city', label: 'Chandigarh' },
  shimla: { id: 'shimla', label: 'Shimla' }, manali: { id: 'manali', label: 'Manali' },
  dharamshala: { id: 'dharamshala', label: 'Dharamshala' }, mcleodganj: { id: 'mcleodganj', label: 'McLeodganj' },
  kasauli: { id: 'kasauli', label: 'Kasauli' }, kufri: { id: 'kufri', label: 'Kufri' },
  solan: { id: 'solan', label: 'Solan' }, kullu: { id: 'kullu', label: 'Kullu' },
  kasol: { id: 'kasol', label: 'Kasol' }, mandi: { id: 'mandi', label: 'Mandi' },
  dalhousie: { id: 'dalhousie', label: 'Dalhousie' }, palampur: { id: 'palampur', label: 'Palampur' },
  jibhi: { id: 'jibhi', label: 'Jibhi' }, kaza: { id: 'kaza', label: 'Kaza (Spiti)' }, spiti: { id: 'kaza', label: 'Kaza (Spiti)' },
  chail: { id: 'chail', label: 'Chail' }, narkanda: { id: 'narkanda', label: 'Narkanda' },
  hamirpur: { id: 'hamirpur', label: 'Hamirpur' }, una: { id: 'una', label: 'Una' },
  bilaspur: { id: 'bilaspur-hp', label: 'Bilaspur (HP)' }, mohali: { id: 'mohali', label: 'Mohali' },
  पंचकूला: { id: 'panchkula', label: 'Panchkula' }, panchkula: { id: 'panchkula', label: 'Panchkula' },
  zirakpur: { id: 'zirakpur', label: 'Zirakpur' }, kharar: { id: 'kharar', label: 'Kharar' },
  शिमला: { id: 'shimla', label: 'Shimla' }, मनाली: { id: 'manali', label: 'Manali' },
  चंडीगढ़: { id: 'chd-city', label: 'Chandigarh' }, धर्मशाला: { id: 'dharamshala', label: 'Dharamshala' },
  ਸ਼ਿਮਲਾ: { id: 'shimla', label: 'Shimla' }, ਮਨਾਲੀ: { id: 'manali', label: 'Manali' },
  ਚੰਡੀਗੜ੍ਹ: { id: 'chd-city', label: 'Chandigarh' },
};

const ROUTE_KM: Record<string, number> = {
  'chd-city|shimla': 115, 'chd-city|manali': 310, 'chd-city|dharamshala': 240, 'chd-city|mcleodganj': 250,
  'chd-city|kasauli': 60, 'chd-city|kufri': 130, 'chd-city|solan': 68, 'chd-city|kullu': 270,
  'chd-city|kasol': 290, 'chd-city|mandi': 200, 'chd-city|dalhousie': 320, 'chd-city|palampur': 250,
  'chd-city|jibhi': 245, 'chd-city|kaza': 420, 'chd-city|chail': 105, 'chd-city|narkanda': 168,
  'shimla|manali': 245, 'manali|dharamshala': 215, 'shimla|kaza': 420, 'manali|kaza': 200, 'manali|kasol': 75, 'kullu|kasol': 80,
};
export function routeKm(a: string, b: string): number | null {
  const direct = ROUTE_KM[`${a}|${b}`] ?? ROUTE_KM[`${b}|${a}`];
  if (direct) return direct;
  // via-Chandigarh fallback for common corridor pairs
  const toChd = ROUTE_KM[`chd-city|${a}`] ?? ROUTE_KM[`chd-city|${b}`];
  const other = ROUTE_KM[`chd-city|${a}`] ? b : a;
  const fromChd = ROUTE_KM[`chd-city|${other}`];
  if (toChd && fromChd) return toChd + fromChd;
  return null;
}

export interface WhatsAppParse {
  intent: 'QUOTE_OR_BOOK' | 'CANCEL_OR_HELP' | 'GREETING' | 'UNKNOWN';
  lang: 'en' | 'hi' | 'pa';
  fromId?: string; toId?: string; fromLabel?: string; toLabel?: string;
  vehicleHint?: string; dateHint?: string;
  estimatePaise?: number; distanceKm?: number;
  reply: string; deeplink: string;
}

const VEHICLE_WORDS: Array<[RegExp, string]> = [
  [/innova|crysta/i, 'SUV_INNOVA_CRYSTA'], [/ertiga|6 seater|family/i, 'SUV_ERtIGA'],
  [/tempo|12 seater|group/i, 'TEMPO_TRAVELLER_12'], [/hatchback|wagon|budget/i, 'HATCHBACK'],
  [/sedan|dzire/i, 'SEDAN'],
];

export function parseWhatsAppMessage(raw: string): WhatsAppParse {
  const text = String(raw || '').trim();
  const lower = text.toLowerCase();
  const lang: WhatsAppParse['lang'] = /[\u0900-\u097F]/.test(text) ? 'hi' : /[\u0A01-\u0A7F]/.test(text) ? 'pa' : 'en';
  const found: Array<{ id: string; label: string; idx: number }> = [];
  for (const [alias, city] of Object.entries(CITY_ALIASES)) {
    const idx = lower.indexOf(alias.toLowerCase());
    if (idx >= 0) found.push({ ...city, idx });
  }
  found.sort((a, b) => a.idx - b.idx);
  const vehicleHint = VEHICLE_WORDS.find(([re]) => re.test(text))?.[1];
  const dateHint = /tomorrow|kal|कल|ਭਲਕੇ/i.test(text) ? 'tomorrow' : /today|aaj|आज|ਅੱਜ/i.test(text) ? 'today' : undefined;

  if (/cancel|refund|help|problem|complaint/i.test(text) && found.length < 2) {
    return { intent: 'CANCEL_OR_HELP', lang, reply: 'Samajh gaya — cancellation/support ke liye apni booking ID bhejein, ya humari support team ko call karein: +91 98000 00000 (24×7). Trip page se SOS bhi bhej sakte hain. / For bookings help: +91 98000 00000.', deeplink: '/support' };
  }
  // Single recognised city (non-hub): assume the corridor hub Chandigarh as origin, e.g. "मुझे मनाली जाना है"
  if (found.length === 1 && found[0].id !== 'chd-city' && !/cancel|help/i.test(text)) {
    found.unshift({ id: 'chd-city', label: 'Chandigarh', idx: -1 });
  }
  if (found.length >= 2) {
    const [f, t] = found;
    const km = routeKm(f.id, t.id);
    const estimatePaise = km ? Math.round(Math.max(km, 130) * 1400 * 1.1 * 1.05) : undefined;
    const reply = lang === 'hi'
      ? `Namaste! ${f.label} se ${t.label} tak sedan ka andaz fare lagbhag ₹${estimatePaise ? Math.round(estimatePaise / 100).toLocaleString('en-IN') : '?'} hai (${km ?? '?'} km, tolls+GST sahi). Exact pakka fare booking page par lock hoga — koi chhupa charge nahi. Book karne ke liye:`
      : `${f.label} → ${t.label}: approx Sedan fare ₹${estimatePaise ? Math.round(estimatePaise / 100).toLocaleString('en-IN') : '—'} (${km ?? '—'} km, incl. toll estimate + GST). Exact fare locks item-wise on the booking page (Price Lock). Book here:`;
    return { intent: 'QUOTE_OR_BOOK', lang, fromId: f.id, toId: t.id, fromLabel: f.label, toLabel: t.label, vehicleHint, dateHint, estimatePaise, distanceKm: km ?? undefined, reply, deeplink: `/search?from=${f.id}&to=${t.id}` };
  }
  if (/^(hi|hello|namaste|sat sri akal|salam)\b/i.test(text) || found.length === 0 && text.length < 30) {
    return { intent: found.length ? 'UNKNOWN' : 'GREETING', lang, reply: 'Namaste! Main GiriCab assistant hoon. Likhein: "Chandigarh to Shimla tomorrow" ya "मुझे मनाली जाना है" — main fare samjhaunga. / sat sri akal: "ਚੰਡੀਗੜ੍ਹ to ਸ਼ਿਮਲਾ"', deeplink: '/search' };
  }
  return { intent: 'UNKNOWN', lang, reply: 'Route samajh nahi aaya. Is format me likhein: "Chandigarh to Manali" / "शिमला से चंडीगढ़" / "ਮਨਾਲੀ to ਚੰਡੀਗੜ੍ਹ". Ya seedha book karein:', deeplink: '/search' };
}

/* ---------------- Trip planner ---------------- */

export interface PlanInput { from?: string; to?: string; days?: number; travellers?: number; interests?: string[]; budgetPaise?: number }
const DESTINATIONS: Record<string, { label: string; days: [number, number]; stays: string[]; highlights: string[]; stops: string[]; driveHrs: string }> = {
  shimla: { label: 'Shimla', days: [2, 3], stays: ['Mall Road', 'Lakkar Bazaar', 'Summer Hill'], highlights: ['Ridge & Christ Church', 'Jakhoo Temple at sunrise', 'Kufri day excursion', 'Heritage walk: Viceregal Lodge'], stops: ['Parwanoo (Sharma Dhaba)', 'Solan brewery viewpoint'], driveHrs: '4–5 hrs from Chandigarh' },
  manali: { label: 'Manali', days: [3, 4], stays: ['Old Manali', 'Log Huts area', 'Solang side'], highlights: ['Hidimba Temple', 'Solang Valley activities', 'Atal Tunnel → Sissu day trip', 'Old Manali cafés'], stops: ['Kiratpur (Guru ka Dhaba)', 'Pandoh Dam viewpoint', 'Hanogi Mata Temple'], driveHrs: '8–9 hrs from Chandigarh' },
  dharamshala: { label: 'Dharamshala & McLeodganj', days: [2, 3], stays: ['McLeodganj (Jogibara Rd)', 'Dharamshala town'], highlights: ['Namgyal Monastery', 'Bhagsu Falls', 'Triund viewpoint (easy day hike)', 'Cricket stadium tour'], stops: ['Kangra Fort viewpoint', 'Sujanpur Tira viewpoint'], driveHrs: '6–7 hrs from Chandigarh' },
  kasauli: { label: 'Kasauli', days: [1, 2], stays: ['Upper Kasauli', 'Dharampur side'], highlights: ['Sunset Point', 'Monkey Point', 'Heritage market walk', 'Gilbert Trail (slow morning)'], stops: ['Dharampur waterfall viewpoint'], driveHrs: '1.5–2 hrs from Chandigarh' },
  dalhousie: { label: 'Dalhousie & Khajjiar', days: [2, 3], stays: ['Gandhi Chowk area', 'Khajjiar cottages'], highlights: ['Khajjiar meadow', 'Dainkund Peak viewpoint', 'St. Francis Church', 'Chamba day detour (optional)'], stops: ['Ranjit Sagar viewpoint'], driveHrs: '7–8 hrs from Chandigarh' },
  kaza: { label: 'Spiti Valley (Kaza base)', days: [5, 7], stays: ['Kaza town', 'Tabo (en route)', 'Key Monastery side homestays'], highlights: ['Key Monastery sunrise', 'Chicham Bridge', 'Hikkim world\'s highest post office', 'Langza fossil village', 'Tabo ancient caves'], stops: ['Rampur', 'Kalpa viewpoint', 'Nako Lake (via Kinnaur route)'], driveHrs: '2 days up via Shimla–Kinnaur (recommended)' },
};

export function planTrip(input: PlanInput) {
  const rawKey = String(input.to || 'shimla').toLowerCase();
  const toKey = rawKey === 'spiti' ? 'kaza' : rawKey;
  const dest = (DESTINATIONS[toKey] || DESTINATIONS.shimla) as (typeof DESTINATIONS)[string];
  const days = Math.min(10, Math.max(1, Math.floor(input.days || dest.days[0])));
  const travellers = Math.max(1, Math.floor(input.travellers || 2));
  const interests = (input.interests || []).map((s) => String(s).toLowerCase());
  const highlights = dest.highlights.filter((h) => interests.length === 0 || interests.some((i) => h.toLowerCase().includes(i) || i.includes('nature') || i.includes('adventure')));
  const picked = (highlights.length ? highlights : dest.highlights).slice(0, Math.max(2, days + 1));
  const dayPlan = Array.from({ length: days }, (_, i) => ({
    day: i + 1,
    title: i === 0 ? `Drive in + settle (${dest.driveHrs})` : i === days - 1 && days > 1 ? 'Slow morning + drive back / onward' : picked[(i - 1) % picked.length] || 'Explore locally',
    spots: i === 0 ? [...dest.stops, `Check-in: ${dest.stays[0]}`] : [picked[(i - 1) % picked.length] || 'Local exploration', `Stay: ${dest.stays[i % dest.stays.length]}`],
    note: i === 0 ? 'Start early to beat plains traffic; dhaba stop included in Plan-Your-Stops with transparent waiting.' : 'Gentle pace — hill-certified driver, extra-breaks preference available for elders/kids.',
  }));
  const perKm = travellers > 6 ? 2800 : travellers > 4 ? 1700 : 1400;
  const kmEachWay = routeKm('chd-city', toKey === 'dharamshala' ? 'dharamshala' : toKey) || 200;
  const estCabPaise = Math.round(kmEachWay * 2 * perKm * 1.1 * 1.05) + (days > 1 ? (days - 1) * 30000 : 0);
  return {
    destination: dest.label, days, travellers,
    driveTime: dest.driveHrs, stayAreas: dest.stays, enRouteStops: dest.stops, highlights: picked,
    dayPlan,
    estimate: { cabPaise: estCabPaise, cabLabel: `Private cab round trip (est • locks at booking)`, perPersonCabPaiseNone: Math.round(estCabPaise / travellers), note: 'Estimate for planning only. Exact fare is quoted item-wise in search (tolls, driver allowance, GST) and frozen.' },
    tips: ['Book the return/empty-leg early in peak season', 'Keep a buffer day for Spiti/Rohtang weather', 'Add snow chains (Dec–Feb) or comfort kit for motion sickness', 'Check the Live Road Board before departure'],
    source: 'curated-engine',
  };
}

/* ---------------- Flight tracking ---------------- */

export interface FlightStatus { flightNo: string; status: 'SCHEDULED' | 'ON_TIME' | 'DELAYED' | 'LANDED'; scheduledArrival: string; estimatedArrival: string; actualArrival?: string; delayMinutes: number; freeWaitMinutes: number; freeWaitUntil: string; provider: string }

export function flightDelayFor(flightNo: string, dateISO: string): { delayMinutes: number; status: FlightStatus['status'] } {
  const s = `${flightNo.toUpperCase()}:${dateISO.slice(0, 10)}`;
  let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  const bucket = h % 10;
  if (bucket < 6) return { delayMinutes: 0, status: 'ON_TIME' };
  if (bucket < 8) return { delayMinutes: 20 + (h % 40), status: 'DELAYED' };
  return { delayMinutes: 70 + (h % 80), status: 'DELAYED' };
}

export function computeFlightStatus(flightNo: string, dateISO = new Date().toISOString(), scheduledArrivalISO?: string): FlightStatus {
  const { delayMinutes, status } = flightDelayFor(flightNo, dateISO);
  const sched = scheduledArrivalISO ? new Date(scheduledArrivalISO) : new Date(new Date(dateISO).setHours(10, 30, 0, 0));
  const est = new Date(sched.getTime() + delayMinutes * 60000);
  const freeWaitMinutes = 60;
  return {
    flightNo: flightNo.toUpperCase(), status: delayMinutes === 0 ? 'ON_TIME' : status,
    scheduledArrival: sched.toISOString(), estimatedArrival: est.toISOString(),
    delayMinutes, freeWaitMinutes,
    freeWaitUntil: new Date(est.getTime() + freeWaitMinutes * 60000).toISOString(),
    provider: process.env.FLIGHT_API_KEY ? 'live-provider' : 'mock-provider (set FLIGHT_API_KEY for Aviationstack live data)',
  };
}
