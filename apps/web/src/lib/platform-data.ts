/** Phase 2/3 platform seed data (mirror of API PlatformService seeds).
 * Pages try the API first and fall back to this so the experience degrades
 * gracefully when the API is unreachable (weak hill networks / demo mode). */
export const ROAD_ALERTS_SEED = [
  { id: 'ra1', stretch: 'Kiratpur–Manali Highway (NH-205)', from: 'Kiratpur', to: 'Manali', status: 'SLOW', severity: 'MEDIUM', message: 'Single-lane diversions near Bilaspur/Ropar. Expect 20–40 min extra.', advice: 'Start 30 min early.' },
  { id: 'ra2', stretch: 'Shimla Highway (NH-5)', from: 'Chandigarh', to: 'Shimla', status: 'OPEN', severity: 'LOW', message: 'Clear. Normal hill traffic near Solan & Dharampur.' },
  { id: 'ra3', stretch: 'Atal Tunnel → Keylong', from: 'Manali', to: 'Keylong', status: 'CAUTION', severity: 'MEDIUM', message: 'Fog patches near tunnel exit. Snow possible above 2,500 m.', advice: 'Snow-Ready cars advised Dec–Feb.' },
  { id: 'ra4', stretch: 'Jalori Pass (NH-305)', from: 'Aut', to: 'Shoja', status: 'SNOW', severity: 'HIGH', message: 'Fresh snow on the pass. 4x4 / snow chains required.', advice: 'Book Snow-Ready or reschedule free if closed.' },
  { id: 'ra5', stretch: 'Chandigarh–Dharamshala', from: 'Chandigarh', to: 'Dharamshala', status: 'OPEN', severity: 'LOW', message: 'Clear via Kangra. Light fog early morning.' },
  { id: 'ra6', stretch: 'Rohtang Pass', from: 'Manali', to: 'Rohtang', status: 'CAUTION', severity: 'HIGH', message: 'Online permit required. Weather-dependent opening.', advice: 'We help with the Rohtang permit checklist.' },
] as const;

export const DEPARTURES_SEED = [
  { id: 'dep1', fromCity: 'Chandigarh', toCity: 'Shimla', departAtTime: '07:00', vehicleCategory: 'SEDAN', seatsTotal: 4, seatsBooked: 2, perSeatPaise: 93400 },
  { id: 'dep2', fromCity: 'Chandigarh', toCity: 'Shimla', departAtTime: '09:00', vehicleCategory: 'SUV_ERtIGA', seatsTotal: 6, seatsBooked: 4, perSeatPaise: 113400 },
  { id: 'dep3', fromCity: 'Shimla', toCity: 'Chandigarh', departAtTime: '08:30', vehicleCategory: 'SEDAN', seatsTotal: 4, seatsBooked: 1, perSeatPaise: 93400 },
  { id: 'dep4', fromCity: 'Chandigarh', toCity: 'Manali', departAtTime: '06:30', vehicleCategory: 'SUV_INNOVA_CRYSTA', seatsTotal: 6, seatsBooked: 3, perSeatPaise: 206700 },
  { id: 'dep5', fromCity: 'Chandigarh', toCity: 'Dharamshala', departAtTime: '07:30', vehicleCategory: 'SEDAN', seatsTotal: 4, seatsBooked: 0, perSeatPaise: 160000 },
];

export const EMPTY_LEGS_SEED = [
  { id: 'el1', fromCity: 'Manali', toCity: 'Chandigarh', date: 'Tomorrow', departTime: '09:00', vehicleCategory: 'SUV_INNOVA_CRYSTA', vehicleModel: 'Toyota Innova Crysta', normalPaise: 950000, dealPaise: 665000, discountPct: 30, driver: 'Suresh Kumar', rating: 4.9 },
  { id: 'el2', fromCity: 'Shimla', toCity: 'Chandigarh', date: 'Tomorrow', departTime: '14:00', vehicleCategory: 'SEDAN', vehicleModel: 'Maruti Dzire', normalPaise: 420000, dealPaise: 294000, discountPct: 30, driver: 'Ramesh Thakur', rating: 4.8 },
  { id: 'el3', fromCity: 'Dharamshala', toCity: 'Chandigarh', date: 'Day after', departTime: '07:00', vehicleCategory: 'SUV_ERtIGA', vehicleModel: 'Maruti Ertiga', normalPaise: 650000, dealPaise: 455000, discountPct: 30, driver: 'Vikram Rana', rating: 4.7 },
  { id: 'el4', fromCity: 'Chandigarh', toCity: 'Shimla', date: 'Tomorrow', departTime: '06:00', vehicleCategory: 'HATCHBACK', vehicleModel: 'Maruti WagonR', normalPaise: 260000, dealPaise: 182000, discountPct: 30, driver: 'Mohan Lal', rating: 4.6 },
  { id: 'el5', fromCity: 'Kullu', toCity: 'Chandigarh', date: 'Day after', departTime: '08:00', vehicleCategory: 'SUV_ERtIGA', vehicleModel: 'Maruti Ertiga', normalPaise: 780000, dealPaise: 546000, discountPct: 30, driver: 'Prakash Negi', rating: 4.9 },
  { id: 'el6', fromCity: 'Dharamshala', toCity: 'Shimla', date: 'Day after', departTime: '10:00', vehicleCategory: 'SEDAN', vehicleModel: 'Hyundai Aura', normalPaise: 690000, dealPaise: 483000, discountPct: 30, driver: 'Kuldeep Rana', rating: 4.6 },
];

