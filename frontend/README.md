# Paperleaf frontend

React 19, TypeScript, Vite, Tailwind 4 and MUI. Talks to the Paperleaf API in `../api`.

```bash
cp .env.example .env     # VITE_API_BASE_URL, defaults to http://localhost:8001
npm install
npm run dev              # http://localhost:5173
npm run build
```

Needs Node 22 or newer. Icons come from Tabler, Phosphor and Font Awesome, all vendored under `public/assets/vendor`. Book and magazine covers in `public/covers` are generated SVGs.
