# ตั้งค่า Firebase จริง (แผนฟรี Spark)

ใช้โปรเจกต์เดิม `rahut-match` ได้เลย ไม่ต้องผูกบัตร ทำตามลำดับนี้

> **สำคัญ:** พอ deploy rules ใหม่ (ขั้น 4) เว็บเก่าบน GitHub Pages จะใช้ไม่ได้ทันที เพราะ rules ใหม่ปิดเอกสารเก่า
> ให้ทำขั้น 4 กับขั้น 9 (เอาเว็บใหม่ขึ้น) ในวันเดียวกัน

## 1. เปิดระบบล็อกอิน
Firebase Console → **Authentication** → Sign-in method → เปิด **Google** (ใส่อีเมลติดต่อของโปรเจกต์ แล้ว Save)
แล้วปิด **Email/Password** ถ้าเคยเปิดไว้ (ระบบใหม่ไม่ใช้ PIN แล้ว)

Authentication → **Settings → Authorized domains** → เพิ่มโดเมนเว็บ เช่น `lunariself.github.io`
(ไม่เพิ่ม ปุ่ม Google จะขึ้นว่าโดเมนนี้ยังไม่ได้เพิ่มใน Firebase)

**อยากให้ใช้ได้เฉพาะบัญชีโรงเรียน (ไม่บังคับ):** ใส่ `VITE_SCHOOL_DOMAIN=โดเมนโรงเรียน` ใน `.env.firebase`
แล้วใน `firestore.rules` แก้ฟังก์ชัน `schoolAccount()` ตามคอมเมนต์ (หน้าเว็บกันไว้ชั้นหนึ่ง rules กันจริงอีกชั้น)

## 2. ใส่ค่า config
คัดลอก `.env.example` เป็น `.env.firebase` แล้วกรอกค่าจาก
Project settings → General → Your apps → Web app
(ค่าพวกนี้เป็นของสาธารณะ ไม่ใช่รหัสลับ)

## 3. ติดตั้งและล็อกอิน Firebase CLI
```
npm install
npx firebase-tools@14 login
```

## 4. Deploy rules
```
npm run deploy:rules
```
เช็คว่าได้ผลจริง: Console → Firestore → **Rules** → Rules Playground
- จำลองแบบไม่ล็อกอิน (Unauthenticated) อ่าน `matches/abc` → ต้องได้ **Denied**
- อ่าน `state/main` → ได้ Allowed (ข้อมูลนี้เปิดให้ทุกคนอ่านอยู่แล้ว)

## 5. ตั้งแอดมิน (เฉพาะ Gmail ที่อยู่ในรายชื่อ)
Firestore → **Start collection** ชื่อ `admins` → **Document ID = อีเมล Gmail ของแอดมิน** (ตัวพิมพ์เล็กทั้งหมด เช่น `lunariself@gmail.com`)
→ ใส่ field อะไรก็ได้ เช่น `role` = `admin` → Save

- เพิ่มแอดมินอีกคน: Add document ในคอลเลกชันเดิม ใช้อีเมลของคนนั้นเป็น ID
- เอาสิทธิ์ออก: ลบเอกสารนั้น
- Gmail ที่ไม่อยู่ในรายชื่อจะเข้าแผงแอดมินไม่ได้ และเรียก API เองก็ไม่ได้ (rules เช็คอีเมลที่ Google ยืนยันแล้ว)
- ไม่มีใครดูรายชื่อแอดมินได้ แต่ละคนเช็คได้แค่อีเมลตัวเอง และไม่มีใครเพิ่มตัวเองจากหน้าเว็บได้

## 6. เปิดระบบครั้งแรก
รันเว็บ (`npm run dev:fb`) → กด **แอดมิน** → ล็อกอิน
แอปจะสร้าง `state/main` กับ `directory/seniors` ให้เอง หลังจากนั้นนักเรียนลงทะเบียนได้

## 6.5 เอาข้อมูลเก่ามาเก็บในประวัติ (ทำก่อน publish rules ใหม่)
ข้อมูลเก่า (เอกสาร `rahut-match/data`) จะถูก rules ใหม่ปิดทันที เลยต้องดึงออกมาก่อน ลำดับที่ปลอดภัย:
1. เปิดเว็บใหม่ขึ้นก่อน (merge PR) แต่**ยังไม่ publish rules ใหม่** และยังไม่ใส่ secret `FIREBASE_SERVICE_ACCOUNT`
   (ไม่งั้น workflow `rules.yml` จะ deploy rules ใหม่ให้เอง)
2. เปิด `https://<เว็บของคุณ>/export-old.html` → กด **ดึงข้อมูลเก่า** → กด **คัดลอก**
   หน้านี้ได้เฉพาะ **ชื่อพี่ → ชื่อน้อง** ไม่มี PIN hash ไม่มีข้อความ
