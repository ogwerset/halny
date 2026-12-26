// Film z powtorki: obraz gry i podpisy (podpisy.js) skladaja sie na osobnym plotnie, a przegladarka nagrywa je razem z dzwiekiem do pliku.
// Zegary gry sa w HTML, wiec nagranie samego plotna gry by ich nie mialo. Chrome i Safari zapisuja mp4, Firefox webm.
import { captions } from './podpisy.js';

const KINDS = [['video/mp4;codecs=avc1.64002A,mp4a.40.2', 'mp4'], ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'mp4'], ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'mp4'], ['video/mp4', 'mp4'], ['video/webm;codecs=vp9,opus', 'webm'], ['video/webm;codecs=vp8,opus', 'webm'], ['video/webm', 'webm']];
const LONG = [1280, 1920], AREA = 1920 * 1080, BITS = 6.5; // px dluzszego boku, najwiekszy obraz, jaki bierze kodek, i bity na piksel na sekunde
/** Najlepszy format, ktory umie ta przegladarka. can: MediaRecorder.isTypeSupported. mp4 idzie pierwszy, bo otwiera go kazdy telefon i komunikator. */
export const kindOf = (can) => KINDS.find(([type]) => can(type)) ?? null;
/** Rozmiar filmu dla obrazu w x h: proporcje okna, parzyste boki. */
export function sizeOf(w, h) {
  const long = Math.max(w, h), k = Math.min(Math.max(LONG[0], Math.min(LONG[1], long)) / long, Math.sqrt(AREA / (w * h))), even = (v) => 2 * Math.floor((v * k + 0.01) / 2);
  return [even(w), even(h)];
}
const plain = (s) => s.replace(/[łŁ]/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const fileName = (it, hill, ext) => `halny-${plain(hill.name)}-${it.distance.toFixed(1).replace('.', '-')}m-${plain(it.name) || 'skok'}.${ext}`;

/** Przegladarki nagrywaja webm bez dlugosci, wiec odtwarzacz nie wie, ile trwa film, i nie da sie go przewijac. Dopisuje ja do naglowka. */
export function withLength(bytes, ms) {
  const top = Math.min(bytes.length - 12, 4096); let at = 0; while (at < top && !(bytes[at] === 0x15 && bytes[at + 1] === 0x49 && bytes[at + 2] === 0xa9 && bytes[at + 3] === 0x66)) at++;
  if (at >= top) return bytes;
  const from = at + 4, wide = Math.clz32(bytes[from]) - 23, body = from + wide; let size = bytes[from] & (0xff >> wide); for (let i = 1; i < wide; i++) size = size * 256 + bytes[from + i];
  if (wide > 8 || body + size > bytes.length) return bytes;
  let scale = 1e6; const put = (n, v) => { const out = new Uint8Array(n); new DataView(out.buffer).setFloat64(n - 8, v); return out; };
  for (let i = body; i < body + size;) { // pola naglowka: numer, dlugosc, tresc
    const id = Math.clz32(bytes[i]) - 23, name = bytes.slice(i, i + id).reduce((v, b) => v * 256 + b, 0), n = Math.clz32(bytes[i + id]) - 23; let long = bytes[i + id] & (0xff >> n); for (let k = 1; k < n; k++) long = long * 256 + bytes[i + id + k];
    const data = i + id + n; if (name === 0x4489) return bytes; // dlugosc juz jest
    if (name === 0x2ad7b1) scale = bytes.slice(data, data + long).reduce((v, b) => v * 256 + b, 0); i = data + long;
  }
  const length = put(11, (ms * 1e6) / scale); length.set([0x44, 0x89, 0x88]);
  const total = size + 11, head = new Uint8Array(8); head[0] = 1; for (let i = 7, v = total; i > 0; i--, v = Math.floor(v / 256)) head[i] = v % 256;
  const out = new Uint8Array(bytes.length + 11 + 8 - wide); out.set(bytes.subarray(0, from)); out.set(head, from); out.set(bytes.subarray(body, body + size), from + 8); out.set(length, from + 8 + size); out.set(bytes.subarray(body + size), from + 8 + total);
  return out;
}

/** source: plotno gry, sound(): strumien dzwieku albo null. */
export function createFilm({ source, sound = () => null }) {
  const Recorder = globalThis.MediaRecorder, kind = Recorder && 'captureStream' in HTMLCanvasElement.prototype ? kindOf((t) => Recorder.isTypeSupported(t)) : null;
  let now = null; // trwajace nagranie
  return {
    /** Czy ta przegladarka umie nagrac film i w jakim formacie. */
    get kind() { return kind?.[1] ?? null; }, get on() { return !!now; },
    /** it: skok z skoki.js, hill: skocznia, lip: m/s na progu. */
    start(it, hill, lip) {
      const canvas = document.createElement('canvas'); [canvas.width, canvas.height] = sizeOf(source.width, source.height);
      const g = canvas.getContext('2d', { alpha: false }), stream = canvas.captureStream(60), heard = sound(); heard?.getAudioTracks().forEach((t) => stream.addTrack(t));
      const rec = new Recorder(stream, { mimeType: kind[0], videoBitsPerSecond: Math.round(canvas.width * canvas.height * BITS), audioBitsPerSecond: 160000 }), parts = [];
      rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      now = { it, hill, lip, canvas, g, rec, parts, from: 0, speed: 0 };
    },
    /** Wolane zaraz po narysowaniu klatki gry: pozniej plotno WebGL jest juz puste. last: skok sie skonczyl, wiec dochodza punkty. */
    draw(frame, last) {
      if (!now) return; const { g, canvas, it, hill, lip, rec } = now;
      g.drawImage(source, 0, 0, canvas.width, canvas.height); captions(g, canvas.width, canvas.height, it, hill, frame, { last, lip });
      if (rec.state === 'inactive') { rec.start(); now.from = performance.now(); } // dopiero z pierwszym obrazem, zeby film nie zaczynal sie czarna klatka
    },
    /** Koniec nagrania. -> { blob, name } */
    async stop() {
      const { rec, parts, it, hill, from } = now, long = performance.now() - from; now = null; if (rec.state === 'inactive') return null;
      await new Promise((done, bad) => { rec.onstop = done; rec.onerror = (e) => bad(e.error ?? e); rec.stop(); }); rec.stream.getVideoTracks().forEach((t) => t.stop());
      let blob = new Blob(parts, { type: kind[0].split(';')[0] }); if (kind[1] === 'webm') blob = new Blob([withLength(new Uint8Array(await blob.arrayBuffer()), long)], { type: blob.type });
      return { blob, name: fileName(it, hill, kind[1]) };
    },
    drop() { const was = now; now = null; if (was && was.rec.state !== 'inactive') was.rec.stop(); was?.rec.stream.getVideoTracks().forEach((t) => t.stop()); },
  };
}

/** Plik na dysk gracza. */
export function download({ blob, name }) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
/** Telefon: okno udostepniania, z ktorego film idzie prosto do zdjec albo do komunikatora. null, gdy przegladarka tego nie ma. */
export function sharer({ blob, name }) {
  const files = [new File([blob], name, { type: blob.type })]; return navigator.canShare?.({ files }) ? () => navigator.share({ files }).catch(() => {}) : null;
}
