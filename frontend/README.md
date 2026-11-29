# QRacker Frontend

Vite + React 19 + React Router + Tailwind CSS 3.

```bash
npm install
cp .env.example .env     # VITE_API_URL must point at the backend (default http://localhost:5000)
npm run dev              # http://localhost:5173
```

The backend's `FRONTEND_URL` must match the address you open (http://localhost:5173 in development).

Camera scanning only works on `localhost` or HTTPS. On a phone, test it from your deployed Railway URL;
the "paste the code" box on the Scan page works everywhere.
