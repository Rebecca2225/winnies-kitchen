# Winnie's Kitchen (MERN)
Setup:
1. `cd server && cp .env.example .env` (set your MongoDB Atlas URI, JWT secret, and a unique `ADMIN_PASSWORD` of at least 12 characters) → `npm i` → `npm run seed` → `npm run dev` (port 5000)
2. `cd client && cp .env.example .env` (set your bank transfer details in the `VITE_TRANSFER_*` values to enable bank transfer) → `npm i` → `npm run dev`
Admin login after seeding: `admin@winnieskitchen.com` and the password set as `ADMIN_PASSWORD` → open `/admin`
Deploy: Create two Vercel projects from this repository: set the frontend Root Directory to `client` and the backend Root Directory to `server`. Vercel serves the Vite frontend with SPA route rewrites and detects the exported Express app as the backend. Set `VITE_API_URL` in the frontend project to the backend URL. Set `MONGO_URI`, `JWT_SECRET`, `ADMIN_PASSWORD`, and `CLIENT_URL` in the backend project, and use MongoDB Atlas for the database. Set `CLIENT_URL` to the exact frontend origin (without a trailing slash); multiple allowed frontend origins can be comma-separated. After deploying, check `https://<backend-domain>/api/health`; it should report `"database":"connected"`.
