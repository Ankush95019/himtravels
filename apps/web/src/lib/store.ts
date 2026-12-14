'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { BookingType, Location } from './data';
import type { FareQuote } from './pricing';

export interface SearchState {
  bookingType: BookingType;
  fromId: string;
  toId: string;
  pickupAt: string; // datetime-local value
  returnAt: string;
  passengers: number;
  luggage: number;
}

export interface TravellerDetails {
  name: string;
  phone: string;
  email: string;
  pickupAddress: string;
  dropAddress: string;
  specialRequests: string;
  flightNumber: string;
}

export interface BookingRecord {
  id: string;
  bookingNumber: string;
  status: 'CONFIRMED' | 'CANCELLED_BY_CUSTOMER' | 'COMPLETED' | 'DRIVER_ASSIGNED' | 'IN_TRIP' | string;
  createdAt: string;
  search: SearchState;
  from: Location;
  to: Location;
  vehicleName: string;
  vehicleCategorySlug: string;
  fare: FareQuote;
  traveller: TravellerDetails;
  paymentCollectionType: 'FULL' | 'PARTIAL_ADVANCE' | 'PAY_DRIVER';
  addOns: string[];
}

interface AppState {
  search: SearchState;
  selectedVehicleSlug: string | null;
  selectedFare: FareQuote | null;
  addOns: string[];
  traveller: TravellerDetails;
  bookings: BookingRecord[];
  setSearch: (patch: Partial<SearchState>) => void;
  setSelectedVehicle: (slug: string | null, fare: FareQuote | null) => void;
  setAddOns: (addOns: string[]) => void;
  setTraveller: (patch: Partial<TravellerDetails>) => void;
  addBooking: (booking: BookingRecord) => void;
  cancelBooking: (id: string) => void;
  updateBookingStatus: (id: string, status: string) => void;
  clearBookingFlow: () => void;
}

const defaultPickup = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  // format for datetime-local
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const defaultReturn = () => {
  const d = new Date();
  d.setDate(d.getDate() + 3);
  d.setHours(18, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const defaultSearch: SearchState = {
  bookingType: 'ONE_WAY',
  fromId: 'chd-city',
  toId: 'shimla',
  pickupAt: defaultPickup(),
  returnAt: defaultReturn(),
  passengers: 2,
  luggage: 2,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      search: defaultSearch,
      selectedVehicleSlug: null,
      selectedFare: null,
      addOns: [],
      traveller: {
        name: '',
        phone: '',
        email: '',
        pickupAddress: '',
        dropAddress: '',
        specialRequests: '',
        flightNumber: '',
      },
      bookings: [],
      setSearch: (patch) => set((s) => ({ search: { ...s.search, ...patch } })),
      setSelectedVehicle: (slug, fare) => set({ selectedVehicleSlug: slug, selectedFare: fare }),
      setAddOns: (addOns) => set({ addOns }),
      setTraveller: (patch) => set((s) => ({ traveller: { ...s.traveller, ...patch } })),
      addBooking: (booking) => set((s) => ({ bookings: [booking, ...s.bookings] })),
      cancelBooking: (id) =>
        set((s) => ({
          bookings: s.bookings.map((b) => (b.id === id ? { ...b, status: 'CANCELLED_BY_CUSTOMER' as const } : b)),
        })),
      clearBookingFlow: () => set({ selectedVehicleSlug: null, selectedFare: null, addOns: [] }),
      updateBookingStatus: (id, status) => set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, status } : b)) })),
    }),
    { name: 'giricab-demo', partialize: (s) => ({ bookings: s.bookings, traveller: { name: s.traveller.name, phone: s.traveller.phone, email: s.traveller.email } }) }
  )
);
