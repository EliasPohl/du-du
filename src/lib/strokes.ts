import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { Platform } from 'react-native';

import { STROKE_FILES } from './stroke-files';
import { bucketOf, unpack, type CharStrokes } from './strokes-math';

type Bucket = Record<string, [string[], number[][]]>;
const buckets = new Map<number, Promise<Bucket>>();

/** Name in der App: Mit den Updates von Expo lautet die Adresse „file:///android_res/raw/name.json“, ohne sie nur „name“. */
const packedName = (uri: string) => uri.replace(/^.*\//, '').replace(/\.\w+$/, '');

/**
 * Android kopiert mitgelieferte Dateien vor dem Lesen aus der App in den Zwischenspeicher. Ohne freien Platz scheitert das, und bei
 * wenig Platz räumt Android dort auf. Dann liest die App die Datei ohne Umweg aus sich selbst (ADR 0011).
 */
async function readBucket(i: number): Promise<Bucket> {
  const asset = Asset.fromModule(STROKE_FILES[i]);
  if (Platform.OS === 'web') return (await fetch(asset.uri)).json();
  try {
    await asset.downloadAsync();
    return JSON.parse(await new File(asset.localUri ?? asset.uri).text());
  } catch (e) {
    if (Platform.OS !== 'android') throw e;
    return JSON.parse(await readAsStringAsync(packedName(asset.uri)));
  }
}

/** Strichdaten eines Zeichens, oder null, wenn es keine gibt. Liest nur die eine kleine Datei, einmal. */
export async function loadStrokes(char: string): Promise<CharStrokes | null> {
  const i = bucketOf(char);
  if (!buckets.has(i)) buckets.set(i, readBucket(i).catch((e) => { buckets.delete(i); throw e; }));
  const raw = (await buckets.get(i)!)[char];
  return raw ? unpack(raw) : null;
}
