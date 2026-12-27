/* hal-admin.js — Pengguna & Log Aktivitas, Pengaturan Layout PDF, Notifikasi WA & CRM, Pengaturan (+ migrasi), Akun Saya. */
'use strict';

/* ======================= PENGGUNA & LOG ======================= */
function kunciLog(st) { const f = st.flog || {}; return { dari: f.dari || '', sampai: f.sampai || '', pengguna: f.pengguna || '', jenis: f.jenis || '', q: f.q || '', halaman: st.hal || 1 }; }
Router.daftar('pengguna', {
  judul: 'Pengguna & Log',
  muat: (q, st) => { st = st || {}; return (st.tab || 'user') === 'log' ? [['log.list', kunciLog(st)]] : [['user.list', {}]]; },
  render(ctx) {
    const st = ctx.st; st.tab = st.tab || 'user';
    return muatHal(ctx).then(([d]) => {
      const tabs = `<div class="kepala-hal"><div><h1 class="judul-hal">Pengguna & Log Aktivitas</h1><div class="sub-hal">Kelola akun dan pantau setiap perubahan data</div></div>${st.tab === 'user' ? `<div class="aksi"><button class="tombol aksen" data-aksi="tambah">${ikon('user-plus')} Tambah Pengguna</button></div>` : ''}</div>
        <div class="tab-garis">${[['user', 'users', 'Manajemen Pengguna'], ['log', 'scroll-text', 'Log Aktivitas']].map((t) => `<button data-tab="${t[0]}" class="${st.tab === t[0] ? 'aktif' : ''}">${ikon(t[1], 'k')}${t[2]}</button>`).join('')}</div>`;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.getAttribute('data-tab'); Router.segarkan(); });
      if (st.tab === 'log') return renderLog(ctx, tabs, d);
      const peran = Sesi.pil().peran || {};
      ctx.el.innerHTML = tabs + `<div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris"><div class="in-ikon" style="flex:1;min-width:200px">${ikon('search')}<input class="in" id="cari" type="search" placeholder="Cari nama, nama pengguna, atau NIP" value="${esc(st.cari || '')}"></div>
          <select class="in" id="f-peran" style="width:auto"><option value="">Semua peran</option>${Object.keys(peran).map((k) => `<option value="${k}"${st.peran === k ? ' selected' : ''}>${esc(peran[k])}</option>`).join('')}</select></div></div>
        <div class="kartu tanpa-pad"><div id="tabel-user"></div></div>
        <p class="mini redup">Akses darurat (nama pengguna <code>darurat</code>) tidak tampil di daftar ini; sandinya diatur ulang dari editor Apps Script (fungsi <code>resetAksesDarurat</code>).</p>`;
      const warna = { koordinator: 'l-ok', pencatat: 'l-pit', popt: 'l-merah', perbenihan: 'l-hijau', kasi: 'l-biru', kupt: 'l-oranye', admin: 'l-abu' };
      const gambar = () => {
        const q = (st.cari || '').toLowerCase();
        const rows = d.filter((u) => (!st.peran || u.peran === st.peran) && (!q || (u.nama + ' ' + u.username + ' ' + u.nip).toLowerCase().indexOf(q) >= 0));
        $('#tabel-user', ctx.el).innerHTML = rows.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nama lengkap</th><th>Peran</th><th>NIP</th><th>Kontak</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((u) => `<tr>
            <td><div class="tebal">${esc(u.nama)}</div><div class="mini redup">${esc(u.username)}${u.jabatan && u.jabatan !== u.peranLabel ? ' · ' + esc(u.jabatan) : ''}</div></td>
            <td><span class="lencana ${warna[u.peran] || 'l-abu'}">${esc(u.peranLabel)}</span></td><td class="kecil">${esc(u.nip || '-')}</td>
            <td class="kecil">${u.no_wa ? ikon('phone', 'k') + ' ' + esc(u.no_wa) + '<br>' : ''}${u.email ? ikon('mail', 'k') + ' ' + esc(u.email) : ''}${!u.no_wa && !u.email ? '<span class="redup">-</span>' : ''}</td>
            <td><label class="saklar"><input type="checkbox" data-aktif="${esc(u.id)}" ${u.aktif === 'YA' ? 'checked' : ''} ${u.id === Sesi.me.id ? 'disabled' : ''}><span class="jalur"></span><span class="kecil">${u.aktif === 'YA' ? 'Aktif' : 'Nonaktif'}</span></label></td>
            <td class="n"><div class="baris akhir nowrap"><button class="tombol garis kecil" data-edit="${esc(u.id)}">Edit</button><button class="tombol garis kecil" data-reset="${esc(u.id)}">${ikon('key-round', 'k')} Reset PIN</button><button class="tombol bahaya-garis kecil ikon" data-hapus-user="${esc(u.id)}" ${u.id === Sesi.me.id ? 'disabled title="Akun sendiri tidak dapat dihapus"' : ''} aria-label="Hapus pengguna ${esc(u.nama)}">${ikon('trash-2', 'k')}</button></div></td></tr>`).join('')}</tbody></table></div>`
          : `<div style="padding:18px">${kosong('users', d.length ? 'Tidak ada yang cocok' : 'Belum ada pengguna', d.length ? 'Ubah kata kunci atau filter peran.' : 'Tambahkan Koordinator, Petugas Pencatat, Petugas POPT, Petugas Perbenihan, Kepala Seksi, dan Kepala UPTD.')}</div>`;
      };
      gambar();
      ctx.on('input', '#cari', (e, i) => { st.cari = i.value; gambar(); });
      ctx.on('change', '#f-peran', (e, s) => { st.peran = s.value; gambar(); });
      ctx.on('click', '[data-aksi="tambah"]', () => modalUser(null));
      ctx.on('click', '[data-edit]', (e, b) => modalUser(d.find((u) => u.id === b.getAttribute('data-edit'))));
      ctx.on('change', '[data-aktif]', (e, c) => {
        const u = d.find((x) => x.id === c.getAttribute('data-aktif'));
        const lanjut = () => T('user.simpan', Object.assign({}, u, { aktif: c.checked ? 'YA' : 'TIDAK' }), { sesudah: [['user.list', {}]] }).then(() => { toast(u.nama + (c.checked ? ' diaktifkan.' : ' dinonaktifkan; sesinya diputus.')); Router.segarkan(); }).catch((er) => { c.checked = !c.checked; toast(er.message, 'galat'); });
        if (!c.checked) konfirmasi('Nonaktifkan ' + u.nama + '?', 'Pengguna tidak dapat masuk dan sesi yang sedang berjalan langsung berakhir.', { ya: 'Nonaktifkan', bahaya: true }).then((y) => { if (y) lanjut(); else c.checked = true; });
        else lanjut();
      });
      ctx.on('click', '[data-hapus-user]', (e, b) => {
        const u = d.find((x) => x.id === b.getAttribute('data-hapus-user'));
        konfirmasi('Hapus pengguna ' + u.nama + '?', `Akun <b>${esc(u.username)}</b> (${esc(u.peranLabel)}) dihapus dari daftar pengguna dan sesi loginnya langsung diputus. Data yang pernah dicatat pengguna ini tetap tersimpan atas namanya.<br><br>Bila hanya ingin mencegah masuk sementara, gunakan saklar <b>Nonaktif</b>.`, { ya: 'Hapus Pengguna', bahaya: true }).then((y) => {
          if (y) sibuk(b, T('user.hapus', { id: u.id }, { sesudah: [['user.list', {}]] })).then((r) => { toast('Pengguna ' + r.nama + ' dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
        });
      });
      ctx.on('click', '[data-reset]', (e, b) => { const u = d.find((x) => x.id === b.getAttribute('data-reset')); konfirmasi('Atur ulang PIN ' + u.nama + '?', 'PIN baru dibuat acak dan sesi pengguna diputus.', { ya: 'Atur ulang PIN' }).then((y) => { if (y) sibuk(b, T('user.resetPin', { id: u.id })).then((r) => tampilPin(r.nama, r.pin)).catch((er) => toast(er.message, 'galat')); }); });
    });
  }
});
function tampilPin(nama, pin) {
  modal({ judul: 'PIN untuk ' + nama, isi: `<p class="kecil" style="margin-top:0">Sampaikan PIN ini kepada pengguna secara langsung. <b>PIN hanya tampil sekali.</b> Pengguna dapat menggantinya di menu Akun Saya.</p><div class="pin-tampil">${esc(pin)}</div>`, wajibTombol: true,
    tombol: [{ label: ikon('copy') + ' Salin PIN', kelas: 'garis', aksi: () => { navigator.clipboard && navigator.clipboard.writeText(pin).then(() => toast('PIN disalin.')); return false; } }, { label: 'Sudah saya catat' }] });
}
function modalUser(u) {
  const peran = Sesi.pil().peran || {};
  modal({
    judul: u ? 'Ubah Pengguna' : 'Tambah Pengguna',
    isi: `<div class="form-grid dua">${bidang({ nama: 'nama', label: 'Nama lengkap', wajib: true, nilai: u && u.nama, kelas: 'penuh' })}
      ${bidang({ nama: 'username', label: 'Nama pengguna', wajib: true, nilai: u && u.username, ph: 'mis. ahmad.fauzi', pet: 'Huruf kecil, angka, titik', attr: 'autocapitalize="none"' })}
      ${bidang({ nama: 'peran', label: 'Peran', tipe: 'select', wajib: true, nilai: u && u.peran, pilihan: Object.keys(peran).map((k) => ({ v: k, l: peran[k] })) })}
      ${bidang({ nama: 'jabatan', label: 'Jabatan (untuk tanda tangan)', nilai: u && u.jabatan, ph: 'Kosongkan = sama dengan peran' })}
      ${bidang({ nama: 'nip', label: 'NIP (opsional)', nilai: u && u.nip })}
      ${bidang({ nama: 'no_wa', label: 'Nomor WhatsApp (opsional)', tipe: 'tel', nilai: u && u.no_wa, ph: '08…', pet: 'Untuk notifikasi WA' })}
      ${bidang({ nama: 'email', label: 'Email (opsional)', tipe: 'email', nilai: u && u.email })}
      ${u ? '' : bidang({ nama: 'pin', label: 'PIN awal (opsional)', ph: 'Kosongkan untuk PIN acak 6 digit', kelas: 'penuh' })}</div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, { label: 'Simpan', aksi: (m) => { const v = nilaiForm(m.isi); if (u) { v.id = u.id; v.aktif = u.aktif; } return T('user.simpan', v, { sesudah: [['user.list', {}]] }).then((r) => { toast((u ? 'Perubahan disimpan untuk ' : 'Pengguna ditambahkan: ') + r.user.nama); Router.segarkan(); if (r.pin) setTimeout(() => tampilPin(r.user.nama, r.pin), 200); }); } }]
  });
}
function renderLog(ctx, tabs, d) {
  const st = ctx.st, f = st.flog || {}, hal = d.halaman, jmlHal = Math.max(1, Math.ceil(d.total / d.per));
  const warna = { tambah: 'l-ok', ubah: 'l-kuning', hapus: 'l-merah', finalisasi: 'l-biru' };
  ctx.el.innerHTML = tabs + `<form class="kartu rata" id="flog" style="padding:12px;margin-bottom:16px"><div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(150px,1fr));align-items:end">
      ${bidang({ nama: 'dari', label: 'Dari', tipe: 'date', nilai: f.dari })}${bidang({ nama: 'sampai', label: 'Sampai', tipe: 'date', nilai: f.sampai })}
      ${bidang({ nama: 'pengguna', label: 'Pengguna', tipe: 'select', kosong: 'Semua pengguna', nilai: f.pengguna, pilihan: d.pengguna })}
      ${bidang({ nama: 'jenis', label: 'Jenis aksi', tipe: 'select', kosong: 'Semua aksi', nilai: f.jenis, pilihan: ['tambah', 'ubah', 'hapus', 'finalisasi'] })}
      ${bidang({ nama: 'q', label: 'Kata kunci', nilai: f.q, ph: 'mis. pohon #42' })}
      <div class="baris"><button class="tombol" type="submit">${ikon('filter', 'k')} Terapkan</button><button class="tombol hantu" type="button" data-reset>Reset</button></div></div></form>
    <div class="kartu tanpa-pad">${d.data.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Data terkait</th><th>Ringkasan</th></tr></thead><tbody>${d.data.map((r, i) => `<tr><td class="kecil" style="white-space:nowrap">${esc(waktuId(r.waktu))}</td><td><div class="tebal kecil">${esc(r.pengguna)}</div><div class="mini redup">${esc(r.peran)}</div></td><td><span class="lencana ${warna[r.jenis] || 'l-abu'}">${esc(r.jenis)}</span></td><td class="kecil">${esc(r.sheet)}<div class="mini redup">${esc(r.data_id)}</div></td>
        <td class="kecil">${esc(r.ringkasan)}${r.sebelum || r.sesudah ? `<details style="margin-top:4px"><summary class="mini" style="cursor:pointer;color:var(--primer)">Sebelum → sesudah</summary><pre class="mini" style="white-space:pre-wrap;word-break:break-word;background:var(--latar);padding:8px;border-radius:8px;max-width:520px">${esc(r.sebelum || '-')}\n→\n${esc(r.sesudah || '-')}</pre></details>` : ''}</td></tr>`).join('')}</tbody></table></div>
      <div class="paginasi"><span class="mini redup">${angka(d.total)} catatan · halaman ${hal} dari ${jmlHal}</span><button class="tombol garis kecil" data-hal="${hal - 1}" ${hal <= 1 ? 'disabled' : ''}>${ikon('chevron-left', 'k')}</button><button class="tombol garis kecil" data-hal="${hal + 1}" ${hal >= jmlHal ? 'disabled' : ''}>${ikon('chevron-right', 'k')}</button></div>` : `<div style="padding:18px">${kosong('scroll-text', 'Tidak ada catatan', 'Belum ada aktivitas untuk filter ini.')}</div>`}</div>`;
  ctx.on('submit', '#flog', (e, fm) => { e.preventDefault(); st.flog = nilaiForm(fm); st.hal = 1; Router.segarkan(); });
  ctx.on('click', '[data-reset]', () => { st.flog = {}; st.hal = 1; Router.segarkan(); });
  ctx.on('click', '[data-hal]', (e, b) => { st.hal = Number(b.getAttribute('data-hal')); Router.segarkan(); });
}

/* ======================= LAYOUT PDF ======================= */
function contohData(jenis) {
  const pohon = [1, 3, 5, 9, 10, 16, 42, 77, 160, 216].map((n, i) => ({ pohon: n, blok: blokDari(n), pit: n !== 42, jml_tandan: 5 + (i % 3), buah_tandan: '5,4,4,4,4', total_buah: 21 + i * 2, petugas: 'Petugas Contoh' }));
  const ttd = { koordinator: { nama: 'Nama Koordinator', nip: '19800101 200501 1 001' }, kasi: { nama: 'Nama Kepala Seksi', nip: '19750505 200001 1 002' }, kupt: { nama: 'Nama Kepala UPTD', nip: '19700303 199503 1 003' } };
  const dasar = { subjudul: 'Data contoh untuk pratinjau', dicetakOleh: Sesi.me ? Sesi.me.nama : '', waktuCetak: sekarangTeks(), tanggalCetak: hariIni(), ttd };
  if (jenis === 'ba') return Object.assign(dasar, { ba: { nomor: '001/BA-BIBIT/KID-DARMA/XII/2026', tanggal_ambil: hariIni(), jml_tandan: 36, tgl_sortir: hariIni(), tgl_selesai_sortir: hariIni(), tujuan: 'Pembibitan UPTD', catatan: 'Contoh catatan kondisi buah.' }, lokasi: 'Kebun Induk Darma Blok A, Kelurahan Darma, Kecamatan Polewali, Kabupaten Polewali Mandar', kebun: 'Kebun Induk Darma', pohon: pohon.slice(0, 5).map((p) => ({ pohon: p.pohon, blok: p.blok, pit: p.pit, jumlah: 12, kualitas: 'Baik' })), total: 60, rekapKualitas: { Baik: 60 }, tim: [{ nama: 'Pemanjat Contoh', peran: 'Pemanjat Kelapa' }, { nama: 'Pemungut Contoh', peran: 'Pemungut Kelapa' }], foto: [{ url: '', keterangan: 'Foto buah bibit' }] });
  if (jenis === 'lap_sesi') return Object.assign(dasar, { sesi: { tanggal: hariIni(), hari: HARI[new Date().getDay()], status: 'Ditutup', panen_ke: 2, tahun: hariIni().slice(0, 4) }, pohon: pohon.map((p, i) => i === 1 ? Object.assign({}, p, { keterangan: 'Contoh keterangan: tandan ke-3 sebagian busuk' }) : p), totalBuah: 300, totalTandan: 60, blok: { A: { pohon: 6, tandan: 36, buah: 180 }, B: { pohon: 1, tandan: 6, buah: 39 }, C: { pohon: 3, tandan: 18, buah: 81 } }, pitVs: { pit: { pohon: 9, buah: 270 }, non: { pohon: 1, buah: 30 } }, sortir: { bibit: 60, rusak: 10, kecil: 8, ringan: 4, kopong: 3, lain: 15, total: 100 }, bibit: [{ pohon: 1, pit: true, jumlah: 12, kualitas: 'Baik' }], tim: [{ nama: 'Pemanjat Contoh', peran: 'Pemanjat Kelapa' }], biaya: [{ uraian: 'Upah pemanjat', jumlah: 300000 }], totalBiaya: 300000, foto: [] });
  if (jenis === 'rekap_sesi') return Object.assign(dasar, { tahun: '2026', data: [{ tanggal: '2026-12-20', panen_ke: 2, status: 'Ditutup', pohon: 120, pohonPit: 80, tandan: 600, buah: 2400, bibit: 500, biaya: 900000 }, { tanggal: '2026-09-14', panen_ke: 1, status: 'Ditutup', pohon: 110, pohonPit: 75, tandan: 560, buah: 2210, bibit: 430, biaya: 850000 }], total: { pohon: 230, pohonPit: 155, tandan: 1160, buah: 4610, bibit: 930, biaya: 1750000 } });
  if (jenis === 'rekap_pohon') return Object.assign(dasar, { tahun: '2026', data: pohon.map((p) => ({ pohon: p.pohon, blok: p.blok, pit: p.pit, kali: 4, tandan: 20, buah: p.total_buah * 4, rata: p.total_buah, bibit: 10 })), pitVs: { pit: { pohon: 9, buah: 1080 }, non: { pohon: 1, buah: 120 } } });
  if (jenis === 'rekap_tahun') return Object.assign(dasar, { data: [{ tahun: '2026', sesi: 5, tandan: 2900, buah: 11800, bibit: 2400, biaya: 4300000 }, { tahun: '2025', sesi: 4, tandan: 2500, buah: 10200, bibit: 2100, biaya: 3900000 }] });
  if (jenis === 'lap_pml') return Object.assign(dasar, { tahun: '2026', bulan: '', total: 3, perJenis: { Pemupukan: 1, 'Pengendalian OPT': 1, 'Kegiatan Lain': 1 }, perBlok: { A: 1, B: 1, C: 0, Kebun: 1 }, perBulan: BULAN.map((b, i) => ({ bulan: b.slice(0, 3), Pemupukan: i === 2 ? 1 : 0, 'Pengendalian OPT': i === 6 ? 1 : 0, 'Kegiatan Lain': i === 10 ? 1 : 0 })), data: [{ tanggal: '2026-03-10', jenis: 'Pemupukan', cakupan: 'Per Blok', blok: 'A', uraian: 'NPK 1 kg/pohon', pelaksana: 'Regu A', dicatat_oleh: 'Petugas' }] });
  return Object.assign(dasar, { filter: 'Semua status', hitung: { belum: 1, sudah: 1, selesai: 0 }, data: [{ tanggal: '2026-12-01', jenis: 'Hama', nama_opt: 'Kumbang tanduk', lokasi: 'Pohon #42 (Blok A)', pit: false, tingkat: 'Berat', status: 'Belum Ditindaklanjuti', tindakLanjut: 0, pelapor: 'Petugas POPT' }] });
}
Router.daftar('layout', {
  judul: 'Layout PDF', jagaForm: true,
  muat: (q, st) => [['tpl.semua', {}], ['tpl.versi', { jenis: (st && st.jenis) || 'ba' }]],
  render(ctx) {
    const st = ctx.st; st.jenis = st.jenis || 'ba'; st.kerja = st.kerja || {};
    return muatHal(ctx).then(([tpl, versi]) => {
      const j = st.jenis, wajibB = {}, wajibK = {};
      (CETAK.BAGIAN[j] || []).forEach((b) => { if (b[2]) wajibB[b[0]] = 1; });
      Object.keys(CETAK.KOLOM[j] || {}).forEach((tb) => CETAK.KOLOM[j][tb].forEach((c) => { if (c[2]) wajibK[tb + '.' + c[0]] = 1; }));
      const labelB = {}; (CETAK.BAGIAN[j] || []).forEach((b) => { labelB[b[0]] = b[1]; });
      if (!st.kerja[j]) st.kerja[j] = JSON.parse(JSON.stringify(tpl[j] ? tpl[j].config : CETAK.bawaan(j)));
      const c = st.kerja[j], aktifV = tpl[j] ? tpl[j].versi : 0;
      const sk = (nama, nilai, label, dis) => `<label class="saklar"><input type="checkbox" data-k="${nama}" ${nilai ? 'checked' : ''} ${dis ? 'disabled' : ''}><span class="jalur"></span><span>${label}</span></label>`;
      const inp = (nama, nilai, label, o) => bidang(Object.assign({ nama: '_' + nama, label, nilai, attr: `data-k="${nama}"` + ((o && o.attr) ? ' ' + o.attr : '') }, o || {}));
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Pengaturan Layout PDF</h1><div class="sub-hal">Ubah format PDF unduhan tanpa mengubah kode. Setiap simpan menjadi versi baru.</div></div>
          <div class="aksi"><select class="in" id="pilih-jenis" style="min-width:260px">${Object.keys(CETAK.JENIS).map((k) => `<option value="${k}"${k === j ? ' selected' : ''}>${esc(CETAK.JENIS[k])}</option>`).join('')}</select></div></div>
        <div class="grid g2" style="align-items:start"><div class="tumpuk" id="pengaturan">
          <details class="akordeon" open><summary>${ikon('file-text', 'k')} Kop Surat</summary><div class="ak-isi">
            ${sk('kop.tampil', c.kop.tampil, 'Tampilkan kop surat')}
            <div class="baris">${c.kop.logo ? `<img src="${esc(c.kop.logo)}" alt="Logo" style="height:56px;border:1px solid var(--garis);border-radius:8px;padding:4px;background:#fff">` : '<span class="kecil redup">Belum ada logo</span>'}<button class="tombol garis kecil" data-aksi="logo">${ikon('upload', 'k')} ${c.kop.logo ? 'Ganti' : 'Unggah'} logo</button>${c.kop.logo ? `<button class="tombol hantu kecil" data-aksi="hapus-logo">Hapus</button>` : ''}</div>
            ${inp('kop.baris1', c.kop.baris1, 'Baris 1')}${inp('kop.baris2', c.kop.baris2, 'Baris 2 (nama dinas)')}${inp('kop.baris3', c.kop.baris3, 'Baris 3 (unit)')}${inp('kop.alamat', c.kop.alamat, 'Alamat')}
            ${sk('kop.garis', c.kop.garis, 'Garis pemisah kop (ganda)')}</div></details>
          <details class="akordeon"><summary>${ikon('pencil', 'k')} Judul & Kaki Halaman</summary><div class="ak-isi">${inp('judul', c.judul, 'Judul dokumen')}${inp('kaki', c.kaki, 'Teks kaki halaman')}</div></details>
          <details class="akordeon"><summary>${ikon('layers', 'k')} Halaman</summary><div class="ak-isi"><div class="form-grid dua">
            ${bidang({ nama: '_h1', label: 'Ukuran kertas', tipe: 'select', nilai: c.halaman.ukuran, pilihan: ['A4', 'F4'], attr: 'data-k="halaman.ukuran"' })}
            ${bidang({ nama: '_h2', label: 'Orientasi', tipe: 'select', nilai: c.halaman.orientasi, pilihan: [{ v: 'portrait', l: 'Tegak' }, { v: 'landscape', l: 'Mendatar' }], attr: 'data-k="halaman.orientasi"' })}
            ${bidang({ nama: '_h3', label: 'Margin (mm)', tipe: 'number', nilai: c.halaman.margin, attr: 'data-k="halaman.margin" min="5" max="40"' })}
            ${bidang({ nama: '_h4', label: 'Ukuran huruf (pt)', tipe: 'number', nilai: c.halaman.ukuranFont, attr: 'data-k="halaman.ukuranFont" min="8" max="16"' })}
            ${bidang({ nama: '_h5', label: 'Jenis huruf', tipe: 'select', nilai: c.halaman.font, pilihan: CETAK.FONT, attr: 'data-k="halaman.font"', kelas: 'penuh' })}</div></div></details>
          <details class="akordeon"><summary>${ikon('list', 'k')} Isi & Urutan Bagian</summary><div class="ak-isi"><p class="mini redup" style="margin:0">Aktifkan bagian yang ditampilkan dan atur urutannya. Bagian bertanda gembok wajib dan tidak bisa disembunyikan.</p>
            ${c.bagian.map((b, i) => `<div class="urut-item">${wajibB[b.k] ? ikon('lock', 'k') : `<input type="checkbox" data-bagian="${i}" ${b.t ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primer)">`}<span class="nm">${esc(labelB[b.k] || b.k)}</span>${wajibB[b.k] ? '<span class="lencana l-abu">Wajib</span>' : ''}<button class="tombol hantu kecil ikon" data-naik-b="${i}" ${i === 0 ? 'disabled' : ''} aria-label="Naik">${ikon('arrow-up', 'k')}</button><button class="tombol hantu kecil ikon" data-turun-b="${i}" ${i === c.bagian.length - 1 ? 'disabled' : ''} aria-label="Turun">${ikon('arrow-down', 'k')}</button></div>`).join('')}</div></details>
          ${Object.keys(c.kolom || {}).map((tb) => `<details class="akordeon"><summary>${ikon('table', 'k')} Kolom Tabel</summary><div class="ak-isi"><p class="mini redup" style="margin:0">Atur kolom yang ditampilkan, urutan, dan judulnya.</p>${c.kolom[tb].map((k, i) => `<div class="urut-item">${wajibK[tb + '.' + k.k] ? ikon('lock', 'k') : `<input type="checkbox" data-kolom="${tb}.${i}" ${k.t ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primer)">`}<input class="in" data-judul-kolom="${tb}.${i}" value="${esc(k.j)}" aria-label="Judul kolom"><button class="tombol hantu kecil ikon" data-naik-k="${tb}.${i}" ${i === 0 ? 'disabled' : ''}>${ikon('arrow-up', 'k')}</button><button class="tombol hantu kecil ikon" data-turun-k="${tb}.${i}" ${i === c.kolom[tb].length - 1 ? 'disabled' : ''}>${ikon('arrow-down', 'k')}</button></div>`).join('')}</div></details>`).join('')}
          <details class="akordeon"><summary>${ikon('file-pen-line', 'k')} Tanda Tangan</summary><div class="ak-isi">
            ${sk('ttd.tampil', c.ttd.tampil, 'Tampilkan kolom tanda tangan', j === 'ba')}
            <div class="form-grid dua">${bidang({ nama: '_t1', label: 'Posisi', tipe: 'select', nilai: c.ttd.posisi, pilihan: [{ v: 'kanan', l: 'Kanan (1 kolom)' }, { v: 'kiri', l: 'Kiri (1 kolom)' }, { v: 'sebar', l: 'Merata (beberapa kolom)' }], attr: 'data-k="ttd.posisi"' })}${inp('ttd.kota', c.ttd.kota, 'Kota')}</div>
            ${sk('ttd.tanggalOtomatis', c.ttd.tanggalOtomatis, 'Tanggal cetak otomatis')}
            ${c.ttd.kolom.map((k, i) => `<div class="kartu rata" style="padding:12px;display:grid;gap:8px"><div class="baris antara"><b class="kecil">Kolom ${i + 1}</b>${j === 'ba' && i < 3 ? '' : `<button class="tombol hantu kecil" data-hapus-ttd="${i}" style="color:var(--bahaya)">Hapus</button>`}</div>
              <div class="form-grid dua">${inp('ttd.kolom.' + i + '.jabatan', k.jabatan, 'Jabatan')}${bidang({ nama: '_ts' + i, label: 'Isi nama & NIP dari', tipe: 'select', nilai: k.sumber || '', pilihan: [{ v: '', l: 'Ketik manual' }, { v: 'koordinator', l: 'Koordinator penandatangan' }, { v: 'kasi', l: 'Akun Kepala Seksi' }, { v: 'kupt', l: 'Akun Kepala UPTD' }], attr: `data-k="ttd.kolom.${i}.sumber"` })}
              ${inp('ttd.kolom.' + i + '.nama', k.nama, 'Nama (kosongkan = dari akun)')}${inp('ttd.kolom.' + i + '.nip', k.nip, 'NIP (kosongkan = dari akun)')}</div></div>`).join('')}
            ${c.ttd.kolom.length < 4 ? `<button class="tombol garis kecil" data-aksi="tambah-ttd">${ikon('plus', 'k')} Tambah kolom tanda tangan</button>` : ''}</div></details>
          ${j === 'ba' ? `<details class="akordeon"><summary>${ikon('scroll-text', 'k')} Kalimat & Format Nomor</summary><div class="ak-isi">
            ${bidang({ nama: '_p1', label: 'Kalimat pembuka', tipe: 'textarea', nilai: c.teks.pembuka, attr: 'data-k="teks.pembuka" rows="5"', pet: 'Penanda: {hari} {tanggal} {tanggal_terbilang} {lokasi} {kebun} {total} {total_terbilang} {jml_pohon} {nomor}' })}
            ${bidang({ nama: '_p2', label: 'Kalimat penutup', tipe: 'textarea', nilai: c.teks.penutup, attr: 'data-k="teks.penutup"' })}
            ${inp('formatNomor', c.formatNomor, 'Format nomor', { pet: 'Wajib memuat {urut}. Penanda lain: {romawi} {bulan} {tahun}. Berlaku untuk berita acara baru.' })}</div></details>` : ''}
          <div class="kartu" style="display:grid;gap:8px"><div class="grid g2" style="gap:8px"><button class="tombol garis" data-aksi="pratinjau">${ikon('eye')} Pratinjau</button><button class="tombol" data-aksi="simpan">${ikon('save')} Simpan Versi Baru</button></div>
            <button class="tombol hantu" data-aksi="reset">${ikon('rotate-ccw')} Kembalikan ke Bawaan</button>
            <p class="mini redup" style="margin:0">Versi aktif: ${aktifV || 'bawaan'}. Berita acara yang sudah final tetap memakai PDF dan versi saat difinalkan.</p></div>
          ${versi.length ? `<details class="akordeon"><summary>${ikon('history', 'k')} Riwayat versi (${versi.length})</summary><div class="ak-isi">${versi.map((v) => `<div class="baris antara kecil" style="padding:4px 0;border-bottom:1px solid var(--garis)"><span>Versi ${v.versi} ${String(v.aktif).toUpperCase() === 'YA' ? '<span class="lencana l-ok">Aktif</span>' : ''}<br><span class="mini redup">${esc(v.diubah_oleh)} · ${esc(waktuId(v.waktu))}</span></span>${String(v.aktif).toUpperCase() === 'YA' ? '' : `<button class="tombol garis kecil" data-pulihkan="${esc(v.id)}">Pulihkan</button>`}</div>`).join('')}</div></details>` : ''}
        </div>
        <div class="tumpuk sticky-atas"><div class="baris antara"><span class="tebal kecil">${ikon('eye', 'k')} Pratinjau langsung</span><span class="lencana l-hijau">${esc(c.halaman.ukuran)} · ${c.halaman.orientasi === 'landscape' ? 'Mendatar' : 'Tegak'}</span></div>
          <div class="pratinjau-kertas"><iframe id="pratinjau" title="Pratinjau PDF"></iframe></div><p class="mini redup" style="margin:0">Pratinjau memakai data contoh. Hasil unduhan memakai data sebenarnya dengan tata letak yang sama.</p></div></div>`;
      const frame = $('#pratinjau', ctx.el);
      const pratinjau = () => { frame.srcdoc = CETAK.render(j, contohData(j), c); };
      const nanti = debounce(pratinjau, 250);
      pratinjau();
      const setPath = (path, v) => { const ks = path.split('.'); let o = c; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; };
      const atur = $('#pengaturan', ctx.el);
      atur.addEventListener('input', (e) => {
        const t = e.target, k = t.getAttribute('data-k');
        if (k) setPath(k, t.type === 'checkbox' ? t.checked : (t.type === 'number' ? Number(t.value) : t.value));
        if (t.hasAttribute('data-judul-kolom')) { const [tb, i] = t.getAttribute('data-judul-kolom').split('.'); c.kolom[tb][Number(i)].j = t.value; }
        nanti();
      });
      atur.addEventListener('change', (e) => {
        const t = e.target;
        if (t.hasAttribute('data-k')) setPath(t.getAttribute('data-k'), t.type === 'checkbox' ? t.checked : (t.type === 'number' ? Number(t.value) : t.value));
        if (t.hasAttribute('data-bagian')) c.bagian[Number(t.getAttribute('data-bagian'))].t = t.checked;
        if (t.hasAttribute('data-kolom')) { const [tb, i] = t.getAttribute('data-kolom').split('.'); c.kolom[tb][Number(i)].t = t.checked; }
        nanti();
      });
      const tukar = (arr, i, d) => { const x = arr[i]; arr[i] = arr[i + d]; arr[i + d] = x; Router.segarkan(); };
      ctx.on('click', '[data-naik-b]', (e, b) => tukar(c.bagian, Number(b.getAttribute('data-naik-b')), -1));
      ctx.on('click', '[data-turun-b]', (e, b) => tukar(c.bagian, Number(b.getAttribute('data-turun-b')), 1));
      ctx.on('click', '[data-naik-k]', (e, b) => { const [tb, i] = b.getAttribute('data-naik-k').split('.'); tukar(c.kolom[tb], Number(i), -1); });
      ctx.on('click', '[data-turun-k]', (e, b) => { const [tb, i] = b.getAttribute('data-turun-k').split('.'); tukar(c.kolom[tb], Number(i), 1); });
      ctx.on('click', '[data-aksi="tambah-ttd"]', () => { c.ttd.kolom.push({ jabatan: 'Jabatan', nama: '', nip: '', sumber: '' }); if (c.ttd.kolom.length > 1 && c.ttd.posisi !== 'sebar') c.ttd.posisi = 'sebar'; Router.segarkan(); });
      ctx.on('click', '[data-hapus-ttd]', (e, b) => { c.ttd.kolom.splice(Number(b.getAttribute('data-hapus-ttd')), 1); Router.segarkan(); });
      ctx.on('click', '[data-aksi="pratinjau"]', pratinjau);
      ctx.on('change', '#pilih-jenis', (e, s) => { st.jenis = s.value; Router.segarkan(); });
      ctx.on('click', '[data-aksi="logo"]', () => pilihBerkas('image/png,image/jpeg').then(async (fs) => {
        if (!fs[0]) return;
        try {
          const bmp = await createImageBitmap(fs[0]); const r = Math.min(1, 160 / Math.max(bmp.width, bmp.height));
          const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * r); cv.height = Math.round(bmp.height * r); cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
          let url = cv.toDataURL('image/png'); if (url.length > 55000) url = cv.toDataURL('image/jpeg', 0.85);
          c.kop.logo = url; Router.segarkan();
        } catch (er) { toast('Logo tidak dapat dibaca.', 'galat'); }
      }));
      ctx.on('click', '[data-aksi="hapus-logo"]', () => { c.kop.logo = ''; Router.segarkan(); });
      ctx.on('click', '[data-aksi="simpan"]', (e, b) => sibuk(b, T('tpl.simpan', { jenis: j, config: c }, { sesudah: [['tpl.semua', {}], ['tpl.versi', { jenis: j }]] })).then((r) => { toast('Template ' + CETAK.JENIS[j] + ' disimpan sebagai versi ' + r.versi + '.'); delete st.kerja[j]; Router.segarkan(); }).catch((er) => toast(er.message, 'galat')));
      ctx.on('click', '[data-aksi="reset"]', (e, b) => konfirmasi('Kembalikan ke bawaan?', 'Template bawaan disimpan sebagai versi baru. Versi lama tetap ada di riwayat.', { ya: 'Kembalikan' }).then((y) => { if (y) sibuk(b, T('tpl.reset', { jenis: j }, { sesudah: [['tpl.semua', {}], ['tpl.versi', { jenis: j }]] })).then(() => { toast('Template dikembalikan ke bawaan.'); delete st.kerja[j]; Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); }));
      ctx.on('click', '[data-pulihkan]', (e, b) => sibuk(b, T('tpl.pulihkan', { id: b.getAttribute('data-pulihkan') }, { sesudah: [['tpl.semua', {}], ['tpl.versi', { jenis: j }]] })).then((r) => { toast('Dipulihkan sebagai versi ' + r.versi + '.'); delete st.kerja[j]; Router.segarkan(); }).catch((er) => toast(er.message, 'galat')));
    });
  }
});

/* ======================= NOTIFIKASI & CRM ======================= */
Router.daftar('notifikasi', {
  judul: 'Notifikasi & CRM', jagaForm: true,
  muat: (q, st) => { const t = (st && st.tab) || 'atur'; return t === 'kontak' ? [['crm.list', {}]] : t === 'blast' ? [['blast.list', {}], ['crm.list', {}]] : [['notif.pengaturan', {}]]; },
  render(ctx) {
    const st = ctx.st; st.tab = st.tab || 'atur';
    return muatHal(ctx).then((h) => {
      const kepala = `<div class="kepala-hal"><div><h1 class="judul-hal">Notifikasi & CRM</h1><div class="sub-hal">WhatsApp (Fonnte) & email lewat antrean, kontak, dan blast ber-batch</div></div></div>
        <div class="tab-garis">${[['atur', 'settings', 'Pengaturan'], ['antrean', 'send', 'Antrean'], ['kontak', 'users', 'Kontak CRM'], ['blast', 'message-circle', 'Blast WA']].map((t) => `<button data-tab="${t[0]}" class="${st.tab === t[0] ? 'aktif' : ''}">${ikon(t[1], 'k')}${t[2]}</button>`).join('')}</div>`;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.getAttribute('data-tab'); Router.segarkan(); });
      if (st.tab === 'atur') return renderNotifAtur(ctx, kepala, h[0]);
      if (st.tab === 'antrean') return renderAntrean(ctx, kepala, h[0]);
      if (st.tab === 'kontak') return renderKontak(ctx, kepala, h[0]);
      return renderBlast(ctx, kepala, h[0], h[1]);
    });
  }
});
function renderNotifAtur(ctx, kepala, d) {
  const m = JSON.parse(JSON.stringify(d.matriks));
  ctx.el.innerHTML = kepala + `${!d.appUrl ? `<div class="catatan info" style="margin-bottom:16px">${ikon('info')}<p>Isi <b>Alamat situs aplikasi</b> di menu <a href="#/pengaturan">Pengaturan</a> agar pesan memuat tautan ke aplikasi.</p></div>` : ''}
    <div class="grid g2" style="align-items:start"><div class="tumpuk">
      <div class="kartu"><div class="h2" style="margin-bottom:12px">Saklar Utama</div><div style="display:grid;gap:12px">
        <label class="saklar"><input type="checkbox" id="s-wa" ${d.wa ? 'checked' : ''}><span class="jalur"></span><span><b>Notifikasi WhatsApp</b><br><span class="mini redup">Lewat Fonnte; butuh token</span></span></label>
        <label class="saklar"><input type="checkbox" id="s-email" ${d.email ? 'checked' : ''}><span class="jalur"></span><span><b>Notifikasi email</b><br><span class="mini redup">Lewat akun Google pemilik aplikasi (kuota harian Gmail)</span></span></label></div></div>
      <div class="kartu"><div class="h2" style="margin-bottom:6px">Token Fonnte</div><p class="mini redup" style="margin:0 0 10px">Disimpan di Script Properties, bukan di Sheets atau browser. Yang tampil hanya versi tersamar.</p>
        <div class="baris" style="margin-bottom:10px">${d.token.ada ? `<span class="lencana l-ok">${ikon('lock')}${esc(d.token.samar)}</span>` : '<span class="lencana l-merah">Belum diisi</span>'}</div>
        <div class="baris nowrap"><input class="in" id="in-token" type="password" placeholder="Tempel token baru" autocomplete="off"><button class="tombol" data-aksi="token">Simpan</button>${d.token.ada ? `<button class="tombol hantu" data-aksi="hapus-token" style="color:var(--bahaya)">Hapus</button>` : ''}</div></div>
      <div class="kartu"><div class="h2" style="margin-bottom:10px">Kirim Pesan Tes</div><div class="baris nowrap"><select class="in" id="tes-kanal" style="width:150px;flex-shrink:0"><option value="WA">WhatsApp</option><option value="EMAIL">Email</option></select><input class="in" id="tes-tujuan" placeholder="08… atau email"><button class="tombol garis" data-aksi="tes">${ikon('send', 'k')} Tes</button></div></div></div>
      <div class="kartu tanpa-pad"><div style="padding:14px 18px"><div class="h2">Matriks per Kejadian</div><div class="mini redup">Pilih kanal untuk setiap kejadian. Penerima: pengguna aktif dengan peran terkait yang memiliki nomor WA/email (pelaku tidak dikirimi).</div></div>
        <div class="tabel-wadah"><table class="tabel"><thead><tr><th>Kejadian</th><th class="c">WA</th><th class="c">Email</th><th></th></tr></thead><tbody>${Object.keys(m).map((k) => `<tr><td><div class="tebal kecil">${esc(m[k].label)}</div><div class="mini redup">Ke: ${esc(m[k].ke)}</div></td><td class="c"><input type="checkbox" data-m="${k}.wa" ${m[k].wa ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primer)"></td><td class="c"><input type="checkbox" data-m="${k}.email" ${m[k].email ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--primer)"></td><td class="n"><button class="tombol hantu kecil" data-pesan="${k}">${ikon('pencil', 'k')} Pesan</button></td></tr>`).join('')}</tbody></table></div>
        <div style="padding:14px 18px"><button class="tombol penuh" data-aksi="simpan">${ikon('save')} Simpan Pengaturan Notifikasi</button></div></div></div>`;
  ctx.on('change', '[data-m]', (e, c) => { const [k, f] = c.getAttribute('data-m').split('.'); m[k][f] = c.checked; });
  ctx.on('click', '[data-pesan]', (e, b) => { const k = b.getAttribute('data-pesan'); modal({ judul: 'Pesan: ' + m[k].label, lebar: 'lebar', isi: `<div class="form-grid">${bidang({ nama: 'subjek', label: 'Subjek email', nilai: m[k].subjek })}${bidang({ nama: 'pesan', label: 'Isi pesan', tipe: 'textarea', nilai: m[k].pesan, attr: 'rows="7"', pet: 'Penanda: {nama} {kebun} {link} {tanggal} {oleh} {total} {pohon} {jenis} {opt} {tingkat} {lokasi} {tindakan} {nomor}. Teks di antara *bintang* tampil tebal di WhatsApp.' })}</div>`, tombol: [{ label: 'Batal', kelas: 'garis' }, { label: 'Terapkan', aksi: (mm) => { const v = nilaiForm(mm.isi); m[k].subjek = v.subjek; m[k].pesan = v.pesan; toast('Pesan diperbarui. Klik Simpan Pengaturan untuk menyimpan.', 'info'); } }] }); });
  ctx.on('click', '[data-aksi="simpan"]', (e, b) => sibuk(b, T('notif.simpan', { wa: $('#s-wa', ctx.el).checked, email: $('#s-email', ctx.el).checked, matriks: m }, { sesudah: [['notif.pengaturan', {}]] })).then(() => { toast('Pengaturan notifikasi disimpan.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')));
  ctx.on('click', '[data-aksi="token"]', (e, b) => { const v = $('#in-token', ctx.el).value.trim(); if (!v) return toast('Tempel token terlebih dahulu.', 'peringatan'); sibuk(b, T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v }, { sesudah: [['notif.pengaturan', {}]] })).then(() => { toast('Token Fonnte tersimpan.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); });
  ctx.on('click', '[data-aksi="hapus-token"]', (e, b) => konfirmasi('Hapus token Fonnte?', 'Notifikasi WhatsApp tidak akan terkirim sampai token diisi lagi.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' }, { sesudah: [['notif.pengaturan', {}]] }).then(() => { toast('Token dihapus.'); Router.segarkan(); }); }));
  ctx.on('click', '[data-aksi="tes"]', (e, b) => sibuk(b, T('notif.tes', { kanal: $('#tes-kanal', ctx.el).value, tujuan: $('#tes-tujuan', ctx.el).value.trim() })).then((r) => toast(r.pesan, 'info')).catch((er) => toast(er.message, 'galat')));
}
function renderAntrean(ctx, kepala, d) {
  const a = d.antrean;
  ctx.el.innerHTML = kepala + `<div class="grid g4">${[['Antri', 'l-kuning'], ['Terkirim', 'l-ok'], ['Gagal', 'l-merah'], ['Batal', 'l-abu']].map((x) => `<div class="kartu stat"><span class="lbl"><span class="lencana ${x[1]}">${x[0]}</span></span><b>${angka(a.stat[x[0]] || 0)}</b><span class="mini redup">300 pesan terakhir</span></div>`).join('')}</div>
    <div class="kartu tanpa-pad" style="margin-top:16px"><div style="padding:14px 18px" class="baris antara"><div class="h2">Pesan Terbaru</div><div class="baris"><button class="tombol garis kecil" data-aksi="segarkan">${ikon('refresh-cw', 'k')} Segarkan</button><button class="tombol kecil" data-aksi="kirim">${ikon('send', 'k')} Kirim sekarang</button></div></div>
      ${a.terbaru.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Dibuat</th><th>Kanal</th><th>Tujuan</th><th>Kejadian</th><th>Status</th><th>Respons</th></tr></thead><tbody>${a.terbaru.map((r) => `<tr><td class="kecil">${esc(waktuId(r.dibuat))}</td><td>${esc(r.kanal)}</td><td class="kecil">${esc(r.nama)}<div class="mini redup">${esc(r.tujuan)}</div></td><td class="kecil">${esc(r.event)}</td><td>${lencanaStatus(r.status)}${Number(r.percobaan) > 1 ? `<div class="mini redup">${r.percobaan}× coba</div>` : ''}</td><td class="mini redup">${esc(r.respon)}</td></tr>`).join('')}</tbody></table></div>` : `<div style="padding:18px">${kosong('send', 'Antrean kosong', 'Pesan muncul di sini setelah notifikasi diaktifkan dan ada kejadian.')}</div>`}</div>
    <p class="mini redup">Pemicu tiap menit mengirim sisa antrean dan blast. Pesan gagal dicoba ulang hingga 3 kali.</p>`;
  ctx.on('click', '[data-aksi="segarkan"]', (e, b) => sibuk(b, Q('notif.pengaturan', {}, { paksa: true })).then(() => Router.segarkan()));
  ctx.on('click', '[data-aksi="kirim"]', (e, b) => sibuk(b, API.panggil('notif.kuras', {})).then((r) => { toast((r.dikirim || 0) + ' pesan terkirim.', 'info'); return Q('notif.pengaturan', {}, { paksa: true }); }).then(() => Router.segarkan()).catch((er) => toast(er.message, 'galat')));
}
function renderKontak(ctx, kepala, d) {
  const st = ctx.st, segmen = Array.from(new Set(d.data.map((k) => k.segmen).filter(Boolean))).sort();
  ctx.el.innerHTML = kepala + `<div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris"><div class="in-ikon" style="flex:1;min-width:200px">${ikon('search')}<input class="in" id="cari" type="search" placeholder="Cari nama, nomor, email, tag" value="${esc(st.cariK || '')}"></div>
      <select class="in" id="f-seg" style="width:auto"><option value="">Semua segmen</option>${segmen.map((s) => `<option${st.seg === s ? ' selected' : ''}>${esc(s)}</option>`).join('')}</select>
      <button class="tombol garis" data-aksi="sync">${ikon('refresh-cw', 'k')} Sinkron dari Pengguna</button><button class="tombol garis" data-aksi="validasi">${ikon('badge-check', 'k')} Cek nomor WA</button><button class="tombol" data-aksi="tambah">${ikon('user-plus', 'k')} Kontak</button></div></div>
    <div class="kartu tanpa-pad"><div id="tabel-k"></div></div>`;
  const gambar = () => {
    const q = (st.cariK || '').toLowerCase();
    const rows = d.data.filter((k) => (!st.seg || k.segmen === st.seg) && (!q || (k.nama + ' ' + k.no_wa + ' ' + k.email + ' ' + k.tag).toLowerCase().indexOf(q) >= 0));
    $('#tabel-k', ctx.el).innerHTML = rows.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nama</th><th>WhatsApp</th><th>Email</th><th>Segmen / tag</th><th class="n">Pesan</th><th></th></tr></thead><tbody>${rows.map((k) => `<tr><td><div class="tebal kecil">${esc(k.nama)}</div><div class="mini redup">${esc(k.sumber)}${k.opt_out === 'YA' ? ' · <span class="bahaya-t">opt-out</span>' : ''}</div></td>
        <td class="kecil">${esc(k.no_wa || '-')}${k.status_wa ? `<div><span class="lencana ${k.status_wa === 'Terdaftar' ? 'l-ok' : 'l-merah'}">${esc(k.status_wa)}</span></div>` : ''}</td><td class="kecil">${esc(k.email || '-')}</td>
        <td class="kecil">${esc(k.segmen)}${k.tag ? `<div class="mini redup">${esc(k.tag)}</div>` : ''}</td><td class="n kecil">${angka(k.jumlah_pesan)}<div class="mini redup">${k.terakhir_dihubungi ? esc(tglPendek(k.terakhir_dihubungi)) : ''}</div></td>
        <td class="n"><div class="baris akhir nowrap"><button class="tombol hantu kecil ikon" data-riwayat="${esc(k.id)}" aria-label="Interaksi">${ikon('history', 'k')}</button><button class="tombol hantu kecil ikon" data-ubah="${esc(k.id)}" aria-label="Ubah">${ikon('pencil', 'k')}</button><button class="tombol hantu kecil ikon" data-hapus="${esc(k.id)}" aria-label="Hapus">${ikon('trash-2', 'k')}</button></div></td></tr>`).join('')}</tbody></table></div>`
      : `<div style="padding:18px">${kosong('users', 'Belum ada kontak', 'Klik "Sinkron dari Pengguna" untuk mengisi kontak dari akun aplikasi, atau tambah kontak manual (mis. pemanjat dan pemungut).')}</div>`;
  };
  gambar();
  ctx.on('input', '#cari', (e, i) => { st.cariK = i.value; gambar(); });
  ctx.on('change', '#f-seg', (e, s) => { st.seg = s.value; gambar(); });
  const ses = [['crm.list', {}]];
  ctx.on('click', '[data-aksi="sync"]', (e, b) => sibuk(b, T('crm.sync', {}, { sesudah: ses })).then((r) => { toast(r.pesan); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')));
  ctx.on('click', '[data-aksi="validasi"]', (e, b) => sibuk(b, T('wa.validasi', {}, { sesudah: ses })).then((r) => { toast(r.pesan, 'info'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')));
  const modalK = (k) => modal({ judul: k ? 'Ubah Kontak' : 'Tambah Kontak', isi: `<div class="form-grid dua">${bidang({ nama: 'nama', label: 'Nama', wajib: true, nilai: k && k.nama, kelas: 'penuh' })}${bidang({ nama: 'no_wa', label: 'WhatsApp', tipe: 'tel', nilai: k && k.no_wa })}${bidang({ nama: 'email', label: 'Email', tipe: 'email', nilai: k && k.email })}${bidang({ nama: 'segmen', label: 'Segmen', nilai: (k && k.segmen) || 'Umum', ph: 'mis. Tim Panen' })}${bidang({ nama: 'tag', label: 'Tag (pisahkan koma)', nilai: k && k.tag, ph: 'pemanjat, blok-a' })}<div class="penuh">${bidang({ nama: 'catatan', label: 'Catatan', tipe: 'textarea', nilai: k && k.catatan })}</div><label class="cek penuh"><input type="checkbox" name="opt_out" ${k && k.opt_out === 'YA' ? 'checked' : ''}> Opt-out (tidak dikirimi blast)</label></div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, { label: 'Simpan', aksi: (m) => T('crm.simpan', Object.assign(nilaiForm(m.isi), k ? { id: k.id } : {}), { sesudah: ses }).then(() => { toast('Kontak disimpan.'); Router.segarkan(); }) }] });
  ctx.on('click', '[data-aksi="tambah"]', () => modalK(null));
  ctx.on('click', '[data-ubah]', (e, b) => modalK(d.data.find((k) => k.id === b.getAttribute('data-ubah'))));
  ctx.on('click', '[data-hapus]', (e, b) => { const k = d.data.find((x) => x.id === b.getAttribute('data-hapus')); konfirmasi('Hapus kontak ' + k.nama + '?', 'Riwayat interaksi tetap tersimpan di Sheets.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T('crm.hapus', { id: k.id }, { sesudah: ses }).then(() => { toast('Kontak dihapus.'); Router.segarkan(); }); }); });
  ctx.on('click', '[data-riwayat]', (e, b) => {
    const k = d.data.find((x) => x.id === b.getAttribute('data-riwayat'));
    const m = modal({ judul: 'Interaksi: ' + k.nama, lebar: 'lebar', isi: kerangka('form'), tombol: [{ label: 'Tutup', kelas: 'garis' }, { label: ikon('plus') + ' Catat interaksi', aksi: () => { tanya('Catat interaksi dengan ' + k.nama, 'Ringkasan (mis. telepon konfirmasi jadwal panen)', { ya: 'Simpan' }).then((t) => { if (t) T('crm.catat', { kontak_id: k.id, kanal: 'Telepon', ringkasan: t }).then(() => toast('Interaksi dicatat.')); }); } }] });
    API.panggil('crm.interaksi', { kontak_id: k.id }).then((rows) => { m.isi.innerHTML = rows.length ? `<div class="garis-waktu">${rows.map((r) => `<div class="gw"><div class="bul">${ikon(r.kanal === 'WA' ? 'message-circle' : r.kanal === 'EMAIL' ? 'mail' : 'phone', 'k')}</div><div><div class="kecil"><b>${esc(waktuId(r.waktu))}</b> · ${esc(r.kanal)} · ${esc(r.arah)}</div><div class="kecil">${esc(r.ringkasan)}</div><div class="mini redup">oleh ${esc(r.oleh)}</div></div></div>`).join('')}</div>` : kosong('history', 'Belum ada interaksi', 'Pesan notifikasi yang terkirim dan catatan manual akan tampil di sini.'); }).catch((er) => { m.isi.innerHTML = kosong('triangle-alert', 'Gagal memuat', esc(er.message)); });
  });
}
function renderBlast(ctx, kepala, list, crm) {
  const segmen = Array.from(new Set(crm.data.map((k) => k.segmen).filter(Boolean))).sort();
  ctx.el.innerHTML = kepala + `<div class="grid g-utama"><div class="kartu tanpa-pad"><div style="padding:14px 18px" class="h2">Riwayat Blast</div>
      ${list.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Judul</th><th class="n">Total</th><th class="n">Terkirim</th><th class="n">Gagal</th><th>Status</th><th></th></tr></thead><tbody>${list.map((b) => `<tr><td><div class="tebal kecil">${esc(b.judul)}</div><div class="mini redup">${esc(waktuId(b.tanggal))} · batch ${b.ukuran_batch}, jeda ${b.jeda_detik} dtk</div></td><td class="n">${angka(b.total)}</td><td class="n">${angka(b.terkirim)}</td><td class="n">${angka(b.gagal)}</td><td>${lencanaStatus(b.status)}</td><td class="n">${b.status === 'Berjalan' ? `<button class="tombol bahaya-garis kecil" data-henti="${esc(b.id)}">Hentikan</button>` : ''}</td></tr>`).join('')}</tbody></table></div>` : `<div style="padding:0 18px 18px">${kosong('message-circle', 'Belum ada blast', 'Kirim pengumuman (mis. jadwal panen) ke kontak CRM secara bertahap.')}</div>`}</div>
    <form class="kartu" id="form-blast" novalidate><div class="h2" style="margin-bottom:12px">Blast Baru</div><div class="form-grid">
      ${bidang({ nama: 'judul', label: 'Judul', wajib: true, ph: 'mis. Jadwal panen Januari' })}
      ${bidang({ nama: 'pesan', label: 'Isi pesan', tipe: 'textarea', wajib: true, attr: 'rows="5"', ph: 'Halo {nama}, panen berikutnya dijadwalkan …', pet: 'Penanda: {nama} {kebun}' })}
      ${bidang({ nama: 'segmen', label: 'Segmen', tipe: 'select', kosong: 'Semua segmen', pilihan: segmen })}
      ${bidang({ nama: 'tag', label: 'Tag (opsional)', ph: 'mis. pemanjat' })}
      <div class="form-grid dua">${bidang({ nama: 'batch', label: 'Ukuran batch', tipe: 'select', nilai: '10', pilihan: ['10', '20', '50'] })}${bidang({ nama: 'jeda', label: 'Jeda (detik)', tipe: 'number', nilai: '5', attr: 'min="3" max="60"' })}</div>
      <div class="catatan info" id="perkiraan">${ikon('users')}<p></p></div>
      <button class="tombol aksen" type="submit">${ikon('send')} Kirim ke antrean</button></div></form></div>`;
  const f = $('#form-blast', ctx.el);
  const hitung = () => { const v = nilaiForm(f), tag = (v.tag || '').toLowerCase(); const n = crm.data.filter((k) => k.opt_out !== 'YA' && /^08\d{8,12}$/.test(k.no_wa || '') && k.status_wa !== 'Tidak Terdaftar' && (!v.segmen || k.segmen === v.segmen) && (!tag || String(k.tag).toLowerCase().split(',').map((s) => s.trim()).indexOf(tag) >= 0)).length; $('#perkiraan p', f).textContent = 'Perkiraan penerima: ' + n + ' kontak (opt-out & nomor tidak valid dikecualikan). Pesan dikirim bertahap dengan jeda acak agar nomor aman.'; };
  hitung(); f.addEventListener('input', hitung); f.addEventListener('change', hitung);
  f.addEventListener('submit', (e) => { e.preventDefault(); const v = nilaiForm(f); konfirmasi('Kirim blast "' + (v.judul || '') + '"?', 'Pesan masuk antrean dan dikirim bertahap oleh pemicu tiap menit.', { ya: 'Kirim' }).then((y) => { if (y) sibuk($('button[type=submit]', f), T('blast.buat', v, { sesudah: [['blast.list', {}], ['crm.list', {}]] })).then((r) => { toast(r.pesan, 'info', 6000); Router.segarkan(); }).catch((er) => tampilGalat(f, er)); }); });
  ctx.on('click', '[data-henti]', (e, b) => konfirmasi('Hentikan blast?', 'Pesan yang belum terkirim dibatalkan.', { ya: 'Hentikan', bahaya: true }).then((y) => { if (y) sibuk(b, T('blast.hentikan', { id: b.getAttribute('data-henti') }, { sesudah: [['blast.list', {}], ['crm.list', {}]] })).then((r) => { toast(r.pesan); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); }));
}

/* ======================= PENGATURAN (+ MIGRASI) ======================= */
Router.daftar('pengaturan', {
  judul: 'Pengaturan', jagaForm: true,
  muat: () => [['pengaturan.get', {}]],
  render(ctx) {
    return muatHal(ctx).then(([d]) => {
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Pengaturan</h1><div class="sub-hal">Pengaturan umum aplikasi, data, dan migrasi</div></div></div>
        <div class="grid g2" style="align-items:start"><form class="kartu" id="form-set" novalidate><div class="h2" style="margin-bottom:12px">Pengaturan Umum</div><div class="form-grid">
            ${d.daftar.filter((x) => x.ubah).map((x) => bidang({ nama: x.k, label: x.ket, nilai: x.nilai, tipe: /^BATAS_|IDLE/.test(x.k) ? 'number' : x.k === 'KEEP_WARM' ? 'select' : 'text', pilihan: ['on', 'off'], ph: x.k === 'APP_URL' ? 'https://username.github.io/app-kid-bpptp-sulbar/' : '' })).join('')}
            <button class="tombol" type="submit">${ikon('save')} Simpan Pengaturan</button></div></form>
          <div class="tumpuk"><div class="kartu"><div class="h2" style="margin-bottom:6px">Logo Aplikasi</div><p class="mini redup" style="margin:0 0 12px">Tampil di halaman masuk, menu samping, dan bilah atas aplikasi. Gambar diperkecil otomatis. Ikon aplikasi yang sudah terpasang di HP tidak ikut berubah.</p>
              <div class="baris" style="gap:14px"><div class="logo-pratinjau">${d.logo ? `<img src="${esc(d.logo)}" alt="Logo aplikasi">` : ikon('tree-palm', 'b')}</div>
                <div style="display:grid;gap:8px"><button class="tombol garis" data-aksi="logo-ganti">${ikon('image')} ${d.logo ? 'Ganti logo' : 'Unggah logo'}</button>${d.logo ? `<button class="tombol hantu" data-aksi="logo-bawaan">${ikon('rotate-ccw')} Pakai logo bawaan</button>` : ''}</div></div>
              <p class="mini redup" style="margin:10px 0 0">Format PNG, JPG, atau WEBP. Disarankan gambar persegi berlatar transparan.</p></div>
            <div class="kartu"><div class="h2" style="margin-bottom:10px">Data & Sistem</div>
              <div style="display:grid;gap:8px">${d.tautan.spreadsheet ? `<a class="tombol garis" href="${esc(d.tautan.spreadsheet)}" target="_blank" rel="noopener">${ikon('table')} Buka spreadsheet database</a>` : ''}${d.tautan.folder ? `<a class="tombol garis" href="${esc(d.tautan.folder)}" target="_blank" rel="noopener">${ikon('folder-open')} Buka folder Google Drive</a>` : ''}
              <button class="tombol garis" data-aksi="segarkan">${ikon('refresh-cw')} Segarkan cache server</button></div>
              <p class="mini redup" style="margin:10px 0 0">Gunakan "Segarkan cache server" setelah mengubah data langsung di Google Sheets. Tanpa itu, perubahan manual terlihat paling lambat 1 jam.</p>
              <hr class="pemisah"><div class="kecil">Versi aplikasi: <b>${VERSI}</b> · server: <b>${esc(d.versi)}</b>${API.lastMs ? ' · respons terakhir ' + API.lastMs + ' ms' : ''}</div>
              <div class="kecil" style="margin-top:6px">Token Fonnte: ${d.rahasia.map((r) => r.ada ? `<span class="lencana l-ok">${esc(r.samar)}</span>` : '<span class="lencana l-abu">belum diisi</span>').join(' ')} <a href="#/notifikasi">atur</a></div></div>
            <div class="kartu"><div class="h2" style="margin-bottom:6px">Migrasi Data</div><p class="mini redup" style="margin:0 0 10px">Pindahkan data dari spreadsheet lama (akun Google yang sama). Spreadsheet lama hanya dibaca. Aman diulang: data dicocokkan berdasarkan kolom <code>id</code>; akun & PIN di aplikasi ini tidak ditimpa.</p>
              <div class="baris nowrap"><input class="in" id="sumber" placeholder="ID atau URL spreadsheet lama"><button class="tombol garis" data-aksi="pindai">${ikon('search', 'k')} Pindai</button></div><div id="hasil-mig" style="margin-top:12px"></div></div></div></div>`;
      const f = $('#form-set', ctx.el);
      f.addEventListener('submit', (e) => { e.preventDefault(); sibuk($('button[type=submit]', f), T('pengaturan.simpan', { nilai: nilaiForm(f) }, { sesudah: [['pengaturan.get', {}]] })).then((r) => { toast(r.pesan); Router.segarkan(); }).catch((er) => tampilGalat(f, er)); });
      ctx.on('click', '[data-aksi="segarkan"]', (e, b) => sibuk(b, API.panggil('sistem.segarkan', {})).then((r) => { Data.hapusSemua(); toast(r.pesan); }).catch((er) => toast(er.message, 'galat')));
      const simpanLogo = (data, b) => sibuk(b, T('pengaturan.logo', { data }, { sesudah: [['pengaturan.get', {}]] })).then((r) => { Merek.simpan(r.v, data); toast(r.pesan); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
      ctx.on('click', '[data-aksi="logo-ganti"]', (e, b) => pilihBerkas('image/png,image/jpeg,image/webp').then(async (fs) => {
        if (!fs[0]) return;
        try { simpanLogo(await kecilkanLogo(fs[0]), b); } catch (er) { toast(er.message || 'Gambar tidak dapat dibaca.', 'galat'); }
      }));
      ctx.on('click', '[data-aksi="logo-bawaan"]', (e, b) => konfirmasi('Pakai logo bawaan?', 'Logo yang diunggah diganti kembali dengan ikon pohon kelapa bawaan.', { ya: 'Pakai bawaan' }).then((y) => { if (y) simpanLogo('', b); }));
      ctx.on('click', '[data-aksi="pindai"]', (e, b) => {
        const sumber = $('#sumber', ctx.el).value.trim(); if (!sumber) return toast('Isi ID atau URL spreadsheet lama.', 'peringatan');
        sibuk(b, API.panggil('mig.pindai', { sumber })).then((r) => {
          const ada = r.tabel.filter((t) => t.ada);
          $('#hasil-mig', ctx.el).innerHTML = `<div class="kecil" style="margin-bottom:8px">Sumber: <b>${esc(r.sumber)}</b></div><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tabel</th><th class="n">Baru</th><th class="n">Diperbarui</th><th class="n">Dilewati</th><th></th></tr></thead><tbody>${ada.map((t) => `<tr data-tabel="${t.tabel}"><td class="kecil tebal">${t.tabel}</td><td class="n">${t.tambah}</td><td class="n">${t.perbarui}</td><td class="n">${t.lewati}</td><td class="n" data-st></td></tr>`).join('') || '<tr><td colspan="5" class="redup">Tidak ada tab yang cocok di sumber.</td></tr>'}</tbody></table></div>
            ${ada.length ? `<button class="tombol" style="margin-top:10px" data-aksi="impor">${ikon('cloud-download')} Impor semua (${ada.length} tabel)</button>` : ''}`;
          const tb = $('[data-aksi="impor"]', ctx.el);
          if (tb) tb.onclick = () => konfirmasi('Impor data?', 'Data dari spreadsheet lama ditambahkan/diperbarui di aplikasi ini. Proses per tabel.', { ya: 'Impor' }).then(async (y) => {
            if (!y) return; tb.classList.add('sibuk');
            for (const t of ada) { const sel = $(`[data-tabel="${t.tabel}"] [data-st]`, ctx.el); sel.textContent = '…'; try { const h = await T('mig.jalankan', { sumber, tabel: t.tabel }); sel.innerHTML = `<span class="ok-t">+${h.tambah} / ~${h.perbarui}</span>`; } catch (er) { sel.innerHTML = `<span class="bahaya-t">${esc(er.message)}</span>`; } }
            tb.classList.remove('sibuk'); toast('Migrasi selesai.'); segarkanBootNanti();
          });
        }).catch((er) => toast(er.message, 'galat'));
      });
    });
  }
});

