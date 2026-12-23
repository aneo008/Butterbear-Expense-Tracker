// v1.9.4: the steps around turning a trip on, shared by the form, Stats and the
// launch reminder, so each asks the same question before switching trips.
import { getMeta, setMeta } from '../db/queries';
import { useExpenseStore } from '../store/useExpenseStore';
import { Alert } from './dialog';

const START_ASKED_KEY = 'trip_start_asked'; // JSON string[] of trip ids already asked about
export const FINISH_ASKED_KEY = 'trip_finish_asked_on'; // YYYY-MM-DD

export function getStartAsked(): string[] {
  try {
    const ids = JSON.parse(getMeta(START_ASKED_KEY) || '[]');
    return Array.isArray(ids) ? ids : [];
  } catch {
    return [];
  }
}

/** Remember (or, when its dates move to the future, forget) that a trip's start was dealt with. */
export function markStartAsked(tripId: string, asked: boolean): void {
  const others = getStartAsked().filter(id => id !== tripId);
  setMeta(START_ASKED_KEY, JSON.stringify(asked ? [...others, tripId] : others));
}

/** Run `then` now, or after the user agrees to switch away from the trip that is on. */
export function confirmSwitch(name: string, tripId: string | null, then: () => void): void {
  const on = useExpenseStore.getState().trips.find(t => t.status === 'on' && t.id !== tripId);
  if (!on) { then(); return; }
  Alert.alert(`Switch to ${name}?`, `${on.name} is on now. Only one trip can be on at a time.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: `Switch to ${name}`, onPress: then },
  ]);
}

/** Turn a saved trip on. Callers confirm a switch first. */
export function turnOnTrip(tripId: string): void {
  // The trip being left counts as dealt with too, or the reminder would offer it straight back.
  const left = useExpenseStore.getState().trips.find(t => t.status === 'on' && t.id !== tripId);
  if (left) markStartAsked(left.id, true);
  markStartAsked(tripId, true);
  useExpenseStore.getState().setTripStatus(tripId, 'on');
}
