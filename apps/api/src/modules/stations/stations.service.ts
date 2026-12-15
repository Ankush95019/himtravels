import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { sanitizeStationInput, slugifyStationId, isValidStationId, type Station } from './stations.engine';

/**
 * In-memory stations store, seeded to mirror the web app's location
 * list (same ids) so admin edits flow straight into the public
 * search dropdowns via GET /v1/locations.
 */
const SEED: Station[] = [
  { id: 'chd-city', name: 'Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'CITY', lat: 30.7333, lng: 76.7794, popular: true, active: true },
  { id: 'chd-airport', name: 'Chandigarh Airport (IXC)', city: 'Chandigarh', state: 'Chandigarh', type: 'AIRPORT', lat: 30.6735, lng: 76.7885, popular: true, active: true },
  { id: 'chd-railway', name: 'Chandigarh Railway Station', city: 'Chandigarh', state: 'Chandigarh', type: 'RAILWAY', lat: 30.7023, lng: 76.8222, popular: true, active: true },
  { id: 'chd-isbt17', name: 'ISBT Sector 17, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'BUS_STAND', lat: 30.7412, lng: 76.7821, popular: false, active: true },
  { id: 'chd-isbt43', name: 'ISBT Sector 43, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'BUS_STAND', lat: 30.7176, lng: 76.7462, popular: false, active: true },
  { id: 'mohali', name: 'Mohali', city: 'Mohali', state: 'Punjab', type: 'CITY', lat: 30.7046, lng: 76.7179, popular: true, active: true },
  { id: 'panchkula', name: 'Panchkula', city: 'Panchkula', state: 'Haryana', type: 'CITY', lat: 30.6942, lng: 76.8606, popular: false, active: true },
  { id: 'zirakpur', name: 'Zirakpur', city: 'Zirakpur', state: 'Punjab', type: 'CITY', lat: 30.6426, lng: 76.8173, popular: false, active: true },
  { id: 'kharar', name: 'Kharar', city: 'Kharar', state: 'Punjab', type: 'CITY', lat: 30.7460, lng: 76.6469, popular: false, active: true },
  { id: 'shimla', name: 'Shimla', city: 'Shimla', state: 'Himachal Pradesh', type: 'CITY', lat: 31.1048, lng: 77.1734, popular: true, active: true },
  { id: 'kufri', name: 'Kufri', city: 'Kufri', state: 'Himachal Pradesh', type: 'CITY', lat: 31.0979, lng: 77.2678, popular: false, active: true },
  { id: 'solan', name: 'Solan', city: 'Solan', state: 'Himachal Pradesh', type: 'CITY', lat: 30.9045, lng: 77.0967, popular: false, active: true },
  { id: 'kasauli', name: 'Kasauli', city: 'Kasauli', state: 'Himachal Pradesh', type: 'CITY', lat: 30.8986, lng: 76.9654, popular: true, active: true },
  { id: 'chail', name: 'Chail', city: 'Chail', state: 'Himachal Pradesh', type: 'CITY', lat: 30.9697, lng: 77.1975, popular: false, active: true },
  { id: 'narkanda', name: 'Narkanda', city: 'Narkanda', state: 'Himachal Pradesh', type: 'CITY', lat: 31.2575, lng: 77.4610, popular: false, active: true },
  { id: 'manali', name: 'Manali', city: 'Manali', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2396, lng: 77.1887, popular: true, active: true },
  { id: 'kullu', name: 'Kullu', city: 'Kullu', state: 'Himachal Pradesh', type: 'CITY', lat: 31.9592, lng: 77.1089, popular: false, active: true },
  { id: 'kasol', name: 'Kasol', city: 'Kasol', state: 'Himachal Pradesh', type: 'CITY', lat: 32.0100, lng: 77.3150, popular: false, active: true },
  { id: 'manikaran', name: 'Manikaran', city: 'Manikaran', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.0279, lng: 77.3478, popular: false, active: true },
  { id: 'mandi', name: 'Mandi', city: 'Mandi', state: 'Himachal Pradesh', type: 'CITY', lat: 31.7084, lng: 76.9320, popular: false, active: true },
  { id: 'bilaspur-hp', name: 'Bilaspur (HP)', city: 'Bilaspur', state: 'Himachal Pradesh', type: 'CITY', lat: 31.3407, lng: 76.7566, popular: false, active: true },
  { id: 'dharamshala', name: 'Dharamshala', city: 'Dharamshala', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2190, lng: 76.3234, popular: true, active: true },
  { id: 'mcleodganj', name: 'McLeodganj', city: 'McLeodganj', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2426, lng: 76.3213, popular: false, active: true },
  { id: 'palampur', name: 'Palampur', city: 'Palampur', state: 'Himachal Pradesh', type: 'CITY', lat: 32.1109, lng: 76.5363, popular: false, active: true },
  { id: 'bir-billing', name: 'Bir Billing', city: 'Bir', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.0368, lng: 76.7088, popular: false, active: true },
  { id: 'dalhousie', name: 'Dalhousie', city: 'Dalhousie', state: 'Himachal Pradesh', type: 'CITY', lat: 32.5387, lng: 75.9710, popular: true, active: true },
  { id: 'khajjiar', name: 'Khajjiar', city: 'Khajjiar', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 32.5556, lng: 76.0653, popular: false, active: true },
  { id: 'hamirpur', name: 'Hamirpur (HP)', city: 'Hamirpur', state: 'Himachal Pradesh', type: 'CITY', lat: 31.6862, lng: 76.5213, popular: false, active: true },
  { id: 'una', name: 'Una', city: 'Una', state: 'Himachal Pradesh', type: 'CITY', lat: 31.4685, lng: 76.2708, popular: false, active: true },
  { id: 'jibhi', name: 'Jibhi', city: 'Jibhi', state: 'Himachal Pradesh', type: 'CITY', lat: 31.7419, lng: 77.4243, popular: true, active: true },
  { id: 'tirthan', name: 'Tirthan Valley (Gushaini)', city: 'Kullu', state: 'Himachal Pradesh', type: 'LANDMARK', lat: 31.7531, lng: 77.5275, popular: false, active: true },
  { id: 'kaza', name: 'Kaza, Spiti Valley', city: 'Kaza', state: 'Himachal Pradesh', type: 'CITY', lat: 32.2311, lng: 78.0748, popular: true, active: true },
  { id: 'pgimer', name: 'PGIMER, Chandigarh', city: 'Chandigarh', state: 'Chandigarh', type: 'LANDMARK', lat: 30.7650, lng: 76.7760, popular: true, active: true },
];

@Injectable()
export class StationsService {
  private stations: Station[] = SEED.map((s) => ({ ...s })) ;

  list(activeOnly = false): Station[] {
    return this.stations.filter((s) => !activeOnly || s.active).map((s) => ({ ...s }));
  }

  create(body: any): Station {
    const clean = sanitizeStationInput(body);
    if (!clean.name) throw new BadRequestException('Station name is required');
    const id = clean.id ? slugifyStationId(clean.id) : slugifyStationId(clean.name);
    if (!isValidStationId(id)) throw new BadRequestException('Invalid station id');
    if (this.stations.some((s) => s.id === id)) throw new BadRequestException(`Station id "${id}" already exists`);
    const rec: Station = {
      id,
      name: clean.name as string,
      city: (clean.city as string) || (clean.name as string),
      state: (clean.state as string) || 'Himachal Pradesh',
      type: clean.type || 'CITY',
      lat: clean.lat ?? 0,
      lng: clean.lng ?? 0,
      popular: clean.popular === true,
      active: clean.active !== false,
    };
    this.stations.push(rec);
    return { ...rec };
  }

  update(id: string, body: any): Station {
    const i = this.stations.findIndex((s) => s.id === id);
    if (i < 0) throw new NotFoundException('Station not found');
    const clean = sanitizeStationInput(body, true);
    this.stations[i] = { ...this.stations[i], ...clean, id };
    return { ...this.stations[i] };
  }

  remove(id: string): Station {
    const i = this.stations.findIndex((s) => s.id === id);
    if (i < 0) throw new NotFoundException('Station not found');
    const [rec] = this.stations.splice(i, 1);
    return rec;
  }
}
