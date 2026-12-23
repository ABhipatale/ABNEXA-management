# Abnexa ServiceHub – Frontend (React + Vite + Tailwind)

## Run locally
    npm install
    npm run dev        # proxies /api to http://localhost:8000 (Laravel)

## Build for production
    cp .env.example .env     # set VITE_API_URL if the API is on another domain
    npm run build            # output in dist/

## Deploy
Upload the CONTENTS of `dist/` to your web root (e.g. public_html). `.htaccess` is included for Apache.
Same domain: have your server route `/api` and `/storage` to the Laravel `public/` folder.
Other domain: build with VITE_API_URL=https://api.yourdomain.com/api and allow that origin via CORS in Laravel.
Login: admin@abnexa.test / password (demo data).
