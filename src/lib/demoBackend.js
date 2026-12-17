export function isDemoRequested() {
  try {
    return new URLSearchParams(location.search).has('demo') || localStorage.getItem('gnijezdo-demo') === '1';
  } catch {
    return false;
  }
}

export const DEMO_KEY = 'gnijezdo-demo-db-v2';

export const newId = () => crypto.randomUUID();

export const nowIso = () => new Date().toISOString();

export function dayOffset(e) {
  let date = new Date();
  date.setDate(date.getDate() + e);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function dayTimeOffset(e, t, n = 0) {
  let date = new Date();
  date.setDate(date.getDate() + e);
  date.setHours(t, n, 0, 0);
  return date.toISOString();
}

export const DEMO_USER = {
  id: 'demo-user-lejla',
  email: 'lejla@primjer.ba',
};

export function seedDemoDb() {
  let e = 'demo-family';
  let t = {
    family_id: e,
    created_at: nowIso(),
  };
  let n = (id_1, n, r, role, a = {}) => ({
    ...t,
    id: id_1,
    user_id: null,
    name: n,
    color: r,
    role,
    birth_date: null,
    blood_type: null,
    allergies: null,
    medical_note: null,
    phone: null,
    ...a,
  });
  let members = [
    n('m-lejla', 'Lejla', '#C2337A', 'admin', {
      user_id: DEMO_USER.id,
      birth_date: '1990-09-03',
      blood_type: 'A−',
      allergies: 'Nema poznatih',
      phone: '061 000 000',
    }),
    n('m-amar', 'Amar', '#1F63C6', 'member', {
      user_id: 'demo-user-amar',
      birth_date: '1988-04-12',
      blood_type: 'B+',
      allergies: 'Penicilin',
      phone: '062 000 000',
    }),
    n('m-hana', 'Hana', '#B45309', 'child', {
      birth_date: '2019-05-21',
      blood_type: 'A+',
      allergies: 'Kikiriki',
      medical_note: 'Pedijatar: dr. [IME]',
    }),
    n('m-dino', 'Dino', '#0F7F6C', 'child', {
      birth_date: '2025-10-08',
      blood_type: '0+',
      allergies: 'Nema poznatih',
    }),
  ];
  let i = (member_id, kind, r, expires_on, number = null) => ({
    ...t,
    id: newId(),
    member_id,
    kind,
    title: r,
    number,
    issued_on: null,
    expires_on,
    note: null,
    image_path: null,
  });
  let shopping_lists = [
    {
      ...t,
      id: 'l-market',
      name: 'Market',
      position: 0,
    },
    {
      ...t,
      id: 'l-apoteka',
      name: 'Apoteka',
      position: 1,
    },
    {
      ...t,
      id: 'l-pijaca',
      name: 'Pijaca',
      position: 2,
    },
  ];
  let o = (list_id, n, category, i = {}) => ({
    ...t,
    id: newId(),
    list_id,
    name: n,
    category,
    note: null,
    urgent: false,
    checked: false,
    checked_at: null,
    added_by: 'm-lejla',
    ...i,
  });
  let s = (e, starts_at, r, i = {}) => ({
    ...t,
    id: newId(),
    title: e,
    starts_at,
    ends_at: null,
    all_day: false,
    member_ids: r,
    needs_driver: false,
    driver_id: null,
    repeat: 'none',
    note: null,
    created_by: 'm-lejla',
    ...i,
  });
  return {
    families: [
      {
        id: e,
        name: 'Porodica Hodžić',
        invite_code: 'SP-DEMO1',
        reminder_days: [30, 10, 1],
        created_at: nowIso(),
      },
    ],
    members,
    documents: [
      i('m-amar', 'vozacka', 'Vozačka dozvola', dayOffset(-14)),
      i('m-amar', 'pasos', 'Pasoš', dayOffset(10)),
      i('m-lejla', 'pasos', 'Pasoš', dayOffset(65)),
      i('m-lejla', 'licna', 'Lična karta', '2031-03-14'),
      i('m-amar', 'licna', 'Lična karta', '2030-06-09'),
      i('m-hana', 'zdravstvena', 'Zdravstvena knjižica', dayOffset(290)),
      i('m-dino', 'pasos', 'Pasoš', '2028-05-10'),
    ],
    vehicles: [
      {
        ...t,
        id: 'v-golf',
        name: 'VW Golf 7',
        plate: 'A12-K-345',
        km: 148320,
        service_interval_km: 15000,
        last_service_km: 135000,
        note: null,
      },
    ],
    vehicle_deadlines: [
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        kind: 'registracija',
        title: 'Registracija i tehnički',
        due_on: dayOffset(23),
        note: null,
      },
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        kind: 'osiguranje',
        title: 'Osiguranje (AO)',
        due_on: dayOffset(23),
        note: null,
      },
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        kind: 'kasko',
        title: 'Kasko',
        due_on: dayOffset(150),
        note: null,
      },
    ],
    vehicle_costs: [
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        spent_on: dayOffset(-40),
        category: 'servis',
        amount: 540,
        km: 135000,
        note: 'Mali servis',
      },
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        spent_on: dayOffset(-20),
        category: 'gorivo',
        amount: 95,
        km: null,
        note: null,
      },
      {
        ...t,
        id: newId(),
        vehicle_id: 'v-golf',
        spent_on: dayOffset(-6),
        category: 'gorivo',
        amount: 102.5,
        km: null,
        note: null,
      },
    ],
    shopping_lists,
    shopping_items: [
      o('l-market', 'Mlijeko 2 L', 'Mliječno', {
        checked: true,
        checked_at: nowIso(),
      }),
      o('l-market', 'Grčki jogurt', 'Mliječno', {
        note: 'x4',
      }),
      o('l-market', 'Hljeb, polubijeli', 'Pekara'),
      o('l-market', 'Banane', 'Voće i povrće'),
      o('l-market', 'Paradajz', 'Voće i povrće', {
        note: '1 kg',
      }),
      o('l-market', 'Pelene vel. 4', 'Beba i higijena', {
        urgent: true,
      }),
      o('l-market', 'Pasta za zube', 'Beba i higijena'),
      o('l-apoteka', 'Sirup za kašalj', 'Apoteka'),
      o('l-apoteka', 'Flasteri', 'Apoteka'),
    ],
    events: [
      s('Škola', dayTimeOffset(0, 8), ['m-hana'], {
        driver_id: 'm-amar',
        needs_driver: true,
        repeat: 'weekly',
      }),
      s('Pedijatar · Dino', dayTimeOffset(0, 12, 30), ['m-dino'], {
        driver_id: 'm-lejla',
        needs_driver: true,
        note: 'Ponijeti knjižicu',
      }),
      s('Trening odbojke', dayTimeOffset(0, 17), ['m-hana'], {
        needs_driver: true,
        repeat: 'weekly',
      }),
      s('Porodična večera', dayTimeOffset(0, 19, 30), []),
      s('Uplatiti vrtić', dayTimeOffset(0, 0), ['m-amar'], {
        all_day: true,
      }),
      s('Podići paket s pošte', dayTimeOffset(0, 0), [], {
        all_day: true,
      }),
      s('Rođendan nane Fatime', dayTimeOffset(1, 0), [], {
        all_day: true,
        repeat: 'yearly',
      }),
      s('Roditeljski sastanak', dayTimeOffset(3, 17), ['m-lejla'], {}),
    ],
    bills: [
      {
        ...t,
        id: newId(),
        name: 'Struja',
        amount: 78.4,
        due_on: dayOffset(5),
        paid_on: null,
        paid_by: null,
        repeat_monthly: true,
        note: null,
      },
      {
        ...t,
        id: newId(),
        name: 'Voda',
        amount: 32.1,
        due_on: dayOffset(10),
        paid_on: null,
        paid_by: null,
        repeat_monthly: true,
        note: null,
      },
      {
        ...t,
        id: newId(),
        name: 'Grijanje',
        amount: 58.5,
        due_on: dayOffset(13),
        paid_on: null,
        paid_by: null,
        repeat_monthly: true,
        note: null,
      },
      {
        ...t,
        id: newId(),
        name: 'Internet i TV',
        amount: 45,
        due_on: dayOffset(-5),
        paid_on: dayOffset(-6),
        paid_by: 'm-lejla',
        repeat_monthly: true,
        note: null,
      },
    ],
    child_logs: [
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        kind: 'hranjenje',
        at: dayTimeOffset(0, 11, 40),
        note: '180 ml',
        created_by: 'm-lejla',
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        kind: 'spavanje',
        at: dayTimeOffset(-1, 20, 10),
        ended_at: dayTimeOffset(0, 6, 40),
        note: null,
        created_by: 'm-lejla',
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        kind: 'spavanje',
        at: dayTimeOffset(0, 9, 15),
        ended_at: dayTimeOffset(0, 10, 35),
        note: null,
        created_by: 'm-lejla',
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        kind: 'pelena',
        at: dayTimeOffset(0, 12, 5),
        note: null,
        created_by: 'm-amar',
      },
    ],
    child_growth: [
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        measured_on: dayOffset(-120),
        weight_kg: 8.6,
        height_cm: 70,
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        measured_on: dayOffset(-60),
        weight_kg: 9.5,
        height_cm: 73.5,
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        measured_on: dayOffset(-5),
        weight_kg: 10.2,
        height_cm: 76,
      },
    ],
    child_milestones: [
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        title: 'Prvi koraci',
        happened_on: dayOffset(-13),
        note: 'Od kauča do Amara!',
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-dino',
        title: 'Prva riječ: „tata”',
        happened_on: dayOffset(-40),
        note: null,
      },
    ],
    school_items: [
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        kind: 'kontrolni',
        title: 'Kontrolni iz matematike',
        subject: 'Matematika',
        due_on: dayOffset(3),
        grade: null,
        done: false,
        note: 'Sabiranje do 100',
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        kind: 'zadaca',
        title: 'Pročitati lektiru',
        subject: 'Bosanski jezik',
        due_on: dayOffset(1),
        grade: null,
        done: false,
        note: null,
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        kind: 'ponijeti',
        title: 'Patike za tjelesni',
        subject: null,
        due_on: dayOffset(1),
        grade: null,
        done: false,
        note: null,
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        kind: 'ocjena',
        title: 'Diktat',
        subject: 'Bosanski jezik',
        due_on: dayOffset(-4),
        grade: 5,
        done: true,
        note: null,
      },
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        kind: 'ocjena',
        title: 'Usmeno',
        subject: 'Moja okolina',
        due_on: dayOffset(-9),
        grade: 4,
        done: true,
        note: null,
      },
    ],
    school_timetable: [1, 2, 3, 4, 5].map((e) => ({
      ...t,
      id: newId(),
      member_id: 'm-hana',
      weekday: e,
      subjects: [
        ['Bosanski', 'Matematika', 'Tjelesni', 'Muzičko'],
        ['Matematika', 'Moja okolina', 'Likovno'],
        ['Bosanski', 'Engleski', 'Matematika', 'Tjelesni'],
        ['Matematika', 'Bosanski', 'Vjeronauka'],
        ['Moja okolina', 'Engleski', 'Bosanski'],
      ][e - 1],
    })),
    chores: [
      {
        ...t,
        id: 'c-soba',
        member_id: 'm-hana',
        title: 'Pospremi sobu',
        points: 10,
        repeat: 'daily',
        active: true,
      },
      {
        ...t,
        id: 'c-macka',
        member_id: 'm-hana',
        title: 'Nahrani mačku Mrvicu',
        points: 5,
        repeat: 'daily',
        active: true,
      },
      {
        ...t,
        id: 'c-zadaca',
        member_id: 'm-hana',
        title: 'Uradi zadaću bez podsjećanja',
        points: 10,
        repeat: 'daily',
        active: true,
      },
      {
        ...t,
        id: 'c-smece',
        member_id: 'm-hana',
        title: 'Iznesi smeće s tatom',
        points: 15,
        repeat: 'weekly',
        active: true,
      },
    ],
    chore_done: [
      ...Array.from(
        {
          length: 6,
        },
        (e, n) => ({
          ...t,
          id: newId(),
          chore_id: 'c-soba',
          member_id: 'm-hana',
          done_on: dayOffset(-(n + 1)),
          points: 10,
          approved: true,
        }),
      ),
      {
        ...t,
        id: newId(),
        chore_id: 'c-macka',
        member_id: 'm-hana',
        done_on: dayOffset(-1),
        points: 5,
        approved: true,
      },
      {
        ...t,
        id: newId(),
        chore_id: 'c-macka',
        member_id: 'm-hana',
        done_on: dayOffset(0),
        points: 5,
        approved: false,
      },
    ],
    chore_rewards: [
      {
        ...t,
        id: newId(),
        member_id: 'm-hana',
        title: 'Kino u nedjelju',
        points: 100,
        claimed_on: null,
      },
    ],
    warranties: [
      {
        ...t,
        id: newId(),
        name: 'Veš-mašina Bosch',
        store: 'Tehnomarket',
        purchased_on: '2025-02-02',
        expires_on: dayOffset(48),
        price: 899,
        receipt_path: null,
        note: null,
      },
      {
        ...t,
        id: newId(),
        name: 'Laptop Lenovo',
        store: 'Ekupi',
        purchased_on: '2025-04-01',
        expires_on: dayOffset(107),
        price: 1450,
        receipt_path: null,
        note: 'Garancija 2 godine',
      },
      {
        ...t,
        id: newId(),
        name: 'Televizor Samsung',
        store: 'Domod',
        purchased_on: '2023-08-14',
        expires_on: '2028-08-14',
        price: 1199,
        receipt_path: null,
        note: '5 godina',
      },
      {
        ...t,
        id: newId(),
        name: 'Usisivač',
        store: null,
        purchased_on: '2024-10-10',
        expires_on: dayOffset(-66),
        price: 249,
        receipt_path: null,
        note: null,
      },
    ],
    pets: [
      {
        ...t,
        id: 'p-mrvica',
        name: 'Mrvica',
        species: 'mačka',
        birth_date: '2022-04-01',
        chip: '191000000000000',
        vet: 'Vet. ambulanta [NAZIV]',
        note: 'Voli piletinu',
      },
    ],
    event_done: [],
    pet_events: [
      {
        ...t,
        id: newId(),
        pet_id: 'p-mrvica',
        kind: 'vakcina',
        title: 'Godišnja vakcina',
        due_on: dayOffset(36),
        done_on: null,
        note: null,
      },
      {
        ...t,
        id: newId(),
        pet_id: 'p-mrvica',
        kind: 'tretman',
        title: 'Zaštita od buha',
        due_on: dayOffset(4),
        done_on: null,
        note: 'Ampula na vrat',
      },
      {
        ...t,
        id: newId(),
        pet_id: 'p-mrvica',
        kind: 'veterinar',
        title: 'Kontrola zuba',
        due_on: dayOffset(-20),
        done_on: dayOffset(-20),
        note: null,
      },
    ],
    trips: [
      {
        ...t,
        id: 't-jahorina',
        title: 'Zimovanje',
        destination: 'Jahorina',
        abroad: false,
        starts_on: dayOffset(12),
        ends_on: dayOffset(16),
        member_ids: ['m-lejla', 'm-amar', 'm-hana', 'm-dino'],
        note: 'Apartman kod žičare',
      },
      {
        ...t,
        id: 't-more',
        title: 'Ljeto na moru',
        destination: 'Makarska, Hrvatska',
        abroad: true,
        starts_on: dayOffset(200),
        ends_on: dayOffset(210),
        member_ids: ['m-lejla', 'm-amar', 'm-hana', 'm-dino'],
        note: null,
      },
    ],
    trip_items: [
      'Skijaška odjeća',
      'Kreme za sunce i usne',
      'Lijekovi za djecu',
      'Punjači',
      'Pelene i maramice',
      'Igračke za auto',
    ].map((e, position) => ({
      ...t,
      id: newId(),
      trip_id: 't-jahorina',
      text: e,
      checked: position < 2,
      position,
    })),
    contacts: [
      {
        ...t,
        id: newId(),
        name: 'Nana Fatima',
        phone: '033 000 000',
        role: 'Nana',
        is_emergency: true,
      },
      {
        ...t,
        id: newId(),
        name: 'Pedijatrica',
        phone: '033 000 001',
        role: 'Dom zdravlja',
        is_emergency: false,
      },
      {
        ...t,
        id: newId(),
        name: 'Vodoinstalater Senad',
        phone: '061 000 002',
        role: 'Majstor',
        is_emergency: false,
      },
    ],
  };
}

