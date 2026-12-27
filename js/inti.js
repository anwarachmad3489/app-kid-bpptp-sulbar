/* inti.js — Inti frontend APP KID BPPTP SULBAR (standar gas-scale-turbo2).
   Klien API (POST text/plain tanpa preflight), lapisan data SWR + batch + prefetch, sesi, router instan,
   komponen UI (toast, modal, formulir), grafik SVG, berkas, cetak PDF, PWA. Tanpa framework & tanpa CDN. */
'use strict';
const CFG = window.CONFIG || {};
const VERSI = '1.1.0';

/* ================= Utilitas ================= */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = (s) => String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const ikon = (n, c) => `<svg class="ik ${c || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const angka = (n) => (Math.round(Number(n) || 0)).toLocaleString('id-ID');
const rupiah = (n) => 'Rp ' + angka(n);
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
function tglId(s, hari) {
  if (!s) return '-'; const p = String(s).slice(0, 10).split('-').map(Number); if (p.length < 3 || !p[0]) return String(s);
  const t = p[2] + ' ' + BULAN[p[1] - 1] + ' ' + p[0];
  return hari ? HARI[new Date(p[0], p[1] - 1, p[2]).getDay()] + ', ' + t : t;
}
function tglPendek(s) { if (!s) return '-'; const p = String(s).slice(0, 10).split('-').map(Number); return p[2] + ' ' + BULAN[p[1] - 1].slice(0, 3); }
function waktuId(s) { if (!s) return '-'; const j = String(s).slice(11, 16); return tglPendek(s) + (j ? ', ' + j : ''); }
function hariIni() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function sekarangTeks() { const d = new Date(); return hariIni() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
function debounce(fn, ms) { let t; return function () { const a = arguments, s = this; clearTimeout(t); t = setTimeout(() => fn.apply(s, a), ms); }; }
const jeda = (ms) => new Promise((ok) => setTimeout(ok, ms));
const inisial = (n) => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase();
function hashData(d) { const s = JSON.stringify(d); let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function ukuranBerkas(b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function blokDari(n) { n = Number(n); return n >= 1 && n <= 76 ? 'A' : n <= 159 && n >= 77 ? 'B' : n <= 293 && n >= 160 ? 'C' : ''; }

/* ================= Bilah muat ================= */
const Muat = {
  n: 0, el: null,
  mulai() { this.el = this.el || $('#bilah-muat'); if (!this.el) return; if (this.n++ === 0) { this.el.className = 'bilah-muat'; void this.el.offsetWidth; this.el.className = 'bilah-muat jalan'; } },
  selesai() { if (!this.el) return; this.n = Math.max(0, this.n - 1); if (this.n === 0) this.el.className = 'bilah-muat selesai'; }
};

/* ================= Klien API ================= */
const BACA = {};
'auth.boot dash.data pohon.list pohon.detail sesi.list panen.list sesi.kelola lap.sesi lap.rekap foto.list foto.thumbs foto.lihat dok.list dok.unduh pml.list pml.laporan opt.list opt.detail ba.list ba.konteks ba.detail ba.unduh tpl.semua tpl.versi user.list log.list pengaturan.get notif.pengaturan crm.list crm.interaksi blast.list mig.pindai notif.kuras live.data merek.logo'
  .split(/\s+/).forEach((a) => { BACA[a] = 1; });
class ApiError extends Error { constructor(code, message, fields) { super(message || 'Terjadi kesalahan.'); this.code = code || 'SERVER'; this.fields = fields || null; } }

const API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil(action, payload, o) {
    o = o || {};
    const req = { action, token: this.token, payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then((res) => {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { this.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) this.lastMs = res.ms;
      if (res.v) this.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        const er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') { Data.setelahTulis(o.sesudah, res.sesudah); if (action !== 'auth.login') segarkanBootNanti(); }
      return o.lengkap ? res : res.data;
    }, (err) => {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim(req, o, coba) {
    const ctrl = window.AbortController ? new AbortController() : null;
    const batas = setTimeout(() => { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    const bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then((r) => { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then((t) => { try { return JSON.parse(t); } catch (e) { throw new Error('Server membalas tidak valid. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then((res) => {
        this.putus = false; tandaiOnline(true);
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(() => this._kirim(req, o, coba + 1));
        return res;
      }, (err) => {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(() => this._kirim(req, o, coba + 1));
        this.putus = true; if (!navigator.onLine) tandaiOnline(false);
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons (batas waktu). Coba lagi.' : (err && /tidak valid/.test(err.message) ? err.message : 'Tidak dapat terhubung ke server. Periksa koneksi internet.'));
      });
  },
  hangatkan(lingkup) {
    try {
      const k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(() => { });
    } catch (e) { }
  }
};
const kurasNotif = debounce(() => { API.panggil('notif.kuras', {}, { diam: true }).catch(() => { }); }, 600);
/* Setelah menyimpan: SATU panggilan batch berisi boot + data menu yang terakhir dipakai,
   agar pindah menu setelah menyimpan tetap instan (data sudah segar sebelum menu dibuka). */
const segarkanBootNanti = debounce(() => {
  if (!Sesi.token) return;
  Data._antre('auth.boot', {}, true).then((b) => { if (b && hashData(b) !== hashData(Sesi.boot)) { Sesi.terapkanBoot(b); } }).catch(() => { });
  Data.segarkanBasi(4);
}, 1500);

/* ================= Lapisan data: SWR + dedupe + epoch + batcher + prefetch ================= */
const Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, pakai: {}, antre: null, SEGAR: 30000,
  kunci: (a, p) => a + '|' + JSON.stringify(p || {}),
  ambil(a, p, o) {
    o = o || {}; const k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1; this.pakai[k] = Date.now();
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.paksa);
  },
  intip(a, p) { const e = this.c[this.kunci(a, p)]; return e ? e.d : undefined; },
  _jaringan(a, p, k, latar, paksa) {
    const ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    const payload = paksa ? Object.assign({}, p, { _fresh: true }) : p;
    const pr = this._antre(a, payload, latar).then((d) => {
      delete this.inflight[k];
      if (ep !== this.epoch && latar) return d;
      const lama = this.c[k], h = hashData(d);
      this.c[k] = { d, t: Date.now(), h };
      this.simpanSesi();
      if (latar && lama && lama.h !== h && (Router.kunciAktif ? Router.kunciAktif[k] : this.dipakai[k])) Router.segarkanDiam();   // render ulang hanya bila data halaman ini berubah
      return d;
    }, (er) => { delete this.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre(a, p, diam) {
    return new Promise((ok, gagal) => {
      if (!this.antre) { this.antre = []; setTimeout(() => this._kirimAntre(), 0); }
      this.antre.push({ a, p, ok, gagal, diam });
    });
  },
  _kirimAntre() {
    const q = this.antre; this.antre = null;
    while (q && q.length) {
      const paket = q.splice(0, 10);
      if (paket.length === 1) { const j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      API.panggil('batch', { calls: paket.map((j) => ({ action: j.a, payload: j.p })) }, { diam: paket.every((j) => j.diam) })
        .then((hasil) => {
          paket.forEach((j, i) => {
            const r = hasil[i] || {};
            if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
            if (r.ok) j.ok(r.data);
            else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message)); }
          });
        }, (er) => { paket.forEach((j) => j.gagal(er)); });
    }
  },
  setelahTulis(minta, hasil) {
    this.epoch++;
    Object.keys(this.c).forEach((k) => { this.c[k].basi = true; this.c[k].tulis = true; });
    (hasil || []).forEach((r, i) => { const q = minta && minta[i]; if (r && r.ok && q) this.c[this.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua() { this.c = {}; this.inflight = {}; this.pakai = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid); } catch (e) { } },
  /* Ambil ulang di latar data yang ditandai wajib-segar setelah menyimpan (paling baru dipakai dulu). */
  segarkanBasi(n, maksByte) {
    maksByte = maksByte || 30000;                       // data besar (mis. daftar 293 pohon) diambil saat menunya dibuka saja: hemat kuota HP
    Object.keys(this.c).filter((k) => this.c[k].tulis && !this.inflight[k]).sort((a, b) => (this.pakai[b] || 0) - (this.pakai[a] || 0))
      .filter((k) => { try { return JSON.stringify(this.c[k].d).length <= maksByte; } catch (e) { return false; } }).slice(0, n || 4)
      .forEach((k) => { const i = k.indexOf('|'); let p = {}; try { p = JSON.parse(k.slice(i + 1)); } catch (e) { return; } this._jaringan(k.slice(0, i), p, k, true); });
  },
  prefetch(daftar, segera) {
    const f = () => daftar.forEach((x) => { const k = this.kunci(x[0], x[1] || {}); if (!this.c[k] && !this.inflight[k]) this._jaringan(x[0], x[1] || {}, k, true); });
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(() => {
    try {
      const o = {};
      Object.keys(Data.c).sort((a, b) => Data.c[b].t - Data.c[a].t).slice(0, 30).forEach((k) => { if (JSON.stringify(Data.c[k].d).length < 400000) o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + Sesi.uid, JSON.stringify(o));
    } catch (e) { }
  }, 1200),
  pulihkanSesi() { try { const o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid) || '{}'); Object.keys(o).forEach((k) => { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
const Q = (a, p, o) => Data.ambil(a, p, o);   // baca (cache)
const T = (a, p, o) => API.panggil(a, p, o);  // tulis

/* ================= Sesi pengguna ================= */
let HST = {};   // status filter/tab per halaman
const Sesi = {
  token: '', me: null, boot: null, uid: '',
  muat() {
    try {
      const s = JSON.parse(localStorage.getItem('kid_sesi') || 'null');
      if (s && s.token) { this.token = s.token; this.me = s.me; this.uid = s.me ? s.me.id : ''; API.token = s.token; }
    } catch (e) { }
    if (this.token && Aktivitas.kedaluwarsa()) { this.hapus(); Login.pesanAwal = 'Sesi berakhir karena lama tidak dipakai. Silakan masuk lagi.'; }
  },
  simpan(token, me) { this.token = token; this.me = me; this.uid = me.id; API.token = token; localStorage.setItem('kid_sesi', JSON.stringify({ token, me })); Aktivitas.catat(true); },
  simpanToken(t) { this.token = t; try { const s = JSON.parse(localStorage.getItem('kid_sesi') || '{}'); s.token = t; localStorage.setItem('kid_sesi', JSON.stringify(s)); } catch (e) { } },
  terapkanBoot(b) {
    this.boot = b; this.me = b.me; this.uid = b.me.id;
    try { sessionStorage.setItem('boot_' + this.uid, JSON.stringify(b)); } catch (e) { }
    Shell.gambar();
  },
  bootTersimpan() { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid) || 'null'); } catch (e) { return null; } },
  hapus() {
    try { sessionStorage.removeItem('boot_' + this.uid); } catch (e) { }
    Data.hapusSemua(); localStorage.removeItem('kid_sesi'); localStorage.removeItem('kid_aktif');
    this.token = ''; this.me = null; this.boot = null; API.token = ''; HST = {};
  },
  berakhir(pesan) { if (!this.token) return; this.hapus(); Login.tampil(pesan || 'Sesi berakhir. Silakan masuk lagi.'); },
  keluar() { konfirmasi('Keluar dari aplikasi?', 'Anda perlu memasukkan PIN lagi untuk masuk.', { ya: 'Keluar' }).then((y) => { if (y) { this.hapus(); Login.tampil('Anda sudah keluar.', 'ok'); } }); },
  peran() { return this.me ? this.me.peran : ''; },
  adalah() { return Array.from(arguments).indexOf(this.peran()) >= 0; },
  bisa(menuId) { return !!(this.boot && this.boot.menu.some((m) => m.id === menuId)); },
  pil() { return (this.boot && this.boot.pilihan) || {}; },
  set(k) { return (this.boot && this.boot.set && this.boot.set[k]) || ''; },
  pitSet() { if (!this._pit || this._pitSumber !== this.boot) { this._pit = {}; ((this.boot && this.boot.pit) || []).forEach((n) => { this._pit[n] = 1; }); this._pitSumber = this.boot; } return this._pit; },
  masuk(u, pin) {
    Data.hapusSemua();
    const muat = (Halaman.beranda && Halaman.beranda.muat) ? Halaman.beranda.muat({}) : [];
    return T('auth.login', { username: u, pin }, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muat) }).then((res) => {
      this.simpan(res.data.token, res.data.me);
      const boot = res.sesudah && res.sesudah[0];
      if (!boot || !boot.ok) return API.panggil('auth.boot', {}).then((b) => { this.terapkanBoot(b); return b; });
      this.terapkanBoot(boot.data);
      return boot.data;
    });
  }
};

/* Keluar otomatis bila lama tidak dipakai */
const Aktivitas = {
  catat: (() => { let t = 0; return (paksa) => { const n = Date.now(); if (paksa || n - t > 30000) { t = n; try { localStorage.setItem('kid_aktif', String(n)); } catch (e) { } } }; })(),
  menit() { return Number((Sesi.boot && Sesi.boot.set && Sesi.boot.set.IDLE_MENIT) || 60) || 60; },
  kedaluwarsa() { const t = Number(localStorage.getItem('kid_aktif') || 0); return t && Date.now() - t > this.menit() * 60000; },
  periksa() { if (Sesi.token && this.kedaluwarsa()) Sesi.berakhir('Sesi berakhir karena lama tidak dipakai. Silakan masuk lagi.'); }
};
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => document.addEventListener(ev, () => { if (Sesi.token) Aktivitas.catat(); }, { passive: true }));
setInterval(() => Aktivitas.periksa(), 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) Aktivitas.periksa(); });

/* ================= Router instan ================= */
const Halaman = {};
const Router = {
  seq: 0, cur: null, gulir: {}, kunciAktif: null,
  daftar(id, def) { Halaman[id] = def; },
  urai() {
    const h = location.hash.replace(/^#\/?/, ''), i = h.indexOf('?'), id = (i >= 0 ? h.slice(0, i) : h) || 'beranda', q = {};
    if (i >= 0) new URLSearchParams(h.slice(i + 1)).forEach((v, k) => { q[k] = v; });
    return { id, q };
  },
  ke(id, q) { const s = q ? '?' + new URLSearchParams(q).toString() : ''; const h = '#/' + id + s; if (location.hash === h) this.tampilkan(); else location.hash = h; },
  tampilkan(opsi) {
    opsi = opsi || {};
    if (!Sesi.boot) return;
    let r = this.urai();
    if (!Halaman[r.id] || !Sesi.bisa(r.id)) r = { id: 'beranda', q: {} };
    const def = Halaman[r.id], my = ++this.seq, isi = $('#isi');
    const kunciHal = {}; try { (def.muat ? def.muat(r.q, HST[r.id] = HST[r.id] || {}) : []).forEach((x) => { kunciHal[Data.kunci(x[0], x[1] || {})] = 1; }); } catch (e) { }
    this.kunciAktif = kunciHal;
    if (this.cur && !opsi.diam) this.gulir[this.cur.id] = window.scrollY;
    const wadah = document.createElement('div'); wadah.className = 'isi-hal';
    const nanti = [];
    const ctx = {
      el: wadah, q: r.q, id: r.id, def,
      basi: () => my !== this.seq,
      on: (ev, sel, fn) => wadah.addEventListener(ev, (e) => { const t = e.target.closest(sel); if (t && wadah.contains(t)) fn(e, t); }),
      nanti: (fn) => nanti.push(fn),
      st: HST[r.id] = HST[r.id] || {},
      muatUlang: () => Router.muatUlang()
    };
    this.cur = { id: r.id, q: r.q };
    Shell.tandaiAktif(r.id, def.judul);
    let skel = null;
    if (!opsi.diam) skel = setTimeout(() => { if (!ctx.basi()) { isi.innerHTML = '<div class="isi-hal">' + kerangka(def.kerangka) + '</div>'; } }, 90);
    Promise.resolve().then(() => def.render(ctx)).then(() => {
      clearTimeout(skel);
      if (ctx.basi()) return;
      const y = opsi.diam ? window.scrollY : (opsi.kembali ? this.gulir[r.id] || 0 : 0);
      if (opsi.diam) wadah.style.animation = 'none';
      isi.replaceChildren(wadah);
      Thumbs.isi(wadah);
      nanti.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
      window.scrollTo(0, y);
    }).catch((err) => {
      clearTimeout(skel);
      if (ctx.basi()) return;
      console.error(err);
      isi.innerHTML = '';
      const d = document.createElement('div'); d.className = 'isi-hal';
      d.innerHTML = `<div class="kartu">${kosong('triangle-alert', 'Data tidak dapat dimuat', esc(err.message || String(err)), '<button class="tombol" data-ulang>' + ikon('refresh-cw') + ' Coba lagi</button>')}</div>`;
      d.querySelector('[data-ulang]').onclick = () => Router.tampilkan();
      isi.appendChild(d);
    });
  },
  segarkanDiam: debounce(() => {
    const def = Router.cur && Halaman[Router.cur.id];
    if (def && def.jagaForm) return;                       // halaman formulir: jangan timpa isian pengguna
    if (document.querySelector('.lapisan')) return;          // modal terbuka: tunggu
    Router.tampilkan({ diam: true });
  }, 120),
  muatUlang() { const h = $('#isi > .isi-hal'); if (h) h.classList.add('redupkan'); this.tampilkan({ diam: true }); },
  segarkan() { this.tampilkan({ diam: true }); }
};
window.addEventListener('hashchange', () => { Shell.tutupLaci(); Router.tampilkan({ kembali: true }); });
function muatHal(ctx) { return Promise.all((ctx.def.muat ? ctx.def.muat(ctx.q, ctx.st) : []).map((x) => Q(x[0], x[1]))); }

/* Prefetch niat: kursor/jari mendekati tautan menu */
const niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach((ev) => document.addEventListener(ev, (e) => {
  const a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.boot) return;
  const id = a.getAttribute('href').slice(2).split(/[?\/]/)[0], d = Halaman[id];
  if (!d || !d.muat || !Sesi.bisa(id) || Date.now() - (niatTerakhir[id] || 0) < 30000) return;
  niatTerakhir[id] = Date.now(); Data.prefetch(d.muat({}, HST[id] || {}), true);
}, { passive: true }));

/* ================= Kerangka aplikasi (shell) ================= */
const NAV_BAWAH = {
  pencatat: ['beranda', 'input', 'riwayat', 'laporan'], koordinator: ['beranda', 'input', 'sortir', 'laporan'],
  popt: ['beranda', 'serangan', 'pemeliharaan', 'laporan'], perbenihan: ['beranda', 'pemeliharaan', 'serangan', 'laporan'], kasi: ['beranda', 'laporan', 'ba', 'pohon'],
  kupt: ['beranda', 'laporan', 'ba', 'pohon'], admin: ['beranda', 'input', 'laporan', 'pengguna']
};
const LABEL_PENDEK = { beranda: 'Beranda', input: 'Input', riwayat: 'Riwayat', sortir: 'Sortir', laporan: 'Laporan', serangan: 'Hama', pemeliharaan: 'Rawat', ba: 'B. Acara', pohon: 'Pohon', pengguna: 'Pengguna', live: 'Live' };
const Shell = {
  gambar() {
    const b = Sesi.boot; if (!b) return;
    const kebun = b.set.NAMA_KEBUN || 'Kebun Induk Darma';
    $('#merek-nama').textContent = kebun; $('#merek-hp-nama').textContent = kebun;
    let grup = '', h = '';
    b.menu.forEach((m) => {
      if (m.grup !== grup) { grup = m.grup; h += `<div class="grup">${esc(grup)}</div>`; }
      const lb = m.id === 'serangan' && b.badge.serangan ? `<span class="lb">${b.badge.serangan}</span>` : m.id === 'ba' && b.badge.ba ? `<span class="lb" style="background:#B45309">${b.badge.ba}</span>` : '';
      h += `<a class="mn" href="#/${m.id}" data-menu="${m.id}">${ikon(m.ikon)}<span>${esc(m.label)}</span>${lb}</a>`;
    });
    $('#menu').innerHTML = h;
    const pilihan = (NAV_BAWAH[b.me.peran] || ['beranda', 'laporan']).filter((id) => Sesi.bisa(id)).slice(0, 4);
    $('#navbawah').innerHTML = pilihan.map((id) => {
      const m = b.menu.find((x) => x.id === id);
      const lb = id === 'serangan' && b.badge.serangan ? `<span class="lb">${b.badge.serangan}</span>` : '';
      return `<a href="#/${id}" data-menu="${id}">${ikon(m.ikon, 'b')}<span>${LABEL_PENDEK[id] || m.label}</span>${lb}</a>`;
    }).join('') + `<button type="button" data-buka-laci>${ikon('menu', 'b')}<span>Menu</span></button>`;
    $('#pengguna-nama').textContent = b.me.nama; $('#pengguna-peran').textContent = b.me.peranLabel;
    $('#avatar').textContent = inisial(b.me.nama);
    const titik = $('#lonceng .titik'); if (titik) titik.hidden = !(b.badge.serangan > 0);
    if (Router.cur) this.tandaiAktif(Router.cur.id, (Halaman[Router.cur.id] || {}).judul);
    Merek.periksa(b.set && b.set.LOGO_APP_V);
  },
  tandaiAktif(id, judul) {
    $$('[data-menu]').forEach((a) => a.classList.toggle('aktif', a.getAttribute('data-menu') === id));
    const m = Sesi.boot && Sesi.boot.menu.find((x) => x.id === id);
    $('#judul-topbar').textContent = (m && m.label) || judul || '';
    document.title = ((m && m.label) || judul || 'Beranda') + ' · APP KID BPPTP SULBAR';
  },
  bukaLaci() { $('#sidebar').classList.add('buka'); $('#tirai').hidden = false; },
  tutupLaci() { $('#sidebar').classList.remove('buka'); $('#tirai').hidden = true; }
};

/* ================= Layar login ================= */
const Login = {
  pesanAwal: '',
  tampil(pesan, jenis) {
    $('#app').hidden = true; $('#muat-awal').hidden = true; $('#layar-login').hidden = false;
    const p = $('#login-pesan');
    if (pesan) { p.hidden = false; p.className = 'catatan ' + (jenis === 'ok' ? 'ok' : 'peringatan'); p.innerHTML = ikon(jenis === 'ok' ? 'circle-check' : 'info') + '<span>' + esc(pesan) + '</span>'; } else p.hidden = true;
    $('#login-galat').hidden = true;
    setTimeout(() => { const u = $('#in-username'); if (u && !u.value) u.focus(); }, 50);
    API.hangatkan('login');
    Merek.diLogin();
  },
  pasang() {
    $('#form-login').addEventListener('submit', (e) => {
      e.preventDefault();
      const u = $('#in-username').value.trim(), pin = $('#in-pin').value, btn = $('#btn-masuk'), g = $('#login-galat');
      if (!u || !pin) { g.hidden = false; g.innerHTML = ikon('circle-x') + '<span>Isi nama pengguna dan PIN/kata sandi.</span>'; return; }
      btn.classList.add('sibuk'); g.hidden = true;
      Sesi.masuk(u, pin).then(() => { $('#in-pin').value = ''; tampilApp(); if (!location.hash || location.hash === '#/') location.hash = '#/beranda'; Router.tampilkan(); pascaMasuk(); })
        .catch((er) => { g.hidden = false; g.innerHTML = ikon('circle-x') + '<span>' + esc(er.message) + '</span>'; })
        .finally(() => btn.classList.remove('sibuk'));
    });
    $('#lihat-pin').addEventListener('click', () => { const i = $('#in-pin'); i.type = i.type === 'password' ? 'text' : 'password'; });
  }
};
function tampilApp() { $('#muat-awal').hidden = true; $('#layar-login').hidden = true; $('#app').hidden = false; }
/* Setelah masuk: data semua menu peran ini diambil lebih dulu saat peramban senggang (≤10 baca per panggilan),
   sehingga membuka menu untuk pertama kali pun langsung tampil. */
function pascaMasuk() {
  const ada = {}, daftar = [];
  (Sesi.boot.menu || []).map((m) => m.id).filter((id) => id !== 'beranda' && id !== 'akun').forEach((id) => {
    const d = Halaman[id]; if (!d || !d.muat) return;
    let x = []; try { x = d.muat({}, HST[id] || {}); } catch (e) { }
    x.forEach((m) => { const k = Data.kunci(m[0], m[1] || {}); if (!ada[k]) { ada[k] = 1; daftar.push(m); } });
  });
  daftar.push(['tpl.semua', {}]);
  Data.prefetch(daftar.slice(0, 10));
  if (daftar.length > 10) setTimeout(() => { if (Sesi.token) Data.prefetch(daftar.slice(10, 20)); }, 3500);
}

/* ================= Komponen UI ================= */
function toast(pesan, jenis, ms) {
  const w = $('#toast-wadah'), t = document.createElement('div');
  jenis = jenis || 'ok';
  t.className = 'toast ' + jenis; t.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  t.innerHTML = ikon(jenis === 'ok' ? 'circle-check' : jenis === 'galat' ? 'circle-x' : jenis === 'peringatan' ? 'triangle-alert' : 'info') + '<span>' + esc(pesan) + '</span>';
  w.appendChild(t); setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 300); }, ms || (jenis === 'galat' ? 5500 : 3200));
}
function modal(o) {
  const lap = document.createElement('div'); lap.className = 'lapisan';
  lap.innerHTML = `<div class="modal ${o.lebar || ''}" role="dialog" aria-modal="true"><div class="m-kepala"><h3>${esc(o.judul || '')}</h3><button class="ikon-tombol" type="button" data-tutup aria-label="Tutup">${ikon('x')}</button></div><div class="m-isi"></div>${o.tombol && o.tombol.length ? '<div class="m-kaki"></div>' : ''}</div>`;
  const isiEl = $('.m-isi', lap);
  if (typeof o.isi === 'string') isiEl.innerHTML = o.isi; else if (o.isi) isiEl.appendChild(o.isi);
  const m = { el: lap, isi: isiEl, tutup() { lap.remove(); document.removeEventListener('keydown', esc_); if (o.saatTutup) o.saatTutup(); } };
  const esc_ = (e) => { if (e.key === 'Escape') m.tutup(); };
  document.addEventListener('keydown', esc_);
  $('[data-tutup]', lap).onclick = () => m.tutup();
  lap.addEventListener('mousedown', (e) => { if (e.target === lap && !o.wajibTombol) m.tutup(); });
  (o.tombol || []).forEach((tb) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tombol ' + (tb.kelas || ''); b.innerHTML = tb.label;
    b.onclick = () => {
      if (!tb.aksi) return m.tutup();
      const r = tb.aksi(m, b);
      if (r && r.then) { b.classList.add('sibuk'); r.then((v) => { b.classList.remove('sibuk'); if (v !== false) m.tutup(); }, (er) => { b.classList.remove('sibuk'); if (er) tampilGalat(isiEl, er); }); }
      else if (r !== false) m.tutup();
    };
    $('.m-kaki', lap).appendChild(b);
  });
  document.body.appendChild(lap);
  if (o.saatBuka) o.saatBuka(m);
  setTimeout(() => { const f = $('input.in, select.in, textarea.in', isiEl); if (f && !o.tanpaFokus) f.focus(); }, 30);
  return m;
}
function konfirmasi(judul, pesan, o) {
  o = o || {};
  return new Promise((ok) => {
    let jawab = false;
    modal({ judul, isi: `<p style="margin:0">${pesan}</p>`, saatTutup: () => ok(jawab), tanpaFokus: true,
      tombol: [{ label: 'Batal', kelas: 'garis' }, { label: o.ya || 'Ya, lanjutkan', kelas: o.bahaya ? 'bahaya' : '', aksi: () => { jawab = true; } }] });
  });
}
function tanya(judul, label, o) {
  o = o || {};
  return new Promise((ok) => {
    let nilai = null;
    modal({ judul, isi: `${o.pesan ? '<p style="margin:0 0 12px">' + o.pesan + '</p>' : ''}<label class="bidang"><span>${esc(label)}</span><textarea class="in" name="t" placeholder="${esc(o.placeholder || '')}"></textarea><small class="galat" data-galat="t"></small></label>`,
      saatTutup: () => ok(nilai),
      tombol: [{ label: 'Batal', kelas: 'garis' }, { label: o.ya || 'Kirim', kelas: o.bahaya ? 'bahaya' : '', aksi: (m) => {
        const v = $('textarea', m.isi).value.trim();
        if (v.length < (o.minimal || 1)) { $('[data-galat="t"]', m.isi).textContent = 'Isi minimal ' + (o.minimal || 1) + ' karakter.'; return false; }
        nilai = v;
      } }] });
  });
}
function tampilGalat(root, er) {
  $$('.in.salah', root).forEach((x) => x.classList.remove('salah'));
  $$('[data-galat]', root).forEach((x) => { x.textContent = ''; });
  if (!er) return;
  let ditaruh = false;
  if (er && er.fields) Object.keys(er.fields).forEach((k) => {
    const g = $(`[data-galat="${k}"]`, root), i = $(`[name="${k}"]`, root);
    if (g) { g.textContent = er.fields[k]; ditaruh = true; } if (i) { i.classList.add('salah'); if (!ditaruh) i.focus(); }
  });
  if (!ditaruh) toast((er && er.message) || 'Terjadi kesalahan.', 'galat');
  else { const f = $('.in.salah', root); if (f) f.focus(); }
}
function nilaiForm(root) {
  const o = {};
  $$('[name]', root).forEach((i) => {
    if (i.type === 'checkbox') o[i.name] = i.checked;
    else if (i.type === 'radio') { if (i.checked) o[i.name] = i.value; }
    else o[i.name] = i.value.trim();
  });
  return o;
}
function bidang(o) {
  const nama = o.nama, nilai = o.nilai === undefined || o.nilai === null ? '' : o.nilai, at = o.attr || '';
  let kontrol;
  if (o.tipe === 'select') kontrol = `<select class="in" name="${nama}" ${at}>${(o.kosong !== undefined ? `<option value="">${esc(o.kosong)}</option>` : '')}${(o.pilihan || []).map((p) => { const v = typeof p === 'object' ? p.v : p, l = typeof p === 'object' ? p.l : p; return `<option value="${esc(v)}"${String(v) === String(nilai) ? ' selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
  else if (o.tipe === 'textarea') kontrol = `<textarea class="in" name="${nama}" placeholder="${esc(o.ph || '')}" ${at}>${esc(nilai)}</textarea>`;
  else kontrol = `<input class="in" name="${nama}" type="${o.tipe || 'text'}" value="${esc(nilai)}" placeholder="${esc(o.ph || '')}" ${o.tipe === 'number' ? 'inputmode="numeric"' : ''} ${at}>`;
  if (o.sfx) kontrol = `<div class="in-akhir">${kontrol}<span class="sfx">${esc(o.sfx)}</span></div>`;
  return `<label class="bidang ${o.kelas || ''}"><span>${esc(o.label)}${o.wajib ? ' <i>*</i>' : ''}</span>${kontrol}${o.pet ? `<small class="pet">${o.pet}</small>` : ''}<small class="galat" data-galat="${nama}"></small></label>`;
}
function kosong(ik, judul, pesan, aksi) { return `<div class="kosong"><div class="ilus">${ikon(ik, 'xl')}</div><h3>${esc(judul)}</h3><p>${pesan || ''}</p>${aksi || ''}</div>`; }
function kerangka(jenis) {
  const b = (w, h, m) => `<div class="sk" style="width:${w};height:${h}px;${m || ''}"></div>`;
  if (jenis === 'form') return `<div class="kerangka">${b('40%', 30)}<div class="kartu">${b('100%', 44)}${b('100%', 44, 'margin-top:14px')}${b('100%', 120, 'margin-top:14px')}</div></div>`;
  return `<div class="kerangka">${b('36%', 30)}<div class="grid g4">${[1, 2, 3, 4].map(() => `<div class="kartu">${b('60%', 14)}${b('40%', 28, 'margin-top:10px')}</div>`).join('')}</div><div class="kartu">${[1, 2, 3, 4, 5].map(() => b('100%', 18, 'margin:10px 0')).join('')}</div></div>`;
}
function sibuk(btn, pr) { if (btn) btn.classList.add('sibuk'); return Promise.resolve(pr).finally(() => { if (btn) btn.classList.remove('sibuk'); }); }
function lencanaStatus(s) {
  const peta = { 'Aktif': 'l-ok', 'Ditutup': 'l-abu', 'Selesai': 'l-ok', 'Ditandatangani': 'l-ok', 'Belum Ditindaklanjuti': 'l-merah', 'Dibatalkan': 'l-merah', 'Sudah Ditindaklanjuti': 'l-kuning', 'Draft': 'l-kuning', 'Final': 'l-biru', 'Berat': 'l-berat', 'Sedang': 'l-oranye', 'Ringan': 'l-kuning', 'Terkirim': 'l-ok', 'Gagal': 'l-merah', 'Antri': 'l-kuning', 'Proses': 'l-biru', 'Batal': 'l-abu', 'Berjalan': 'l-biru', 'Dihentikan': 'l-abu' };
  return `<span class="lencana ${peta[s] || 'l-abu'}">${esc(s)}</span>`;
}
const lencanaPit = () => `<span class="lencana l-pit">${ikon('shield-check')}Pohon PIT</span>`;
function pilihanTahun(daftar, terpilih) { const s = new Set((daftar || []).map(String)); s.add(String(new Date().getFullYear())); return Array.from(s).sort().reverse().map((t) => `<option${String(t) === String(terpilih) ? ' selected' : ''}>${t}</option>`).join(''); }

/* ================= Grafik SVG ================= */
function grafikBatang(seri, kunci, warna, o) {
  o = o || {};
  const w = 640, h = o.tinggi || 220, pl = 36, pr = 8, pt = 16, pb = 30;
  let maks = 1; seri.forEach((s) => kunci.forEach((k) => { maks = Math.max(maks, Number(s[k]) || 0); }));
  const skala = Math.pow(10, Math.floor(Math.log10(maks))), atas = Math.ceil(maks / skala) * skala || 1;
  const lebar = (w - pl - pr) / Math.max(1, seri.length), bw = Math.min(42, (lebar * 0.72) / kunci.length);
  let svg = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.label || 'Grafik')}">`;
  for (let i = 0; i <= 4; i++) { const y = pt + (h - pt - pb) * i / 4, v = atas * (1 - i / 4); svg += `<line x1="${pl}" x2="${w - pr}" y1="${y}" y2="${y}" stroke="#E5EAE3" stroke-width="1"/><text x="${pl - 6}" y="${y + 4}" font-size="10" fill="#5B6B61" text-anchor="end">${v >= 1000 ? (v / 1000).toLocaleString('id-ID') + 'rb' : Math.round(v)}</text>`; }
  seri.forEach((s, i) => {
    const x0 = pl + i * lebar + (lebar - bw * kunci.length) / 2;
    kunci.forEach((k, j) => {
      const v = Number(s[k]) || 0, bh = (h - pt - pb) * v / atas, x = x0 + j * bw, y = h - pb - bh;
      svg += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${(bw - 3).toFixed(1)}" height="${Math.max(0, bh).toFixed(1)}" rx="4" fill="${warna[j]}"><title>${esc(s.label)}: ${angka(v)}</title></rect>`;
      if (o.nilai && v) svg += `<text x="${(x + (bw - 3) / 2).toFixed(1)}" y="${(y - 4).toFixed(1)}" font-size="10" fill="#1C2B22" text-anchor="middle" font-weight="600">${angka(v)}</text>`;
    });
    svg += `<text x="${(pl + i * lebar + lebar / 2).toFixed(1)}" y="${h - 10}" font-size="10.5" fill="#5B6B61" text-anchor="middle">${esc(s.label)}</text>`;
  });
  return `<div class="grafik">${svg}</svg></div>` + (o.legenda ? `<div class="legenda" style="margin-top:6px">${o.legenda.map((l, i) => `<span><i style="background:${warna[i]}"></i>${esc(l)}</span>`).join('')}</div>` : '');
}

/* ================= Berkas ================= */
function pilihBerkas(accept, multiple, capture) {
  return new Promise((ok) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept || ''; i.multiple = !!multiple; if (capture) i.setAttribute('capture', capture);
    i.onchange = () => ok(Array.from(i.files || [])); i.click();
  });
}
function bacaDataUrl(file) { return new Promise((ok, gagal) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => gagal(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(file); }); }
async function kompresGambar(file, maks, mutu) {
  maks = maks || 1600; mutu = mutu || 0.82;
  let src;
  try { src = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (e) { src = await new Promise((ok, gagal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => gagal(new Error('Gambar tidak dapat dibuka.')); im.src = URL.createObjectURL(file); }); }
  const w = src.width, h = src.height, r = Math.min(1, maks / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * r); c.height = Math.round(h * r);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', mutu);
}
async function siapkanFoto(file) {
  if (!/^image\//.test(file.type)) throw new Error(file.name + ' bukan berkas gambar.');
  const data = await kompresGambar(file, 1600, 0.82), thumb = await kompresGambar(file, 420, 0.7);
  const batas = Number(Sesi.set('BATAS_FOTO_MB') || 5) * 1048576;
  if (data.length * 0.75 > batas) throw new Error(file.name + ' masih terlalu besar setelah dikompres.');
  return { data, thumb, nama: file.name.replace(/\.[^.]+$/, '') + '.jpg' };
}
function blobDariB64(mime, b64) { const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new Blob([u], { type: mime }); }
function unduhB64(nama, mime, b64) {
  const url = URL.createObjectURL(blobDariB64(mime, b64)), a = document.createElement('a');
  a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function lihatPdf(judul, mime, b64, nama) {
  const url = URL.createObjectURL(blobDariB64(mime, b64));
  modal({ judul, lebar: 'sangat-lebar', isi: `<div class="pratinjau-kertas" style="padding:0"><iframe src="${url}" title="${esc(judul)}" style="height:75vh"></iframe></div><p class="mini redup" style="margin:8px 0 0">Jika dokumen tidak tampil di perangkat ini, gunakan tombol Unduh atau Buka di tab baru.</p>`,
    saatTutup: () => setTimeout(() => URL.revokeObjectURL(url), 1000),
    tombol: [{ label: ikon('external-link') + ' Buka di tab baru', kelas: 'garis', aksi: () => { window.open(url, '_blank', 'noopener'); return false; } }, { label: ikon('download') + ' Unduh', aksi: () => { unduhB64(nama, mime, b64); return false; } }] });
}

/* Buka PDF langsung di tab baru (tab dibuka saat diklik agar tidak diblokir; isinya menyusul).
   Berkas yang pernah dibuka disimpan di memori sehingga membuka ulang langsung tampil. */
const PdfCache = { m: new Map(), maks: 6,
  ambil(id) { const b = this.m.get(id); if (b) { this.m.delete(id); this.m.set(id, b); } return b; },
  simpan(id, b) { this.m.set(id, b); while (this.m.size > this.maks) this.m.delete(this.m.keys().next().value); } };
function bukaPdfTab(id, judul, ambil, btn) {
  let w = null;
  try { w = window.open('', '_blank'); } catch (e) { w = null; }
  if (w) { try { w.document.title = judul; w.document.body.innerHTML = '<p style="font:16px/1.5 system-ui,sans-serif;padding:24px;color:#1C2B22">Membuka dokumen <b>' + esc(judul) + '</b>…</p>'; } catch (e) { } }
  const tampil = (blob, nama) => {
    const url = URL.createObjectURL(blob);
    if (w && !w.closed) {
      /* Pesan ini hanya terlihat bila browser (mis. sebagian HP) mengunduh PDF alih-alih menampilkannya. */
      try { w.document.body.innerHTML = '<div style="font:16px/1.55 system-ui,sans-serif;padding:24px;color:#1C2B22;max-width:560px"><p>Dokumen <b>' + esc(judul) + '</b> sedang dibuka.</p><p style="color:#5B6B60">Bila tidak tampil di layar ini, buka dari notifikasi unduhan, atau <a href="' + url + '" download="' + esc(nama || judul + '.pdf') + '">unduh di sini</a>.</p></div>'; } catch (e) { }
      try { w.location.replace(url); } catch (e) { w.location.href = url; }
      setTimeout(() => URL.revokeObjectURL(url), 300000); return;
    }
    URL.revokeObjectURL(url);                                     // pop-up diblokir: tampilkan di aplikasi
    blob.arrayBuffer().then((buf) => { let bin = ''; const u = new Uint8Array(buf); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); lihatPdf(judul, blob.type || 'application/pdf', btoa(bin), nama); });
  };
  const ada = PdfCache.ambil(id);
  if (ada) { tampil(ada.blob, ada.nama); return Promise.resolve(); }
  return sibuk(btn, ambil()).then((f) => { const blob = blobDariB64(f.mime || 'application/pdf', f.data); PdfCache.simpan(id, { blob, nama: f.nama }); tampil(blob, f.nama); })
    .catch((er) => { if (w && !w.closed) w.close(); toast(er.message, 'galat'); });
}

/* ================= Logo aplikasi (diganti Admin di menu Pengaturan) ================= */
const Merek = {
  lokal() { try { return { v: localStorage.getItem('kid_logo_v') || '', url: localStorage.getItem('kid_logo') || '' }; } catch (e) { return { v: '', url: '' }; } },
  simpan(v, url) { try { if (v && url) { localStorage.setItem('kid_logo', url); localStorage.setItem('kid_logo_v', v); } else { localStorage.removeItem('kid_logo'); localStorage.removeItem('kid_logo_v'); } } catch (e) { } this.terapkan(); },
  terapkan() {
    const u = this.lokal().url;
    $$('[data-logo]').forEach((el) => {
      if (el.dataset.asli === undefined) el.dataset.asli = el.innerHTML;
      el.innerHTML = u ? `<img src="${esc(u)}" alt="Logo">` : el.dataset.asli; el.classList.toggle('pakai-gambar', !!u);
    });
    const fav = $('link[rel="icon"]'); if (fav) { if (!fav.dataset.asli) fav.dataset.asli = fav.getAttribute('href'); fav.setAttribute('href', u || fav.dataset.asli); }
  },
  periksa(v) {
    if (v === undefined || v === null) return;
    if (v === this.lokal().v) return;
    if (!v) { this.simpan('', ''); return; }
    API.panggil('merek.logo', {}, { diam: true }).then((r) => this.simpan(r.v, r.logo)).catch(() => { });
  },
  diLogin() { API.panggil('merek.logo', { v: this.lokal().v }, { diam: true }).then((r) => { if (!r.sama) this.simpan(r.v, r.logo); }).catch(() => { }); }
};

/* ================= Miniatur foto (batch, cache memori) ================= */
const Thumbs = {
  c: {}, antre: {}, t: null,
  isi(root) {
    $$('img[data-thumb]', root).forEach((img) => {
      const id = img.getAttribute('data-thumb'); if (!id || img.getAttribute('src')) return;
      if (this.c[id]) { img.src = this.c[id]; img.classList.add('siap'); } else this.antre[id] = 1;
    });
    clearTimeout(this.t); this.t = setTimeout(() => this.kirim(), 20);
  },
  kirim() {
    const ids = Object.keys(this.antre).filter((id) => !(id in this.c)); this.antre = {};
    for (let i = 0; i < ids.length; i += 40) {
      API.panggil('foto.thumbs', { ids: ids.slice(i, i + 40) }, { diam: true }).then((m) => {
        Object.keys(m).forEach((id) => { this.c[id] = m[id]; });
        $$('img[data-thumb]').forEach((img) => { const id = img.getAttribute('data-thumb'); if (this.c[id] && !img.getAttribute('src')) { img.src = this.c[id]; img.classList.add('siap'); } });
      }).catch(() => { });
    }
  },
  ambil(ids) {
    const perlu = ids.filter((id) => id && !(id in this.c));
    if (!perlu.length) return Promise.resolve(this.c);
    return API.panggil('foto.thumbs', { ids: perlu.slice(0, 40) }, { diam: true }).then((m) => { Object.assign(this.c, m); return this.c; }).catch(() => this.c);
  }
};
function lihatFoto(fileId, ket) {
  const lb = document.createElement('div'); lb.className = 'lightbox';
  lb.innerHTML = `<button class="ikon-tombol tutup" aria-label="Tutup">${ikon('x', 'b')}</button><div style="text-align:center"><div class="sk" style="width:min(80vw,640px);height:min(60vh,480px);opacity:.25"></div><div class="ket">${esc(ket || '')}</div></div>`;
  const tutup = () => lb.remove();
  lb.onclick = (e) => { if (e.target === lb || e.target.closest('.tutup')) tutup(); };
  document.body.appendChild(lb);
  API.panggil('foto.lihat', { id: fileId }).then((r) => { $('.sk', lb).outerHTML = `<img src="${r.url}" alt="${esc(ket || 'Foto')}">`; }).catch((er) => { tutup(); toast(er.message, 'galat'); });
}

/* ================= Cetak / Simpan PDF (template dari menu Layout PDF) ================= */
const Cetak = {
  html(jenis, data, namaBerkas) {
    return Q('tpl.semua', {}).then((tpl) => {
      const t = tpl && tpl[jenis] ? tpl[jenis].config : CETAK.bawaan(jenis);
      return CETAK.render(jenis, Object.assign({ dicetakOleh: Sesi.me && Sesi.me.nama, waktuCetak: sekarangTeks(), tanggalCetak: hariIni() }, data), t, namaBerkas ? { judulDokumen: namaBerkas } : undefined);
    });
  },
  /* namaBerkas (opsional) = nama file PDF saat "Simpan sebagai PDF" */
  cetak(jenis, data, btn, namaBerkas) {
    return sibuk(btn, this.html(jenis, data, namaBerkas).then((h) => this.kertas(h, namaBerkas))).catch((er) => toast(er.message, 'galat'));
  },
  kertas(html, namaBerkas) {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
    document.body.appendChild(f);
    f.onload = () => { setTimeout(() => {
      const judulLama = document.title;
      if (namaBerkas) document.title = namaBerkas;               // sebagian peramban memakai judul halaman induk sebagai nama file
      try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Gagal membuka dialog cetak.', 'galat'); }
      setTimeout(() => { if (namaBerkas && document.title === namaBerkas) document.title = judulLama; }, 1500);
      setTimeout(() => f.remove(), 60000);
    }, 150); };
    f.srcdoc = html;
    toast('Dialog cetak terbuka. Pilih "Simpan sebagai PDF" untuk mengunduh.', 'info', 5000);
  }
};

/* ================= PWA & status jaringan ================= */
let pasangPrompt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); pasangPrompt = e; $$('[data-pasang]').forEach((b) => { b.hidden = false; }); });
function pasangAplikasi() {
  if (pasangPrompt) { pasangPrompt.prompt(); pasangPrompt.userChoice.finally(() => { pasangPrompt = null; $$('[data-pasang]').forEach((b) => { b.hidden = true; }); }); }
  else modal({ judul: 'Pasang di HP', isi: '<p><b>Android (Chrome):</b> menu ⋮ → <b>Instal aplikasi</b> / <b>Tambahkan ke layar utama</b>.</p><p><b>iPhone (Safari):</b> tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</p>', tombol: [{ label: 'Mengerti' }] });
}
function tandaiOnline(on) { const b = $('#bilah-offline'); if (b) b.hidden = on !== false && navigator.onLine; }
window.addEventListener('online', () => tandaiOnline(true));
window.addEventListener('offline', () => tandaiOnline(false));
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => { }));

