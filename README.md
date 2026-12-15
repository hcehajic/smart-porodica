# Smart porodica

Porodična web aplikacija (PWA): dokumenti i rokovi isteka, zajednički spisak za kupovinu po trgovinama i članovi porodice. Instalira se na telefon s početnog ekrana i šalje obavijesti.

- Tehnička specifikacija: https://claude.ai/artifact/Sfmuar6mjiSnd62YyRspXA
- UI prijedlog: https://claude.ai/artifact/L19YGLEPsk37tdqcQqWkdM

## Pokretanje

Treba Node.js 20 ili noviji.

```bash
npm install
npm run dev       # razvoj na http://localhost:5173
npm run build     # produkcijski build u dist/
npm run preview   # proba builda, uključujući service worker
```

## Tehnologije

React + TypeScript + Vite, vite-plugin-pwa, Tailwind CSS, Motion. Backend (faza 2): Firebase Spark (Firestore, Authentication, Cloud Messaging) i Vercel (hosting, `/api` funkcije, dnevni cron). Sve je na besplatnim planovima.

## Struktura

```
src/
  app/        rute, baner za instalaciju, obavijest o novoj verziji
  features/   home, documents, shopping, family
  lib/        Firebase, prijava, podaci (Firestore ili probni), push
  ui/         kartice, 3D dugmad, avatari, zaglavlja, donji meni
  sw.ts       service worker: offline keš i push obavijesti
api/          Vercel funkcije: join-family, notify-item, cron-reminders
server/       zajednički kod za funkcije (Firebase Admin)
firestore.rules  pravila pristupa bazi
public/icons  ikone aplikacije
```

## Status

- [x] Faza 1: osnova, PWA, dizajn i četiri ekrana
- [x] Faza 2: Firebase prijava, porodica, pozivnice, pravila baze
- [x] Faza 3: kupovina uživo i offline
- [x] Faza 4: dokumenti u bazi
- [x] Faza 5: push obavijesti, Vercel funkcije, dnevni podsjetnici
- [ ] Faza 6: objava na Vercel i proba na telefonima (vidi [SETUP.md](SETUP.md))

Bez Firebase ključeva u `.env` aplikacija radi u probnom načinu s lokalnim podacima.
