import { Platform } from 'react-native';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system/legacy';

export type AmbientSoundKey = 'womb' | 'pink' | 'brown' | 'rain' | 'ocean' | 'lullaby';

const SAMPLE_RATE = 22050;
const DURATION_SECONDS = 6;
const NUM_SAMPLES = SAMPLE_RATE * DURATION_SECONDS;
const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  const len = bytes.length;
  for (let i = 0; i < len; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < len ? bytes[i + 1] : 0;
    const b2 = i + 2 < len ? bytes[i + 2] : 0;
    const triplet = (b0 << 16) | (b1 << 8) | b2;
    out += BASE64_CHARS[(triplet >> 18) & 63];
    out += BASE64_CHARS[(triplet >> 12) & 63];
    out += i + 1 < len ? BASE64_CHARS[(triplet >> 6) & 63] : '=';
    out += i + 2 < len ? BASE64_CHARS[triplet & 63] : '=';
  }
  return out;
}

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

function createWavBase64(samples: Float32Array): string {
  const dataSize = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  // Seamless crossfade edges (1200 samples) so loops never click
  const fade = Math.min(1200, Math.floor(samples.length / 8));
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    const endIdx = samples.length - fade + i;
    const blended = samples[i] * t + samples[endIdx] * (1 - t);
    samples[i] = blended;
    samples[endIdx] = samples[endIdx] * (1 - t) + blended * t;
  }

  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }

  return bytesToBase64(new Uint8Array(buffer));
}

function makeRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return (state / 0xffffffff) * 2 - 1;
  };
}

function generateSamples(kind: AmbientSoundKey): Float32Array {
  const out = new Float32Array(NUM_SAMPLES);
  const rand = makeRng(kind.charCodeAt(0) * 997 + 1337);

  if (kind === 'womb') {
    let lp = 0;
    const beatPeriod = (60 / 62) * SAMPLE_RATE;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const white = rand();
      lp = lp * 0.965 + white * 0.035;
      const t = i % beatPeriod;
      const phase = t / SAMPLE_RATE;
      const lub = Math.exp(-Math.pow((phase - 0.08) / 0.045, 2));
      const dub = 0.62 * Math.exp(-Math.pow((phase - 0.28) / 0.038, 2));
      const pulse = (lub + dub) * Math.sin(2 * Math.PI * 52 * phase) * 0.55;
      const whoosh = lp * 3.1 * (0.65 + 0.35 * Math.sin((2 * Math.PI * i) / (SAMPLE_RATE * 3)));
      out[i] = Math.max(-0.92, Math.min(0.92, whoosh + pulse));
    }
    return out;
  }

  if (kind === 'pink') {
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const w = rand();
      b0 = 0.997 * b0 + w * 0.029;
      b1 = 0.985 * b1 + w * 0.032;
      b2 = 0.950 * b2 + w * 0.048;
      out[i] = (b0 + b1 + b2 + w * 0.03) * 0.72;
    }
    return out;
  }

  if (kind === 'brown') {
    let last = 0;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const w = rand();
      last = (last + 0.02 * w) / 1.02;
      out[i] = last * 2.4;
    }
    return out;
  }

  if (kind === 'rain') {
    let lp = 0;
    let lp2 = 0;
    let drop = 0;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const w = rand();
      lp = lp * 0.84 + w * 0.16;
      lp2 = lp2 * 0.95 + lp * 0.05;
      if (rand() > 0.9985) {
        drop = 0.25;
      }
      drop *= 0.992;
      out[i] = (lp * 0.65 + lp2 * 0.7 + drop * w) * 0.55;
    }
    return out;
  }

  if (kind === 'ocean') {
    let lp = 0;
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const w = rand();
      lp = lp * 0.93 + w * 0.07;
      const swell = 0.35 + 0.65 * Math.pow(0.5 + 0.5 * Math.sin((2 * Math.PI * i) / NUM_SAMPLES - Math.PI / 2), 1.6);
      out[i] = lp * swell * 2.2;
    }
    return out;
  }

  // Gentle music-box pentatonic Turkish lullaby mood
  const notes = [261.63, 293.66, 329.63, 392.0, 329.63, 293.66, 392.0, 329.63];
  const noteLen = NUM_SAMPLES / notes.length;
  for (let i = 0; i < NUM_SAMPLES; i++) {
    const idx = Math.min(notes.length - 1, Math.floor(i / noteLen));
    const localI = i - idx * noteLen;
    const t = localI / SAMPLE_RATE;
    const freq = notes[idx];
    const attack = Math.min(1, t / 0.025);
    const decay = Math.exp(-t * 2.6);
    const body = Math.sin(2 * Math.PI * freq * t) * 0.55 + Math.sin(2 * Math.PI * freq * 2 * t) * 0.14;
    const drone = Math.sin(2 * Math.PI * 130.81 * (i / SAMPLE_RATE)) * 0.06;
    out[i] = (body * attack * decay + drone) * 0.55;
  }
  return out;
}

class AmbientAudioEngine {
  private sound: Audio.Sound | null = null;
  private currentKey: AmbientSoundKey | null = null;
  private audioConfigured = false;
  private uriCache: Partial<Record<AmbientSoundKey, string>> = {};

  private async configureAudio() {
    if (this.audioConfigured) return;
    try {
      await Audio.setAudioModeAsync({
        playsInSilentModeIOS: true,
        staysActiveInBackground: false,
        shouldDuckAndroid: true,
      });
      this.audioConfigured = true;
    } catch {}
  }

  private async getSoundUri(key: AmbientSoundKey): Promise<string | null> {
    if (this.uriCache[key]) return this.uriCache[key]!;
    if (Platform.OS === 'web') return null;

    const dir = FileSystem.cacheDirectory;
    if (!dir) return null;
    const uri = `${dir}pusena_ambient_${key}_v1.wav`;

    try {
      const info = await FileSystem.getInfoAsync(uri);
      if (info.exists && (info as any).size > 1000) {
        this.uriCache[key] = uri;
        return uri;
      }
      const samples = generateSamples(key);
      const b64 = createWavBase64(samples);
      await FileSystem.writeAsStringAsync(uri, b64, {
        encoding: FileSystem.EncodingType.Base64,
      });
      this.uriCache[key] = uri;
      return uri;
    } catch {
      return null;
    }
  }

  async play(key: AmbientSoundKey): Promise<boolean> {
    await this.configureAudio();
    try {
      if (this.sound && this.currentKey === key) {
        await this.sound.playAsync();
        return true;
      }
      await this.stop();
      const uri = await this.getSoundUri(key);
      if (!uri) return false;
      const { sound } = await Audio.Sound.createAsync(
        { uri },
        { shouldPlay: true, isLooping: true, volume: 0.78 },
      );
      this.sound = sound;
      this.currentKey = key;
      return true;
    } catch {
      return false;
    }
  }

  async pause(): Promise<void> {
    try {
      if (this.sound) {
        await this.sound.pauseAsync();
      }
    } catch {}
  }

  async stop(): Promise<void> {
    try {
      if (this.sound) {
        const s = this.sound;
        this.sound = null;
        this.currentKey = null;
        await s.stopAsync().catch(() => {});
        await s.unloadAsync().catch(() => {});
      }
    } catch {}
  }
}

export const ambientAudio = new AmbientAudioEngine();
