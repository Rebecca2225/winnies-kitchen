# Winnie's Kitchen (MERN)
Setup:
1. `cd server && cp .env.example .env` (set your MongoDB Atlas URI, JWT secret, and a unique `ADMIN_PASSWORD` of at least 12 characters) → `npm i` → `npm run seed` → `npm run dev` (port 5000)
2. `cd client && cp .env.example .env` (set your bank transfer details in the `VITE_TRANSFER_*` values to enable bank transfer) → `npm i` → `npm run dev`
Admin login after seeding: `admin@winnieskitchen.com` and the password set as `ADMIN_PASSWORD` → open `/admin`
Deploy: Import the repository into Vercel with the Root Directory set to `client`, and set `VITE_API_URL` to your backend URL; `vercel.json` builds and serves the client with SPA route rewrites. Deploy the server on Render with its environment variables, and use MongoDB Atlas for the database.
