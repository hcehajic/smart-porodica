# Postavljanje (jednom, oko 20 minuta)

Sve je besplatno i ne traži karticu. Treba Firebase (baza, prijava, obavijesti) i Vercel (hosting).

## 1. Firebase projekat

1. Na <https://console.firebase.google.com> → **Add project** → naziv `smart-porodica`. Google Analytics nije potreban.
2. **Build → Authentication → Get started.** Uključi **Google** i **Email/Password**.
3. **Build → Firestore Database → Create database.** Lokacija `eur3 (europe-west)`, način **production**.
4. U Firestoreu otvori **Rules**, zalijepi cijeli sadržaj datoteke [`firestore.rules`](firestore.rules) i klikni **Publish**.
5. **Postavke projekta (zupčanik) → General → Your apps → Web (`</>`)**. Naziv `smart-porodica`, bez Firebase Hostinga. Kopiraj vrijednosti iz `firebaseConfig`.
6. **Postavke projekta → Cloud Messaging → Web configuration → Web Push certificates → Generate key pair.** Kopiraj ključ (to je `VITE_FIREBASE_VAPID_KEY`).
7. **Postavke projekta → Service accounts → Generate new private key.** Preuzme se JSON datoteka. Čuvaj je, ne stavljaj je u GitHub.

## 2. Vercel

1. Na <https://vercel.com> se prijavi GitHubom → **Add New → Project** → izaberi `smart-porodica` → **Import**.
2. Prije **Deploy** otvori **Environment Variables** i dodaj:

| Naziv | Vrijednost |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | `apiKey` iz koraka 1.5 |
| `VITE_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `VITE_FIREBASE_PROJECT_ID` | `projectId` |
| `VITE_FIREBASE_STORAGE_BUCKET` | `storageBucket` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | `messagingSenderId` |
| `VITE_FIREBASE_APP_ID` | `appId` |
| `VITE_FIREBASE_VAPID_KEY` | ključ iz koraka 1.6 |
| `FIREBASE_SERVICE_ACCOUNT` | cijeli sadržaj JSON datoteke iz koraka 1.7 |
| `CRON_SECRET` | bilo kakav dug nasumičan tekst (npr. 40 slova i brojeva) |
| `APP_URL` | adresa aplikacije, npr. `https://smart-porodica.vercel.app` |

3. **Deploy.** Za minutu-dvije dobiješ adresu tipa `smart-porodica.vercel.app`.
4. U Firebaseu: **Authentication → Settings → Authorized domains → Add domain** → upiši tu adresu (bez `https://`). Bez ovoga Google prijava ne radi.

## 3. Prvo korištenje

1. Otvori adresu na telefonu.
   - **iPhone:** Safari → Podijeli → **Dodaj na početni ekran**, pa otvori aplikaciju s početnog ekrana.
   - **Android:** dodirni **Instaliraj** kad se ponudi.
2. Prijavi se i napravi porodicu.
3. **Porodica → Obavijesti → Uključi.**
4. **Porodica → Napravi kod** i pošalji kod supruzi. Ona se prijavi na svom telefonu i upiše kod.

Dnevni podsjetnici za dokumente idu svaki dan između 8 i 9 sati ujutro (zimi; ljeti između 9 i 10).
