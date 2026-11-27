import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';
import { MatchRecord } from '../engine/types';

const STORAGE_KEY = '@502_match_history_v1';
const COLLECTION_NAME = 'matchHistory';
const MAX_LOCAL_RECORDS = 100;

async function readLocalRecords(): Promise<MatchRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as MatchRecord[]) : [];
  } catch {
    return [];
  }
}

async function writeLocalRecords(records: MatchRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(records.slice(0, MAX_LOCAL_RECORDS))
    );
  } catch {
    // Non-fatal: local cache failure should never interrupt gameplay
  }
}

/**
 * Persists a finished match to AsyncStorage immediately, and to Firebase Firestore
 * when Firebase environment variables are configured.
 */
export async function saveMatchRecord(
  record: MatchRecord
): Promise<{ savedToCloud: boolean; error?: string }> {
  const existing = await readLocalRecords();
  const localRecord: MatchRecord = { ...record, source: 'local' };
  const deduped = [localRecord, ...existing.filter((r) => r.id !== record.id)];
  await writeLocalRecords(deduped);

  if (!isFirebaseConfigured() || !db) {
    return { savedToCloud: false };
  }

  try {
    await addDoc(collection(db, COLLECTION_NAME), {
      ...record,
      serverSavedAt: serverTimestamp(),
    });
    return { savedToCloud: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Firestore write failed';
    return { savedToCloud: false, error: message };
  }
}

/**
 * Fetches match history from Firebase Firestore when configured, falling back gracefully
 * to AsyncStorage if unconfigured or offline.
 */
export async function fetchMatchHistory(): Promise<{
  records: MatchRecord[];
  source: 'cloud' | 'local';
  warning?: string;
}> {
  const localRecords = await readLocalRecords();

  if (!isFirebaseConfigured() || !db) {
    return {
      records: localRecords,
      source: 'local',
    };
  }

  try {
    const q = query(
      collection(db, COLLECTION_NAME),
      orderBy('createdAt', 'desc'),
      limit(50)
    );
    const snapshot = await getDocs(q);
    const cloudRecords: MatchRecord[] = snapshot.docs.map((doc) => {
      const data = doc.data() as Omit<MatchRecord, 'source'>;
      return {
        ...data,
        id: data.id || doc.id,
        source: 'cloud',
      };
    });

    // Merge any unsynced local matches so no played game is ever hidden
    const cloudIds = new Set(cloudRecords.map((r) => r.id));
    const merged = [
      ...cloudRecords,
      ...localRecords.filter((r) => !cloudIds.has(r.id)),
    ].sort((a, b) => b.createdAt - a.createdAt);

    await writeLocalRecords(merged);

    return {
      records: merged,
      source: 'cloud',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Firestore';
    return {
      records: localRecords,
      source: 'local',
      warning: message,
    };
  }
}

export async function clearLocalHistory(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage clear errors
  }
}
