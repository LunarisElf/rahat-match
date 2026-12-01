// node --test tests/oldimport.test.mjs : the old document's real shape becomes names-only pairs
import test from 'node:test'
import assert from 'node:assert/strict'
import { convertOld, parseOld, checkYear } from '../src/oldImport.js'

// shape written by the old index.html: matches go both ways, one junior is a string, several are an array
const old = {
  users: [
    { id: 's1', name: 'ฟอร์ด', role: 'senior', pinHash: 'abc', message: 'secret', hintsByJunior: { j1: ['x'] } },
    { id: 's2', name: 'มายด์', role: 'senior', pinHash: 'def' },
    { id: 's3', name: 'ไม่มีน้อง', role: 'senior' },
    { id: 'j1', name: 'ปอนด์', role: 'junior' }, { id: 'j2', name: 'มีน', role: 'junior' }, { id: 'j3', name: 'ใบเตย', role: 'junior' },
  ],
  matches: { s1: ['j1', 'j2'], s2: 'j3', j1: 's1', j2: 's1', j3: 's2' },
  randomizedAt: 1, registrationLocked: true,
}

test('old document → pairs by name, one-to-many and string partners both work', () => {
  assert.deepEqual(convertOld(old), [{ senior: 'ฟอร์ด', juniors: ['ปอนด์', 'มีน'] }, { senior: 'มายด์', juniors: ['ใบเตย'] }])
})
test('PIN hashes and messages never reach the output', () => {
  const out = JSON.stringify(parseOld(JSON.stringify(old)))
  assert.ok(!out.includes('abc') && !out.includes('def') && !out.includes('secret') && !out.includes('pinHash'))
})
test('the export page format and the raw document give the same pairs', () => {
  assert.deepEqual(parseOld(JSON.stringify({ pairs: convertOld(old) })).pairs, parseOld(JSON.stringify(old)).pairs)
})
test('bad input is refused with a message', () => {
  assert.throws(() => parseOld('nope'), /JSON/)
  assert.throws(() => parseOld('{"pairs":[]}'), /ไม่มีคู่/)
  assert.throws(() => parseOld('{"pairs":[{"senior":"","juniors":["a"]}]}'), /ชื่อพี่/)
  assert.throws(() => parseOld(JSON.stringify({ pairs: [{ senior: 'x'.repeat(31), juniors: ['a'] }] })), /ชื่อพี่/)
  assert.throws(() => parseOld('{"pairs":[{"senior":"a","juniors":[]}]}'), /ชื่อน้อง/)
  assert.throws(() => checkYear(25), /พ.ศ./)
})
