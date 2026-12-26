// Wzory kombinezonow: jeden wybor, kazdy z innym rysunkiem, Serowina jest zwyklym wzorem, a rywale z jednego kraju ubieraja sie tak samo.
import assert from 'node:assert/strict';
import test from 'node:test';
import { STROJE, ktoryStroj, strojKraju, strojOf } from '../src/game/kombinezony.js';

test('wzorow jest dosc, id i rysunki sie nie powtarzaja', () => { assert.ok(STROJE.length >= 10); for (const k of ['id', 'name', 'draw']) assert.equal(new Set(STROJE.map((m) => m[k])).size, STROJE.length); assert.ok(STROJE.every((m) => /^[a-z]{2,20}$/.test(m.id))); });
test('nieznany wzor to gladki, a numer zgadza sie z kolejnoscia', () => { assert.equal(strojOf('nie-ma').id, 'gladki'); assert.equal(ktoryStroj('nie-ma'), 0); STROJE.forEach((m, i) => assert.equal(ktoryStroj(m.id), i)); });
test('druzyna ma jeden wzor, druzyny maja rozne, a wzor sponsora nosi tylko gracz', () => { const list = ['POL', 'GER', 'NOR', 'AUT', 'SLO', 'JPN', 'FIN', 'SUI', 'CZE', 'USA'].map((c) => strojKraju(c).id); assert.equal(strojKraju('POL').id, list[0]); assert.ok(new Set(list).size >= 4, list.join()); assert.ok(!list.includes('serowina')); });
