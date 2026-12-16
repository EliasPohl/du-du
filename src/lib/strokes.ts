import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

import { STROKE_FILES } from './stroke-files';
import { bucketOf, unpack, type CharStrokes } from './strokes-math';

type Bucket = Record<string, [string[], number[][]]>;
const buckets = new Map<number, Promise<Bucket>>();

async function readBucket(i: number): Promise<Bucket> {
  const asset = Asset.fromModule(STROKE_FILES[i]);
  if (Platform.OS === 'web') return (await fetch(asset.uri)).json();
  await asset.downloadAsync();
  return JSON.parse(await new File(asset.localUri ?? asset.uri).text());
}

/** Strichdaten eines Zeichens, oder null, wenn es keine gibt. Liest nur die eine kleine Datei, einmal. */
export async function loadStrokes(char: string): Promise<CharStrokes | null> {
  const i = bucketOf(char);
  if (!buckets.has(i)) buckets.set(i, readBucket(i).catch((e) => { buckets.delete(i); throw e; }));
  const raw = (await buckets.get(i)!)[char];
  return raw ? unpack(raw) : null;
}
