# Winnie's Kitchen (MERN)
Setup:
1. `cd server && cp .env.example .env` (set your MongoDB Atlas URI, JWT secret, and a unique `ADMIN_PASSWORD` of at least 12 characters) → `npm i` → `npm run seed` → `npm run dev` (port 5000)
2. `cd client && cp .env.example .env` (set your bank transfer details in the `VITE_TRANSFER_*` values to enable bank transfer) → `npm i` → `npm run dev`
Admin login after seeding: `admin@winnieskitchen.com` and the password set as `ADMIN_PASSWORD` → open `/admin`
Deploy: client on Vercel (set VITE_API_URL), server on Render (set env vars), DB on MongoDB Atlas.