3. ทำข้อ 1–5 ด้านบนให้ครบ (Google, rules, admins) แล้ว publish rules
4. เข้า **แอดมิน** → ล่างสุด **นำเข้าประวัติจากเว็บเก่า** → ใส่ปี (พ.ศ.) ที่ข้อมูลเก่าเป็น → วาง → นำเข้า
   ถ้ายังไม่มีใครลงทะเบียนและปีที่เปิดรับไม่ใหม่กว่าปีที่นำเข้า ระบบจะขยับปีที่เปิดรับเป็นปีถัดไปให้เอง
   (เช่น นำเข้าเป็น 2569 → เว็บเปิดรับปี 2570)

ข้อมูลเก่าเป็นของปีที่จบแล้ว จึงนำเข้าได้แค่ประวัติ บัญชีและ PIN เก่าย้ายมาไม่ได้ ทุกคนเข้าด้วย Google แล้วลงทะเบียนใหม่

## 7. ลบข้อมูลเก่า
Firestore → collection `rahut-match` → ลบเอกสาร `data`
(rules ใหม่ปิดไว้แล้ว แต่ลบทิ้งดีกว่า เพราะมี PIN hash และคู่ของปีเก่าอยู่ข้างใน)
บัญชี Email/Password เก่าใน Authentication → Users ลบทิ้งได้ทั้งหมด

## 8. เปิด App Check (กันสคริปต์ที่เอา config ไปใช้นอกเว็บ)
1. Console → **App Check** → Apps → ลงทะเบียน web app ด้วย **reCAPTCHA v3** (สร้าง site key ที่ google.com/recaptcha)
2. ใส่ `VITE_RECAPTCHA_SITE_KEY` ใน `.env.firebase` แล้ว build ใหม่
3. ดูหน้า App Check → Metrics ราว 1–2 วันให้เห็นว่า request จากเว็บจริงผ่าน
4. กด **Enforce** ที่ Cloud Firestore (และ Authentication ถ้ามีให้เลือก)

## 9. เอาเว็บขึ้น
**ทางเลือก A — Firebase Hosting (ฟรีบน Spark):**
```
npm run deploy:site
```
**ทางเลือก B — GitHub Pages (เหมือนเดิม):**
ใช้ `.github/workflows/pages.yml` ที่ให้มา แล้วไปที่ repo → Settings → Secrets and variables → Actions → **Variables**
เพิ่มตัวแปร `VITE_FB_API_KEY`, `VITE_FB_AUTH_DOMAIN`, `VITE_FB_PROJECT_ID`, `VITE_FB_STORAGE_BUCKET`,
`VITE_FB_MESSAGING_SENDER_ID`, `VITE_FB_APP_ID`, `VITE_RECAPTCHA_SITE_KEY`
(ใส่ใน Variables ได้ เพราะไม่ใช่ความลับ) push ขึ้น main แล้ว workflow จะ build ให้

ถ้าใช้ App Check ต้องเพิ่มโดเมนเว็บ (เช่น `lunariself.github.io`) ในการตั้งค่า reCAPTCHA site key ด้วย

## งานประจำ
- **ลบนักเรียน:** กดลบในแผงแอดมิน คนนั้นลงทะเบียนใหม่ได้ด้วยบัญชี Google เดิม (ก่อนสุ่มคู่)
- **ลงผิดบทบาทหรือชื่อ:** ลบตามข้อบนแล้วให้ลงใหม่
- ไม่มีรหัสให้ลืมแล้ว ใครเข้า Google ได้ก็เข้าเว็บได้

## ทดสอบ rules ในเครื่องตัวเอง
ต้องมี Java ติดตั้งไว้ แล้วรัน
```
npm run test:rules
```
จะเปิด Firestore emulator แล้วลองอ่าน/เขียนแบบที่สคริปต์ของน้องจะทำ ทุกข้อต้องผ่าน

## สลับโหมด
| คำสั่ง | ใช้อะไร |
|---|---|
| `npm run dev` / `npm run build` | ข้อมูลจำลองในเครื่อง (เว็บตัวอย่าง) |
| `npm run dev:fb` / `npm run build:fb` | Firebase จริง |
| `npm run emulators` + `npm run dev:emu` | Firebase emulator ในเครื่อง |

## Each new school year

1. After reveal day, the admin dashboard shows **บันทึกลงประวัติ**. It saves this year's pairs to `history/{year}`.
2. Then press **เริ่มปี {next}**. It clears this year's students, pairs, hints and guesses, and keeps the history. Students sign in with the same Google account and register again; last year's nicknames are free to use again.
3. The **ประวัติ** page lists every saved year. Searching a name shows its สายรหัส: the senior's senior up the chain, and juniors in later years down it.

Notes:
- Lineage links people by nickname. If two people in different years share a nickname, their lines join. Use distinct names (for example "ฟอร์ด ม.5").
