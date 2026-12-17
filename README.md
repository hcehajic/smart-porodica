# Smart porodica

Porodična web aplikacija (PWA) s izgledom i funkcijama aplikacije Gnijezdo: Danas, kalendar s vožnjama, kupovina po spiskovima, porodica (dokumenti, vozila, članovi), djeca (njega bebe, rast, vrtić, škola), kućni zadaci s bodovima, računi, garancije, ljubimci, putovanja, hitna kartica i kontakti. Instalira se na telefon s početnog ekrana i šalje obavijesti.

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
  app/App.jsx      rute i redoslijed: prijava → porodica → aplikacija
  features/        ekrani (home, calendar, shopping, family, vehicle, kids, chores,
                   bills, warranties, pets, trips, emergency, more, settings, onboarding)
  lib/api.js       svi podaci: Firebase (Firestore + Auth) ili probni način
  lib/session.jsx  prijavljeni korisnik, porodica, članovi; useTable(tabela)
  lib/push.js      push obavijesti (Firebase Cloud Messaging)
  lib/demoBackend.js  probni podaci (bez ključeva ili s ?demo u adresi)
  ui/kit.jsx       ikone, kartice, donji meni, sheet, toast
  gnijezdo.css     izgled aplikacije
  features/onboarding/LoginPage.tsx  ekran prijave (Tailwind, isti kao ranije)
api/[action].js    Vercel funkcije: join-family, notify, push-members, sync-rules, cron-reminders
firestore.rules    pravila baze (server ih sam postavi preko /api/sync-rules)
```

Lokalna proba s Firebase emulatorom: `VITE_FIREBASE_EMULATOR=1` uz lažne ključeve.

## Status

- [x] Faza 1: osnova, PWA, dizajn i četiri ekrana
- [x] Faza 2: Firebase prijava, porodica, pozivnice, pravila baze
- [x] Faza 3: kupovina uživo i offline
- [x] Faza 4: dokumenti u bazi
- [x] Faza 5: push obavijesti, Vercel funkcije, dnevni podsjetnici
- [x] Faza 6: izgled i funkcije Gnijezda (prijava ostala ista)
- [ ] Faza 7: objava na Vercel i proba na telefonima (vidi [SETUP.md](SETUP.md))

Bez Firebase ključeva u `.env` aplikacija radi u probnom načinu s lokalnim podacima.