export const POPULAR_STOPS = [
  { name: 'Sharma Dhaba, Parwanoo', route: 'Chandigarh → Shimla', waitCharge: '30 min free • ₹100/hr after', note: 'Famous parathas. Add at booking — no negotiation later.' },
  { name: 'Guru ka Dhaba, Kiratpur', route: 'Chandigarh → Manali', waitCharge: '30 min free • ₹100/hr after', note: 'Langar-style thali, clean washrooms.' },
  { name: 'Sujanpur Tira viewpoint', route: 'Chandigarh → Dharamshala', waitCharge: '20 min free • ₹100/hr after', note: 'Beas river bend viewpoint.' },
  { name: 'Hanogi Mata Temple', route: 'Chandigarh → Kullu/Manali', waitCharge: '20 min free • ₹100/hr after', note: 'Roadside temple stop, 2 min detour.' },
];

export const FLEET_SHOWROOM = [
  { slug: 'HATCHBACK', image: '/images/vehicles/hatchback.jpg', name: 'Hatchback', examples: 'Maruti WagonR / Hyundai Santro class', seats: 4, bags: 2, boot: '180 L — 2 medium bags', fuel: 'Petrol / CNG', carrier: 'Roof carrier on request', snow: false, ideal: 'Budget couples, Kasauli/Solan day trips', priceFrom: '₹12/km' },
  { slug: 'SEDAN', image: '/images/vehicles/sedan.jpg', name: 'Sedan', examples: 'Maruti Dzire / Hyundai Aura class', seats: 4, bags: 3, boot: '350 L — 3 bags', fuel: 'Petrol / Diesel / CNG', carrier: 'Roof carrier available', snow: false, ideal: 'Chandigarh ↔ Shimla workhorse', priceFrom: '₹14/km' },
  { slug: 'SUV_ERtIGA', image: '/images/vehicles/ertiga.jpg', name: 'SUV (Ertiga-class)', examples: 'Maruti Ertiga', seats: 6, bags: 4, boot: '209 L (550 L seats down)', fuel: 'Petrol / CNG', carrier: 'Roof carrier available', snow: 'Chains fitted on request', ideal: 'Family of 5–6 to Manali/Dharamshala', priceFrom: '₹17/km' },
  { slug: 'SUV_INNOVA_CRYSTA', image: '/images/vehicles/innova.jpg', name: 'Premium SUV (Innova Crysta)', examples: 'Toyota Innova Crysta', seats: 6, bags: 6, boot: '300 L (900+ L seats down)', fuel: 'Diesel', carrier: 'Roof carrier + gear space (ski/paraglider bags)', snow: 'Snow-Ready 4x4 variants in winter', ideal: 'Long Manali/Spiti runs, senior travellers', priceFrom: '₹20/km' },
  { slug: 'TEMPO_TRAVELLER_12', image: '/images/vehicles/tempo.jpg', name: 'Tempo Traveller 12-Seater', examples: 'Force Traveller 12', seats: 12, bags: 12, boot: 'Rear luggage bay', fuel: 'Diesel', carrier: 'Full luggage bay', snow: 'High-clearance; chains route-dependent', ideal: 'Groups, weddings, yatras', priceFrom: '₹28/km' },
  { slug: 'TEMPO_17', image: '', name: 'Tempo Traveller 17-Seater', examples: 'Force Traveller 17', seats: 17, bags: 17, boot: 'Large rear bay', fuel: 'Diesel', carrier: 'Full luggage bay', snow: 'On request', ideal: 'Large groups / office offsites', priceFrom: '₹32/km*' },
  { slug: 'LUXURY', image: '', name: 'Luxury', examples: 'Toyota Camry / premium SUV class', seats: 4, bags: 3, boot: '400 L+', fuel: 'Petrol hybrid', carrier: 'On request', snow: false, ideal: 'Airport VIP, corporate, honeymoon', priceFrom: 'On request*' },
  { slug: 'EV', image: '', name: 'Electric (EV)', examples: 'MG ZS EV / Tata Nexon EV class*C', seats: 4, bags: 3, boot: '350 L', fuel: 'Electric — range-planned hills routes', carrier: 'On request', snow: 'Route-plan guard (charging stops shown)', ideal: 'Tricity local + Kasauli/Solan day runs', priceFrom: '₹16/km*' },
];
