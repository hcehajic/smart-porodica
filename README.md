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
  lib/        tipovi, datumi, sloj podataka (trenutno localStorage s probnim podacima)
  ui/         kartice, 3D dugmad, avatari, zaglavlja, donji meni
public/icons  ikone aplikacije
```

## Status

- [x] Faza 1: osnova, PWA, dizajn i četiri ekrana s probnim podacima
- [ ] Faza 2: Firebase prijava, porodica i pozivnice
- [ ] Faza 3: kupovina uživo i offline
- [ ] Faza 4: dokumenti u bazi
- [ ] Faza 5: push obavijesti i dnevni podsjetnici
- [ ] Faza 6: objava na Vercel