/* Logo diperkecil di peramban (maks. 256 px, < 45.000 karakter) agar ringan dan muat di satu sel Sheets. */
async function kecilkanLogo(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Pilih gambar PNG, JPG, atau WEBP.');
  let src;
  try { src = await createImageBitmap(file); }
  catch (e) { src = await new Promise((ok, gagal) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => gagal(new Error('Gambar tidak dapat dibuka.')); im.src = URL.createObjectURL(file); }); }
  for (const maks of [256, 192, 160, 128, 96]) {
    const r = Math.min(1, maks / Math.max(src.width, src.height)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(src.width * r)); c.height = Math.max(1, Math.round(src.height * r));
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    let url = c.toDataURL('image/png');
    if (url.length > 45000) { const w = c.toDataURL('image/webp', 0.9); if (/^data:image\/webp/.test(w)) url = w; }
    if (url.length <= 45000) return url;
  }
  throw new Error('Gambar terlalu rumit untuk dijadikan logo. Coba gambar yang lebih sederhana.');
}

/* ======================= AKUN SAYA ======================= */
Router.daftar('akun', {
  judul: 'Akun Saya',
  render(ctx) {
    const me = Sesi.me;
    ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Akun Saya</h1></div></div>
      <div class="grid g2" style="align-items:start"><div class="kartu"><div class="baris nowrap" style="gap:14px"><div class="avatar" style="width:56px;height:56px;font-size:18px">${esc(inisial(me.nama))}</div><div><div class="h2">${esc(me.nama)}</div><div class="redup kecil">${esc(me.peranLabel)}${me.username ? ' · ' + esc(me.username) : ''}</div></div></div>
          <hr class="pemisah"><div style="display:grid;gap:8px"><button class="tombol garis" data-pasang-tombol>${ikon('smartphone')} Pasang aplikasi di HP</button><button class="tombol bahaya-garis" data-keluar>${ikon('log-out')} Keluar</button></div>
          <p class="mini redup" style="margin:12px 0 0">Versi ${VERSI}. Sesi berakhir otomatis setelah ${Aktivitas.menit()} menit tidak dipakai.</p></div>
        <form class="kartu" id="form-pin" novalidate><div class="h2" style="margin-bottom:12px">Ganti PIN / Kata Sandi</div><div class="form-grid">
          ${bidang({ nama: 'lama', label: 'PIN / kata sandi lama', tipe: 'password', wajib: true, attr: 'autocomplete="current-password"' })}
          ${bidang({ nama: 'baru', label: 'PIN / kata sandi baru', tipe: 'password', wajib: true, pet: 'Minimal 6 karakter', attr: 'autocomplete="new-password"' })}
          ${bidang({ nama: 'ulang', label: 'Ulangi PIN baru', tipe: 'password', wajib: true, attr: 'autocomplete="new-password"' })}
          <button class="tombol" type="submit">${ikon('key-round')} Ganti PIN</button></div></form></div>`;
    const f = $('#form-pin', ctx.el);
    f.addEventListener('submit', (e) => {
      e.preventDefault(); const v = nilaiForm(f);
      if (v.baru !== v.ulang) return tampilGalat(f, { fields: { ulang: 'PIN baru dan ulangannya tidak sama.' } });
      sibuk($('button[type=submit]', f), T('auth.gantiPin', { lama: v.lama, baru: v.baru })).then((r) => { toast(r.pesan); f.reset(); }).catch((er) => tampilGalat(f, er));
    });
  }
});