export function loadDemoDb() {
  try {
    let e = localStorage.getItem(DEMO_KEY);
    if (e) {
      let t = JSON.parse(e);
      let n = seedDemoDb();
      for (let e of Object.keys(n)) {
        if (!t[e]) {
          t[e] = [];
        }
      }
      return t;
    }
  } catch {}
  let e = seedDemoDb();
  saveDemoDb(e);
  return e;
}

export function saveDemoDb(e) {
  try {
    localStorage.setItem(DEMO_KEY, JSON.stringify(e));
  } catch {}
}

export const demoListeners = new Map();

export function emitDemo(e) {
  demoListeners.get(e)?.forEach((e) => setTimeout(e, 0));
}

export function createDemoBackend() {
  let e = loadDemoDb();
  let t = localStorage.getItem('gnijezdo-demo-out') === '1' ? null : DEMO_USER;
  let set = new Set();
  let map_1 = new Map();
  let i = (e) => {
    t = e;
    localStorage.setItem('gnijezdo-demo-out', e ? '0' : '1');
    set.forEach((t) => t(e));
  };
  let a = (e) => new Promise((resolve) => setTimeout(() => resolve(e), 60));
  let o = (t) => e[t];
  return {
    demo: true,
    getUser: () => a(t),
    onAuth(e) {
      set.add(e);
      return () => set.delete(e);
    },
    async signIn() {
      i(DEMO_USER);
    },
    async signUp() {
      i(DEMO_USER);
      return {
        needsConfirm: false,
      };
    },
    async resetPassword() {},
    async updatePassword() {},
    async signOut() {
      i(null);
    },
    async myMemberships() {
      return a(t ? e.members.filter((e) => e.user_id === t.id) : []);
    },
    async getFamily(t) {
      return a(e.families.find((e) => e.id === t) ?? null);
    },
    async updateFamily(t, n) {
      e.families = e.families.map((e) => {
        if (e.id === t) {
          return {
            ...e,
            ...n,
          };
        }
        return e;
      });
      saveDemoDb(e);
      emitDemo('families');
    },
    async createFamily() {
      return 'demo-family';
    },
    async joinFamily() {
      return 'demo-family';
    },
    async regenerateInvite(t) {
      let invite_code = `SP-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
      e.families = e.families.map((e) => {
        if (e.id === t) {
          return {
            ...e,
            invite_code,
          };
        }
        return e;
      });
      saveDemoDb(e);
      emitDemo('families');
      return invite_code;
    },
    async list(e, t) {
      return a(
        o(e)
          .filter((e) => e.family_id === t)
          .map((e) => ({
            ...e,
          })),
      );
    },
    async insert(t, n) {
      let r = {
        id: newId(),
        created_at: nowIso(),
        ...n,
      };
      e[t].push(r);
      saveDemoDb(e);
      emitDemo(t);
      return a(r);
    },
    async update(t, n, r) {
      e[t] = o(t).map((e) => {
        if (e.id === n) {
          return {
            ...e,
            ...r,
          };
        }
        return e;
      });
      saveDemoDb(e);
      emitDemo(t);
    },
    async remove(t, n) {
      e[t] = o(t).filter((e) => e.id !== n);
      if (t === 'shopping_lists') {
        e.shopping_items = e.shopping_items.filter((e) => e.list_id !== n);
      }
      if (t === 'chores') {
        e.chore_done = e.chore_done.filter((e) => e.chore_id !== n);
      }
      if (t === 'events') {
        e.event_done = e.event_done.filter((e) => e.event_id !== n);
      }
      if (t === 'pets') {
        e.pet_events = e.pet_events.filter((e) => e.pet_id !== n);
      }
      if (t === 'trips') {
        e.trip_items = e.trip_items.filter((e) => e.trip_id !== n);
      }
      if (t === 'vehicles') {
        e.vehicle_deadlines = e.vehicle_deadlines.filter((e) => e.vehicle_id !== n);
        e.vehicle_costs = e.vehicle_costs.filter((e) => e.vehicle_id !== n);
      }
      saveDemoDb(e);
      emitDemo(t);
    },
    subscribe(e, t, n) {
      if (!demoListeners.has(e)) {
        demoListeners.set(e, new Set());
      }
      demoListeners.get(e).add(n);
      return () => {
        demoListeners.get(e).delete(n);
      };
    },
    async uploadDocImage(e, t) {
      let n = `${e}/${newId()}`;
      let i = await new Promise((resolve) => {
        let fileReader = new FileReader();
        fileReader.onload = () => resolve(String(fileReader.result));
        fileReader.readAsDataURL(t);
      });
      map_1.set(n, i);
      return n;
    },
    async docImageUrl(e) {
      return map_1.get(e) ?? '';
    },
    async removeDocImage(e) {
      map_1.delete(e);
    },
    async notify(e) {
      window.dispatchEvent(
        new CustomEvent('gnijezdo-toast', {
          detail: {
            title: 'Obavijest poslana',
            body: `„${e.body}”`,
          },
        }),
      );
      return 1;
    },
    async pushMembers() {
      return e.members.filter((e) => e.user_id).map((e) => e.id);
    },
    async savePushSubscription() {},
    async removePushSubscription() {},
  };
}

export function resetDemo() {
  localStorage.removeItem(DEMO_KEY);
  localStorage.removeItem('gnijezdo-demo-out');
  location.reload();
}
