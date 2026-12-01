# คู่รหัส Sci-Math WK 2569

เว็บจับคู่พี่รหัส–น้องรหัส: เข้าด้วย Google ลงทะเบียน แอดมินสุ่มคู่ พี่ส่งคำใบ้ น้องเดา แล้วเฉลยวันเดียวกัน
React + Vite บน Firebase แผนฟรี (Spark)

```
npm install
npm run dev        # โหมดตัวอย่าง: ข้อมูลจำลองในเครื่อง ไม่ต้องมี Firebase
npm run dev:fb     # Firebase จริง (ตั้งค่าตาม SETUP.md ก่อน)
```

- **ตั้งค่า Firebase:** `SETUP.md`
- **ความปลอดภัย:** `SECURITY.md` (ทำไมน้องอ่านชื่อพี่ไม่ได้ แม้ถือ config)
- **rules:** `firestore.rules`

## โหมดตัวอย่าง
ลิงก์ดูหน้าต่างๆ หลังสุ่ม (อยู่ที่ท้ายหน้าแรกด้วย): `#demo-senior`, `#demo-junior`, `#demo-alone`, `#demo-admin`
ในโหมดตัวอย่าง ปุ่ม Google จะใช้บัญชีจำลองของเครื่องนั้น

## โครงโค้ด
| ไฟล์ | ทำอะไร |
|---|---|
| `src/App.jsx` | หน้าจอทั้งหมด (หน้าแรก, ลงทะเบียน, หน้าของฉัน) |
| `src/admin.jsx` | แผงแอดมิน |
| `src/api.js` | ทางเข้าเดียวของข้อมูล — เลือก backend ตอน build |
| `src/api.mock.js` | backend จำลอง (localStorage) |
| `src/api.firebase.js` | backend Firebase จริง |
| `src/firebase.js` | เริ่ม Firebase, App Check, emulator |
| `src/fun.jsx` `src/motion.jsx` `src/lines.jsx` | ซอง, การเดา, การสุ่ม, ข้อความเคลื่อนไหว, เส้นลายขาว |
| `src/trap.js` | กับดัก rickroll สำหรับคนเปิด DevTools (ไม่ใช่ security) |

## ทดสอบ
```
npm run build && npx vite preview --port 4173 &   then   npm run test:mock
npm run build:fbtest && npx vite preview --mode fbtest --outDir dist-fbtest --port 4174 &   then   npm run test:fb
npm run test:rules   # rules ตัวจริงบน Firestore emulator (ต้องมี Java)
```
`test:fb` รัน Firebase build กับตัวจำลองที่บังคับสิทธิ์ตาม rules ชุดเดียวกัน เพื่อเช็คว่าแอปไม่เคยอ่าน/เขียนเกินสิทธิ์
