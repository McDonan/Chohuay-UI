# ร้านโชห่วย UI

React + Vite PWA — ใช้บน tablet/มือถือทุก OS

## Setup

```bash
npm install

cp .env.example .env
# แก้ VITE_API_URL ให้ตรงกับ backend

npm run dev
# เปิดที่ http://localhost:5173
# tablet/มือถือในวงเดียวกัน เปิดที่ http://<IP เครื่อง>:5173
```

## โครงสร้างไฟล์

```
src/
├── main.jsx              # entry point
├── App.jsx               # router + auth guard
├── index.css             # global styles (Sarabun font, reset)
│
├── lib/
│   ├── api.js            # fetch wrapper ครอบทุก endpoint
│   └── auth.js           # save/get token, role, logout
│
├── components/
│   └── Layout.jsx        # topbar + bottom nav (ใช้ทุกหน้า)
│
└── pages/
    ├── LoginPage.jsx      # PIN numpad
    ├── HomePage.jsx       # dashboard + แจ้งเตือน
    ├── SalePage.jsx       # ขายสินค้า (หัวใจหลัก)
    ├── StockPage.jsx      # ดูสต๊อก + รับสินค้าเข้า
    ├── DebtPage.jsx       # หนี้ลูกค้า + รับชำระ
    ├── ReportsPage.jsx    # รายงานกำไร/สินค้าขายดี/สต๊อกต่ำ
    ├── ProductsPage.jsx   # จัดการสินค้า + bundle rules (owner)
    └── ServicesPage.jsx   # บันทึกโอนเงิน/เติมเงิน
```

## Role

| หน้า         | owner | staff |
|-------------|-------|-------|
| ขายสินค้า    | ✅   | ✅    |
| สต๊อก        | ✅   | ✅    |
| หนี้ลูกค้า   | ✅   | ✅    |
| โอน/เติมเงิน | ✅   | ✅    |
| รายงาน       | ✅   | ❌    |
| จัดการสินค้า | ✅   | ❌    |
| ติดหนี้ลูกค้า | ✅  | ❌    |

## ใช้บนมือถือแบบ PWA (ไม่ต้องลง app)

**iPhone/iPad:**
1. เปิด Safari → ไปที่ URL
2. กดปุ่ม Share → "Add to Home Screen"
3. กด Add → ได้ icon บน home screen เลย

**Android:**
1. เปิด Chrome → ไปที่ URL
2. กดเมนู 3 จุด → "Add to Home screen"
3. กด Add

## Build สำหรับ production

```bash
npm run build
# ได้ folder dist/ เอาไป deploy บน Netlify/Vercel ฟรี
```
