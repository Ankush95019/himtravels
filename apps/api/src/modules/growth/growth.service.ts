import { Injectable, NotFoundException, BadRequestException, Inject, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { parseWhatsAppMessage, planTrip, computeFlightStatus, type PlanInput } from './growth.engine';
import { NotificationsService } from '../notifications/notifications.service';

/** CMS guide seed — maps 1:1 to a future CmsPage Prisma model; served in-memory in demo mode like other platform stores. */
export const GUIDE_SEED = [
  { slug: 'shimla', title: 'Shimla', subtitle: 'The evergreen hill capital — 4 hours from Chandigarh', bestTime: 'Mar–Jun & Oct–Dec (snow Dec–Feb)', daysRecommended: '2–3 days', highlights: ['Ridge & Christ Church at golden hour', 'Jakhoo Temple sunrise', 'Kufri meadows & pony trail', 'Viceregal Lodge heritage walk', 'Lakkar Bazaar woodcrafts'], routeTips: ['Start by 6–7 AM to beat Solan traffic', 'Dharampur–Barog stretch is slow on weekends — buffers advised', 'Add a Parwanoo dhaba stop with transparent waiting (Plan Your Stops)'], permits: ['No special permit for Shimla town', 'HP entry tax itemised in fare for outside-state cars'], faqs: [{ q: 'Chandigarh to Shimla cab fare?', a: 'Sedan ~₹3,000–3,500 all-inclusive (115 km). Exact fare locks item-wise in search.' }, { q: 'Snow in Shimla?', a: 'Usually late Dec–Feb. Choose Snow-Ready (chains fitted) in winter.' }], updatedAt: '2026-12-14' },
  { slug: 'manali', title: 'Manali', subtitle: 'Beas riverside cafés, Solang snow and the Atal Tunnel gateway', bestTime: 'Mar–Jun & Sep–Dec; snow Dec–Feb', daysRecommended: '3–4 days', highlights: ['Hidimba Devi Temple', 'Solang Valley snow activities', 'Atal Tunnel to Sissu day trip', 'Old Manali cafés & streamside walks', 'Jogini Falls'], routeTips: ['Kiratpur–Manali highway: 4-lane work zones can add 20–40 mins', 'Leave Chandigarh by 5–6 AM', 'Rohtang needs an online permit (seasonal) — we share the checklist'], permits: ['Rohtang Pass online permit (tourism portal, vehicle class + date)', 'Snow chains required beyond Solang in snowfall'], faqs: [{ q: 'One-way Chandigarh to Manali — do I pay return fare?', a: 'No. Genuine one-way pricing + Empty-Leg Deals when cars return anyway.' }, { q: 'Suitcase space to Manali?', a: 'Innova Crysta carries 6 bags + roof-carrier option for ski/paraglider gear.' }], updatedAt: '2026-12-14' },
  { slug: 'dharamshala', title: 'Dharamshala & McLeodganj', subtitle: 'Dalai Lama town, tea gardens and Dhauladhar views', bestTime: 'Mar–Jun & Sep–Nov', daysRecommended: '2–3 days', highlights: ['Namgyal Monastery & Tsuglagkhang', 'Bhagsu Falls', 'Dal Lake & Naddi viewpoint', 'Triund day hike (weather permitting)', 'HPCA stadium backdrop lanes'], routeTips: ['Via Kangra valley roads are smooth; fog in early mornings', 'McLeodganj lanes are narrow — sedan/ertiga best', 'Add Sujanpur Tira viewpoint with fixed waiting charge'], permits: ['No special permit; carry ID for cantonment checks'], faqs: [{ q: 'Airport alternative?', a: 'Chandigarh airport to McLeodganj ~250 km, 6–7 hrs. Flight-tracked pickup included.' }], updatedAt: '2026-12-14' },
  { slug: 'spiti', title: 'Spiti Valley', subtitle: 'Kaza, Key Monastery and the high cold desert — plan it slow', bestTime: 'Jun–Oct (via Kinnaur year-round; Kunzum seasonal)', daysRecommended: '5–7 days minimum', highlights: ['Key Monastery at sunrise', 'Chicham Bridge gorge crossing', 'Hikkim — world\'s highest post office', 'Langza fossil village', 'Tabo ancient monastery', 'Komic village'], routeTips: ['Ascend via Shimla–Kinnaur, descend via Manali–Kunzum (seasonal) to reduce AMS risk', 'Acclimatise 1 night in Kalpa/Rampur', 'Carry cash, offline maps and power bank — patchy network', 'Snow-Ready vehicle strongly advised outside summer'], permits: ['Inner-line permits for some border stretches (we\'ll checklist them)', 'Rohtang/Kunzum weather gates apply seasonally'], faqs: [{ q: 'Can I do Spiti in 3 days from Chandigarh?', a: 'Not safely. 5–7 days minimum with acclimatisation buffer.' }, { q: 'Is your Offline Trip Pass useful here?', a: 'Yes — driver details, OTPs and emergency numbers stay cached with zero network.' }], updatedAt: '2026-12-14' },
  { slug: 'kasauli', title: 'Kasauli & Kufri', subtitle: 'Easy weekend hills — under 2 hours from Chandigarh', bestTime: 'Year-round; summer weekends busy', daysRecommended: '1–2 days', highlights: ['Sunset Point & Monkey Point, Kasauli', 'Gilbert Trail pine walk', 'Kufri viewpoint & pony trail (Shimla side)', 'Heritage market lanes'], routeTips: ['Kasauli is a cantonment — keep lanes slow, park once and walk', 'Weekday drives are far calmer than weekend peaks'], permits: ['No special permits'], faqs: [{ q: 'Day trip from Chandigarh?', a: 'Yes — Kasauli 60 km / ~1.5–2 hrs each way. Local hourly packages available.' }], updatedAt: '2026-12-14' },
  { slug: 'kasol', title: 'Kasol & Parvati Valley', subtitle: 'Riverside cafés, hot springs and the road to Tosh', bestTime: 'Mar–Jun & Sep–Dec; winters quiet and cold', daysRecommended: '2–3 days', highlights: ['Manikaran hot springs & gurudwara langar', 'Chalal village riverside walk', 'Tosh village café trail (last motorable point)', 'Rasol / Kalga day hikes', 'Parvati river cafés in old Kasol town'], routeTips: ['Turn off the Kiratpur–Manali highway at Bhuntar — Kasol is ~75 km up the Parvati', 'Roads narrow sharply after Manikaran; sedan/Ertiga recommended over large SUVs', 'Weekend parking fills by noon — arrive before 10 AM'], permits: ['No special permit for Kasol town', 'Inner treks towards Tosh/Kheerganga side need forest entry fee + ID'], faqs: [{ q: 'Chandigarh to Kasol cab fare?', a: 'Sedan roughly ₹4,500–5,500 all-inclusive for ~290 km. Exact fare locks item-wise in search.' }, { q: 'Is Kasol good in winter?', a: 'Peaceful and cold (0–8°C) with occasional snow. Choose Snow-Ready and pack layers.' }], updatedAt: '2026-12-15' },
  { slug: 'jibhi-tirthan', title: 'Jibhi & Tirthan Valley', subtitle: 'Jalori Pass, Serolsar Lake and GHNP trout streams', bestTime: 'Mar–Jun & Sep–Nov; Jalori snowy Dec–Feb', daysRecommended: '2–4 days', highlights: ['Jalori Pass (3,120 m) viewpoint drive', 'Serolsar Lake trek through oak forests', 'Chehni Kothi — tower temple village', 'Tirthan trout fishing & riverside camps', 'Great Himalayan National Park buffer walks'], routeTips: ['Via Aut tunnel then Banjar; last stretch is a narrow hill road — keep buffers', 'Jalori Pass closes in heavy snow (Dec–Mar); the Live Road Board flags closures with free reschedule', 'Network is patchy — your Offline Trip Pass keeps driver details & OTPs cached'], permits: ['GHNP inner treks need forest permit + guide (arranged locally)', 'ID checks at park gates — carry an ID copy'], faqs: [{ q: 'Chandigarh to Jibhi distance?', a: '~245 km, 7–8 hrs via Aut tunnel. Sedan/Ertiga ideal for the final stretch.' }, { q: 'Snow at Jalori Pass?', a: 'Usually Dec–Feb. Snow-Ready vehicles with chains are mandatory during snowfall.' }], updatedAt: '2026-12-15' },
  { slug: 'bir-billing', title: 'Bir Billing', subtitle: 'Paragliding capital of India in the Kangra valley', bestTime: 'Mar–Jun & Sep–Nov (tandem flying season)', daysRecommended: '2–3 days', highlights: ['Tandem paragliding from Billing (2,400 m) to Bir landing site', 'Bir monasteries & meditation centres', 'Tea gardens around the landing meadow', 'Sunset café crawl in upper Bir', 'Bangoru waterfall side trails'], routeTips: ['Via Kangra valley highway — smooth roads; winter mornings can have fog delays', 'Morning wind windows are calmest; operators cancel in high winds — keep a buffer day', 'Upper Bir lanes are steep; Ertiga/Innova recommended for the climb'], permits: ['No permit needed for the town; paragliding only with licensed operators + signed waiver', 'Carry ID for monastery visits'], faqs: [{ q: 'Chandigarh to Bir-Billing fare?', a: 'Sedan roughly ₹4,800–5,800 all-inclusive (~280 km). Exact fare locks in search.' }, { q: 'Difference between Bir and Billing?', a: 'Bir is the landing town (1,400 m); Billing is the takeoff meadow (2,400 m), reached by a mountain road from Bir.' }], updatedAt: '2026-12-15' },
  { slug: 'dalhousie', title: 'Dalhousie & Khajjiar', subtitle: 'Colonial pine hills and the Khajjiar meadow', bestTime: 'Mar–Jun & Sep–Dec; snow Dec–Feb', daysRecommended: '2–3 days', highlights: ['Khajjiar meadow — the mini-Switzerland of Himachal', 'Dainkund Peak church & views', 'Chamera Lake boating side trip', 'St. John\'s Church and colonial lanes', 'Sach Pass gateway (seasonal, experienced drivers only)'], routeTips: ['Via Pathankot–Chamba mountain roads; last hour is winding — start early', 'Khajjiar gets crowded noon–4 PM on weekends; go at opening or sunset', 'Sach Pass is snow/landslide prone — only with hill-certified drivers in season'], permits: ['No special permit for Dalhousie/Khajjiar', 'Sach Pass sector may need local permissions in season — we checklist before you book'], faqs: [{ q: 'Chandigarh to Dalhousie distance?', a: '~320 km, 8–9 hrs via Pathankot and Chamba.' }, { q: 'Can we add Khajjiar to the cab plan?', a: 'Yes — it is ~24 km from Dalhousie. Add it as a sightseeing stop with fixed waiting in Plan Your Stops.' }], updatedAt: '2026-12-15' },
];

@Injectable()
export class GrowthService {
  private readonly logger = new Logger(GrowthService.name);
  private guides = GUIDE_SEED.map((g) => ({ ...g }));
  private demand: any[] = [];

  constructor(@Inject(NotificationsService) private readonly notify: NotificationsService) {}

  listGuides() { return { data: this.guides.map(({ slug, title, subtitle, bestTime, daysRecommended, updatedAt }) => ({ slug, title, subtitle, bestTime, daysRecommended, updatedAt })) }; }
  getGuide(slug: string) { const g = this.guides.find((x) => x.slug === slug); if (!g) throw new NotFoundException('Guide not found'); return { data: g }; }
  createGuide(body: any) {
    if (!body?.slug || !body?.title) throw new BadRequestException('slug and title are required');
    const rec = { slug: String(body.slug).toLowerCase(), title: body.title, subtitle: body.subtitle || '', bestTime: body.bestTime || '', daysRecommended: body.daysRecommended || '', highlights: body.highlights || [], routeTips: body.routeTips || [], permits: body.permits || [], faqs: body.faqs || [], updatedAt: new Date().toISOString().slice(0, 10) };
    const i = this.guides.findIndex((g) => g.slug === rec.slug);
    if (i >= 0) this.guides[i] = rec as any; else this.guides.push(rec as any);
    return { data: rec };
  }
  deleteGuide(slug: string) {
    const i = this.guides.findIndex((g) => g.slug === slug);
    if (i < 0) throw new NotFoundException('Guide not found');
    const [rec] = this.guides.splice(i, 1);
    return { data: { slug: rec.slug, deleted: true } };
  }

  /** WhatsApp BSP webhook (Gupshup/Interakt/Meta WABA POST here). Replies instantly; booking completes in web/app deep link. */
  async handleWhatsApp(body: any) {
    const text = body?.message || body?.text || body?.body || '';
    const from = body?.from || body?.phone || '';
    const parsed = parseWhatsAppMessage(text);
    this.logger.log(`[WHATSAPP-IN] from=${from || '-'} intent=${parsed.intent} "${String(text).slice(0, 80)}"`);
    // Echo through the notification adapter (records outbound half in dev; real BSP send when configured)
    if (from) this.notify.notify('BOOKING_CONFIRMED', { phone: String(from), data: { whatsappReply: parsed.reply } }).catch(() => null);
    return { data: { ...parsed, reply: parsed.reply } };
  }

  async planTrip(input: PlanInput) {
    const plan = planTrip(input || {});
    // Optional AI narration when a key exists: pricing/logic NEVER comes from the model.
    if (process.env.ANTHROPIC_API_KEY) {
      try {
        const res = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: { 'x-api-key': process.env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
          body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5', max_tokens: 400, messages: [{ role: 'user', content: `Write a 3-line warm intro for a ${plan.days}-day ${plan.destination} trip. Data: ${JSON.stringify(plan.highlights)}. No prices.` }] }),
        });
        if (res.ok) {
          const j: any = await res.json();
          const intro = j?.content?.map((c: any) => c.text || '').join(' ').trim();
          if (intro) return { data: { ...plan, intro, source: 'curated-engine+ai-narration' } };
        }
      } catch { /* fall through to curated plan */ }
    }
    return { data: plan };
  }

  flightStatus(flightNo: string, date?: string, scheduledArrival?: string) {
    if (!flightNo) throw new BadRequestException('Flight number required (e.g. AI-462)');
    return { data: computeFlightStatus(flightNo, date, scheduledArrival) };
  }

  logDemand(body: any) {
    const rec = { id: `dem_${randomUUID().slice(0, 8)}`, from: body?.from || '', to: body?.to || '', phone: body?.phone || '', note: body?.note || '', at: new Date().toISOString() };
    if (!rec.from && !rec.to) throw new BadRequestException('from/to required');
    this.demand.unshift(rec); return { data: rec };
  }
  listDemand() { return { data: this.demand }; }
}