/* Polling adaptif ringan: hanya saat tab terlihat (badge & sesi aktif) */
(function () {
  let terakhir = Date.now();
  setInterval(() => {
    if (!Sesi.token || !Sesi.boot || document.hidden) return;
    const diam = Date.now() - Number(localStorage.getItem('kid_aktif') || 0) > 120000;
    if (Date.now() - terakhir < (diam ? 300000 : 120000)) return;
    terakhir = Date.now(); segarkanBootNanti();
  }, 30000);
})();

/* ================= Mulai ================= */
function mulai() {
  Merek.terapkan();
  Login.pasang();
  $('#tirai').onclick = () => Shell.tutupLaci();
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-buka-laci]')) Shell.bukaLaci();
    if (e.target.closest('[data-keluar]')) Sesi.keluar();
    if (e.target.closest('[data-pasang-tombol]')) pasangAplikasi();
  });
  tandaiOnline(navigator.onLine);
  if (!CFG.GAS_API_URL || !/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(CFG.GAS_API_URL) && !CFG.IZINKAN_URL_LAIN) {
    $('#muat-awal').hidden = true; $('#layar-login').hidden = false;
    $('#form-login').hidden = true;
    const p = $('#login-pesan'); p.hidden = false; p.className = 'catatan galat';
    p.innerHTML = ikon('triangle-alert') + '<span><b>Konfigurasi belum lengkap.</b> Isi alamat server (URL /exec Apps Script) di berkas <code>js/config.js</code>, lalu unggah ulang.</span>';
    return;
  }
  Sesi.muat();
  API.hangatkan('app');
  if (!Sesi.token) { Login.tampil(Login.pesanAwal); return; }
  const lama = Sesi.bootTersimpan();
  if (lama) {
    Sesi.terapkanBoot(lama); Data.pulihkanSesi(); tampilApp(); Router.tampilkan();
    /* boot ikut digabung dalam 1 panggilan batch bersama penyegaran data halaman ini */
    Data._antre('auth.boot', {}, true).then((b) => { if (hashData(b) !== hashData(lama)) Sesi.terapkanBoot(b); })
      .catch((er) => { if (er.code === 'AUTH_REQUIRED') Sesi.berakhir(er.message); });
    pascaMasuk();
  } else {
    API.panggil('auth.boot', {}).then((b) => { Sesi.terapkanBoot(b); tampilApp(); Router.tampilkan(); pascaMasuk(); })
      .catch((er) => {
        if (er.code === 'AUTH_REQUIRED') return;
        $('#muat-awal').innerHTML = `<div style="text-align:center;padding:24px;max-width:420px">${kosong('wifi-off', 'Tidak dapat terhubung', esc(er.message), '<button class="tombol" onclick="location.reload()">' + ikon('refresh-cw') + ' Muat ulang</button>')}</div>`;
      });
  }
}
document.addEventListener('DOMContentLoaded', mulai);
