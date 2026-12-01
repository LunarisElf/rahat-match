// The backend is picked at build time (vite.config.js): `@backend` is api.mock.js by default,
// api.firebase.js with `--mode firebase`. Screens import only this file.
export * from '@backend';

// One Thai message for any failure. Our own errors (`e.ui`) already carry one; Firebase errors carry
// an English message and a code, so map the codes a student can actually hit.
export const errText = (e, fallback = 'ทำไม่สำเร็จ ลองใหม่') => {
  if (e?.ui) return e.message;
  const c = String(e?.code || '').replace(/^firestore\//, '');
  if (c === 'resource-exhausted') return 'โควตาฟรีของวันนี้หมดแล้ว ระบบจะกลับมาใช้ได้ราวบ่ายสองถึงบ่ายสาม';
  if (c === 'permission-denied') return 'บัญชีนี้ทำแบบนี้ไม่ได้ ลองรีเฟรชหน้า หรือออกแล้วเข้าสู่ระบบใหม่';
  if (c === 'unavailable' || c === 'deadline-exceeded' || c === 'auth/network-request-failed' || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'เชื่อมต่อไม่ได้ ตรวจอินเทอร์เน็ตแล้วลองใหม่';
  if (c === 'aborted') return 'มีคนแก้ข้อมูลพร้อมกัน ลองใหม่อีกครั้ง';
  return fallback;
};
