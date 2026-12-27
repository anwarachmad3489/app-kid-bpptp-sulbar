/* hal-kebun.js — Dokumen Kebun, Pemeliharaan Tanaman, Laporan Hama & Penyakit, Data Pohon & Status PIT. */
'use strict';

function lokasiTeks(r) { return r.cakupan === 'Per Pohon' ? 'Pohon #' + r.pohon + ' (Blok ' + r.blok + ')' : r.cakupan === 'Per Blok' ? 'Blok ' + r.blok : 'Seluruh kebun'; }
function formCakupan(v) {
  v = v || {}; const c = v.cakupan || 'Per Pohon';
  return `<div class="bidang penuh"><span>Cakupan <i>*</i></span><div class="segmen penuh" data-cakupan-grup>${['Per Pohon', 'Per Blok', 'Per Kebun'].map((x) => `<button type="button" data-cakupan="${x}" class="${c === x ? 'aktif' : ''}">${x}</button>`).join('')}</div><input type="hidden" name="cakupan" value="${esc(c)}"><small class="galat" data-galat="cakupan"></small></div>
    <div data-untuk="Per Pohon" ${c === 'Per Pohon' ? '' : 'hidden'}>${bidang({ nama: 'pohon', label: 'Nomor pohon (1–293)', tipe: 'number', nilai: v.pohon, attr: 'min="1" max="293" data-cek-pohon' })}<div class="baris mini" data-info-pohon style="margin-top:4px"></div></div>
    <div data-untuk="Per Blok" ${c === 'Per Blok' ? '' : 'hidden'}>${bidang({ nama: 'blok', label: 'Blok', tipe: 'select', nilai: v.blok || 'A', pilihan: [{ v: 'A', l: 'Blok A (1–76)' }, { v: 'B', l: 'Blok B (77–159)' }, { v: 'C', l: 'Blok C (160–293)' }] })}</div>`;
}
function pasangCakupan(root) {
  const upd = () => { const i = $('[data-cek-pohon]', root); if (!i) return; const n = Number(i.value), ok = Number.isInteger(n) && n >= 1 && n <= 293; const info = $('[data-info-pohon]', root); if (info) info.innerHTML = ok ? `<span class="lencana l-hijau">Blok ${blokDari(n)}</span>${Sesi.pitSet()[n] ? lencanaPit() : ''}` : ''; };
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-cakupan]'); if (!b) return;
    const c = b.getAttribute('data-cakupan'); $('[name="cakupan"]', root).value = c;
    $$('[data-cakupan]', root).forEach((x) => x.classList.toggle('aktif', x === b));
    $$('[data-untuk]', root).forEach((x) => { x.hidden = x.getAttribute('data-untuk') !== c; });
  });
  root.addEventListener('input', (e) => { if (e.target.hasAttribute('data-cek-pohon')) upd(); });
  upd();
}

/* ======================= DOKUMEN KEBUN ======================= */
Router.daftar('dokumen', {
  judul: 'Dokumen Kebun',
  muat: () => [['dok.list', {}]],
  render(ctx) {
    const st = ctx.st;
    return muatHal(ctx).then(([dl]) => {
      const bisa = Sesi.adalah('koordinator', 'admin'), kat = Sesi.pil().kategoriDokumen || [];
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Dokumen Kebun</h1><div class="sub-hal">Sertifikat, peta, dan SK Kebun Induk Darma · lihat dan unduh</div></div>
          ${bisa ? `<div class="aksi"><button class="tombol aksen" data-aksi="unggah">${ikon('upload')} Unggah PDF</button></div>` : ''}</div>
        <div class="kartu rata" style="padding:12px;margin-bottom:16px;display:grid;gap:10px"><div class="in-ikon">${ikon('search')}<input class="in" id="cari" type="search" placeholder="Cari judul atau nomor dokumen…" value="${esc(st.cari || '')}"></div>
          <div class="chips">${[''].concat(kat).map((k) => `<button class="chip ${(st.kat || '') === k ? 'aktif' : ''}" data-kat="${esc(k)}">${esc(k || 'Semua')}</button>`).join('')}</div></div>
        <div id="daftar-dok"></div>`;
      const gambar = () => {
        const q = (st.cari || '').toLowerCase();
        const rows = dl.data.filter((d) => (!st.kat || d.kategori === st.kat) && (!q || (d.judul + ' ' + d.nomor).toLowerCase().indexOf(q) >= 0));
        $('#daftar-dok', ctx.el).innerHTML = rows.length ? `<div class="mini redup" style="margin-bottom:10px">Menampilkan ${rows.length} dokumen</div><div class="grid g3">${rows.map((d) => `<div class="kartu" style="display:grid;gap:10px;align-content:start">
            <div class="baris nowrap" style="align-items:flex-start"><div class="dok-ikon">${ikon('file-text')}</div><div style="min-width:0"><span class="lencana ${d.kategori === 'Sertifikat Kebun' ? 'l-ok' : d.kategori === 'Peta Kebun' ? 'l-oranye' : d.kategori.indexOf('SK') === 0 ? 'l-pit' : 'l-abu'}">${esc(d.kategori)}</span><div class="tebal" style="margin-top:6px">${esc(d.judul)}</div></div></div>
            <div class="meta kecil redup" style="display:grid;gap:3px">${d.nomor || d.tanggal ? `<span>${ikon('file', 'k')} ${esc(d.nomor || '-')}${d.tanggal ? ' · ' + esc(tglId(d.tanggal)) : ''}</span>` : ''}<span>${ikon('user-round', 'k')} ${esc(d.pengunggah)} · ${esc(tglId(d.waktu))} · ${ukuranBerkas(d.ukuran)}</span>${d.keterangan ? `<span>${esc(d.keterangan)}</span>` : ''}</div>
            <div class="baris"><button class="tombol kecil" data-lihat="${esc(d.id)}">${ikon('eye', 'k')} Lihat</button><button class="tombol garis kecil" data-unduh="${esc(d.id)}">${ikon('download', 'k')} Unduh</button>
              ${d.bisaUbah ? `<button class="tombol hantu kecil ikon dorong" data-ubah="${esc(d.id)}" aria-label="Ubah keterangan">${ikon('pencil', 'k')}</button><button class="tombol hantu kecil ikon" data-hapus="${esc(d.id)}" aria-label="Hapus" style="color:var(--bahaya)">${ikon('trash-2', 'k')}</button>` : ''}</div></div>`).join('')}</div>`
          : `<div class="kartu">${kosong('folder-open', dl.data.length ? 'Tidak ada yang cocok' : 'Belum ada dokumen', dl.data.length ? 'Ubah kata kunci atau kategori.' : 'Koordinator atau Admin dapat mengunggah sertifikat, peta, dan SK kebun (PDF).')}</div>`;
      };
      gambar();
      ctx.on('input', '#cari', (e, i) => { st.cari = i.value; gambar(); });
      ctx.on('click', '[data-kat]', (e, b) => { st.kat = b.getAttribute('data-kat'); $$('[data-kat]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); gambar(); });
      const ambil = (id, btn) => sibuk(btn, API.panggil('dok.unduh', { id }));
      /* Lihat: PDF langsung terbuka di tab baru (tanpa jendela perantara) */
      ctx.on('click', '[data-lihat]', (e, b) => { const d = dl.data.find((x) => x.id === b.getAttribute('data-lihat')); bukaPdfTab(d.id, d.judul, () => API.panggil('dok.unduh', { id: d.id }), b); });
      ctx.on('click', '[data-unduh]', (e, b) => ambil(b.getAttribute('data-unduh'), b).then((f) => unduhB64(f.nama, f.mime, f.data)).catch((er) => toast(er.message, 'galat')));
      ctx.on('click', '[data-hapus]', (e, b) => { const d = dl.data.find((x) => x.id === b.getAttribute('data-hapus')); konfirmasi('Hapus dokumen?', '<b>' + esc(d.judul) + '</b> akan dihapus dari daftar dan berkasnya dipindahkan ke sampah Drive.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T('dok.hapus', { id: d.id }, { sesudah: [['dok.list', {}]] }).then(() => { toast('Dokumen dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); }); });
      ctx.on('click', '[data-ubah]', (e, b) => { const d = dl.data.find((x) => x.id === b.getAttribute('data-ubah')); modalDokumen(d); });
      ctx.on('click', '[data-aksi="unggah"]', () => modalDokumen(null));
    });
  }
});
function modalDokumen(d) {
  let file = null; const batas = Number(Sesi.set('BATAS_PDF_MB') || 10);
  const m = modal({
    judul: d ? 'Ubah Keterangan Dokumen' : 'Unggah Dokumen Baru',
    isi: `<div class="form-grid">${d ? '' : `<div class="zona-unggah" data-pilih>${ikon('file-text', 'xl')}<div class="tebal" style="color:var(--teks)" data-nama-file>Pilih atau seret file PDF ke sini</div><div class="mini">Hanya PDF, maksimal ${batas} MB</div></div><small class="galat" data-galat="file"></small>`}
      ${bidang({ nama: 'judul', label: 'Judul dokumen', wajib: true, nilai: d && d.judul, ph: 'mis. Sertifikat Kelayakan Kebun Induk Kelapa Dalam' })}
      ${bidang({ nama: 'kategori', label: 'Kategori', tipe: 'select', wajib: true, nilai: d && d.kategori, pilihan: Sesi.pil().kategoriDokumen || [] })}
      <div class="form-grid dua">${bidang({ nama: 'nomor', label: 'Nomor dokumen (opsional)', nilai: d && d.nomor })}${bidang({ nama: 'tanggal', label: 'Tanggal dokumen (opsional)', tipe: 'date', nilai: d && d.tanggal })}</div>
      ${bidang({ nama: 'keterangan', label: 'Keterangan (opsional)', tipe: 'textarea', nilai: d && d.keterangan })}</div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, { label: d ? 'Simpan' : ikon('upload') + ' Unggah', aksi: async (mm) => {
      const v = nilaiForm(mm.isi);
      if (d) return T('dok.ubah', Object.assign({ id: d.id }, v), { sesudah: [['dok.list', {}]] }).then(() => { toast('Keterangan dokumen disimpan.'); Router.segarkan(); });
      if (!file) { tampilGalat(mm.isi, { fields: { file: 'Pilih file PDF terlebih dahulu.' } }); return false; }
      v.file = { data: await bacaDataUrl(file), nama: file.name };
      return T('dok.unggah', v, { sesudah: [['dok.list', {}]] }).then(() => { toast('Dokumen diunggah.'); Router.segarkan(); });
    } }]
  });
  if (d) return;
  const pilih = (f) => {
    if (!f) return;
    if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return tampilGalat(m.isi, { fields: { file: 'Format file tidak valid. Hanya PDF yang diterima.' } });
    if (f.size > batas * 1048576) return tampilGalat(m.isi, { fields: { file: 'Ukuran file ' + ukuranBerkas(f.size) + ' melebihi batas ' + batas + ' MB.' } });
    file = f; tampilGalat(m.isi, null); $('[data-nama-file]', m.isi).textContent = f.name + ' (' + ukuranBerkas(f.size) + ')';
    const j = $('[name="judul"]', m.isi); if (!j.value) j.value = f.name.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');
  };
  const z = $('[data-pilih]', m.isi);
  z.onclick = () => pilihBerkas('application/pdf,.pdf').then((fs) => pilih(fs[0]));
  z.addEventListener('dragover', (e) => { e.preventDefault(); z.classList.add('seret'); });
  z.addEventListener('dragleave', () => z.classList.remove('seret'));
  z.addEventListener('drop', (e) => { e.preventDefault(); z.classList.remove('seret'); pilih((e.dataTransfer.files || [])[0]); });
}

/* ======================= PEMELIHARAAN TANAMAN ======================= */
function kunciPml(st) { const f = st.filter || {}; return { dari: f.dari || '', sampai: f.sampai || '', jenis: f.jenis || '', blok: f.blok || '', pohon: f.pohon || '' }; }
Router.daftar('pemeliharaan', {
  judul: 'Pemeliharaan', jagaForm: true,
  muat: (q, st) => {
    st = st || {}; q = q || {};
    const tab = q.serangan || q.tab === 'input' ? 'input' : (st.tab || (Sesi.adalah('kasi', 'kupt') ? 'riwayat' : 'input'));
    if (tab === 'riwayat') return [['pml.list', kunciPml(st)]];
    if (tab === 'laporan') return [['pml.laporan', { tahun: st.tahunLap || String(new Date().getFullYear()), bulan: st.bulanLap || '' }]];
    return q.serangan ? [['opt.detail', { id: q.serangan }]] : [];
  },
  render(ctx) {
    const st = ctx.st, q = ctx.q, bisaInput = Sesi.adalah('pencatat', 'koordinator', 'popt', 'perbenihan', 'admin');
    st.tab = q.serangan || q.tab === 'input' ? 'input' : (st.tab || (bisaInput ? 'input' : 'riwayat'));
    if (!bisaInput && st.tab === 'input') st.tab = 'riwayat';
    return muatHal(ctx).then((hasil) => {
      const kepala = `<div class="kepala-hal"><div><h1 class="judul-hal">Pemeliharaan Tanaman</h1><div class="sub-hal">Pemupukan, pengendalian OPT, dan kegiatan lain per pohon, blok, atau kebun</div></div></div>
        <div class="tab-garis">${(bisaInput ? [['input', 'circle-plus', 'Input Kegiatan']] : []).concat([['riwayat', 'history', 'Riwayat'], ['laporan', 'chart-column', 'Laporan']]).map((t) => `<button data-tab="${t[0]}" class="${st.tab === t[0] ? 'aktif' : ''}">${ikon(t[1], 'k')}${t[2]}</button>`).join('')}</div>`;
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.getAttribute('data-tab'); st.edit = null; if (q.serangan || q.tab) Router.ke('pemeliharaan'); else Router.segarkan(); });
      if (st.tab === 'input') return renderInputPml(ctx, kepala, q.serangan ? hasil[0] : null);
      if (st.tab === 'riwayat') return renderRiwayatPml(ctx, kepala, hasil[0]);
      return renderLaporanPml(ctx, kepala, hasil[0]);
    });
  }
});
function renderInputPml(ctx, kepala, opt) {
  const st = ctx.st, e = st.edit || null, popt = Sesi.adalah('popt');
  const s = opt ? opt.serangan : null;
  const v = e || (s ? { jenis: 'Pengendalian OPT', cakupan: s.cakupan, pohon: s.pohon, blok: s.blok, tanggal: hariIni() } : { tanggal: hariIni(), jenis: popt ? 'Pengendalian OPT' : 'Pemupukan', cakupan: 'Per Pohon' });
  const jenisList = popt || s ? ['Pengendalian OPT'] : (Sesi.pil().jenisPml || []);
  ctx.el.innerHTML = kepala + `<form class="kartu" id="form-pml" style="max-width:760px" novalidate>
    ${s ? `<div class="catatan info" style="margin-bottom:14px">${ikon('bug')}<p>Tindak lanjut laporan <b>${esc(s.nama_opt)}</b> (${esc(s.jenis)}, ${esc(s.tingkat)}) di ${esc(s.lokasi)}. Status laporan berubah menjadi <b>Sudah Ditindaklanjuti</b> setelah disimpan.</p></div>` : ''}
    ${e ? `<div class="catatan peringatan" style="margin-bottom:14px">${ikon('pencil')}<p>Mengubah catatan ${esc(tglId(e.tanggal))}. <a href="#" data-batal-edit>Batalkan ubah</a></p></div>` : ''}
    <div class="form-grid dua">
      ${bidang({ nama: 'tanggal', label: 'Tanggal kegiatan', tipe: 'date', wajib: true, nilai: v.tanggal, attr: 'max="' + hariIni() + '"' })}
      ${bidang({ nama: 'jenis', label: 'Jenis kegiatan', tipe: 'select', wajib: true, nilai: v.jenis, pilihan: jenisList, attr: jenisList.length === 1 ? 'disabled' : '' })}
      <div data-jenis-lain class="penuh" ${v.jenis === 'Kegiatan Lain' ? '' : 'hidden'}>${bidang({ nama: 'jenis_lain', label: 'Nama kegiatan lain', nilai: v.jenis_lain, ph: 'mis. Sanitasi kebun, penyiangan' })}</div>
      ${formCakupan(v)}
      <div class="penuh">${bidang({ nama: 'uraian', label: 'Uraian kegiatan', tipe: 'textarea', wajib: true, nilai: v.uraian, ph: 'mis. NPK 1 kg/pohon ditabur melingkar; atau jenis OPT dan cara pengendaliannya' })}</div>
      ${bidang({ nama: 'pelaksana', label: 'Pelaksana', nilai: v.pelaksana, ph: 'Nama petugas / regu' })}
      ${bidang({ nama: 'keterangan', label: 'Keterangan (opsional)', nilai: v.keterangan })}
    </div>
    <div class="baris akhir" style="margin-top:16px"><button class="tombol aksen besar" type="submit">${ikon('save')} ${e ? 'Simpan Perubahan' : 'Simpan Kegiatan'}</button></div></form>`;
  const f = $('#form-pml', ctx.el);
  pasangCakupan(f);
  f.addEventListener('change', (ev) => { if (ev.target.name === 'jenis') $('[data-jenis-lain]', f).hidden = ev.target.value !== 'Kegiatan Lain'; });
  const bt = $('[data-batal-edit]', f); if (bt) bt.onclick = (ev) => { ev.preventDefault(); st.edit = null; st.tab = 'riwayat'; Router.segarkan(); };
  f.addEventListener('submit', (ev) => {
    ev.preventDefault();
    const p = nilaiForm(f); p.jenis = jenisList.length === 1 ? jenisList[0] : p.jenis;
    if (e) p.id = e.id; if (s) p.serangan_id = s.id; else if (e && e.serangan_id) p.serangan_id = e.serangan_id;
    sibuk($('button[type=submit]', f), T('pml.simpan', p, { sesudah: s ? [['opt.detail', { id: s.id }], ['pml.list', kunciPml(st)]] : [['pml.list', kunciPml(st)]] })).then(() => {
      toast(e ? 'Perubahan disimpan.' : 'Kegiatan pemeliharaan tersimpan.');
      st.edit = null;
      if (s) Router.ke('serangan', { id: s.id }); else { st.tab = 'riwayat'; Router.ke('pemeliharaan'); }
    }).catch((er) => tampilGalat(f, er));
  });
}
function renderRiwayatPml(ctx, kepala, d) {
  const st = ctx.st, f = st.filter = st.filter || {};
  ctx.el.innerHTML = kepala + `<form class="kartu rata" id="filter" style="padding:12px;margin-bottom:16px"><div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));align-items:end">
      ${bidang({ nama: 'dari', label: 'Dari', tipe: 'date', nilai: f.dari })}${bidang({ nama: 'sampai', label: 'Sampai', tipe: 'date', nilai: f.sampai })}
      ${bidang({ nama: 'jenis', label: 'Jenis', tipe: 'select', kosong: 'Semua jenis', nilai: f.jenis, pilihan: Sesi.pil().jenisPml || [] })}
      ${bidang({ nama: 'blok', label: 'Blok', tipe: 'select', kosong: 'Semua blok', nilai: f.blok, pilihan: ['A', 'B', 'C'] })}
      ${bidang({ nama: 'pohon', label: 'Nomor pohon', tipe: 'number', nilai: f.pohon, attr: 'min="1" max="293"' })}
      <div class="baris"><button class="tombol" type="submit">${ikon('filter', 'k')} Terapkan</button><button class="tombol hantu" type="button" data-reset>Reset</button></div></div>
      ${f.pohon ? `<p class="mini redup" style="margin:8px 0 0">Riwayat pohon #${esc(f.pohon)} termasuk kegiatan per blok ${blokDari(f.pohon)} dan per kebun yang berlaku untuk pohon ini.</p>` : ''}</form>
    ${d.data.length ? `<div class="kartu"><div class="garis-waktu">${d.data.map((r) => `<div class="gw"><div class="bul">${ikon(r.jenis === 'Pemupukan' ? 'sprout' : r.jenis === 'Pengendalian OPT' ? 'bug' : 'leaf', 'k')}</div>
      <div><div class="baris"><b>${esc(r.jenis_lain || r.jenis)}</b><span class="lencana ${r.jenis === 'Pemupukan' ? 'l-ok' : r.jenis === 'Pengendalian OPT' ? 'l-oranye' : 'l-abu'}">${esc(lokasiTeks(r))}</span>${r.pit ? '<span class="lencana l-pit">PIT</span>' : ''}${r.serangan_id ? `<a class="lencana l-merah" href="#/serangan?id=${encodeURIComponent(r.serangan_id)}" style="text-decoration:none">Tindak lanjut</a>` : ''}<span class="mini redup dorong">${esc(tglId(r.tanggal))}</span></div>
      <div class="kecil" style="margin-top:4px">${esc(r.uraian)}</div><div class="mini redup">${r.pelaksana ? 'Pelaksana: ' + esc(r.pelaksana) + ' · ' : ''}Dicatat ${esc(r.dicatat_oleh)}${r.keterangan ? ' · ' + esc(r.keterangan) : ''}</div>
      ${r.bisaUbah ? `<div class="baris" style="margin-top:6px"><button class="tombol garis kecil" data-ubah="${esc(r.id)}">${ikon('pencil', 'k')} Edit</button><button class="tombol hantu kecil" style="color:var(--bahaya)" data-hapus="${esc(r.id)}">${ikon('trash-2', 'k')} Hapus</button></div>` : ''}</div></div>`).join('')}</div></div>`
      : `<div class="kartu">${kosong('sprout', 'Belum ada kegiatan', 'Tidak ada catatan pemeliharaan untuk filter ini.')}</div>`}`;
  ctx.on('submit', '#filter', (e, fm) => { e.preventDefault(); st.filter = nilaiForm(fm); Router.segarkan(); });
  ctx.on('click', '[data-reset]', () => { st.filter = {}; Router.segarkan(); });
  ctx.on('click', '[data-ubah]', (e, b) => { st.edit = d.data.find((x) => x.id === b.getAttribute('data-ubah')); st.tab = 'input'; Router.segarkan(); });
  ctx.on('click', '[data-hapus]', (e, b) => konfirmasi('Hapus catatan pemeliharaan?', 'Catatan akan dihapus dan tercatat di log aktivitas.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T('pml.hapus', { id: b.getAttribute('data-hapus') }, { sesudah: [['pml.list', kunciPml(st)]] }).then(() => { toast('Catatan dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); }));
}
function renderLaporanPml(ctx, kepala, d) {
  const st = ctx.st;
  ctx.el.innerHTML = kepala + `<div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris">
      <label class="baris kecil">Tahun <select class="in" id="t" style="width:auto">${pilihanTahun([d.tahun], d.tahun)}</select></label>
      <label class="baris kecil">Bulan <select class="in" id="b" style="width:auto"><option value="">Semua bulan</option>${BULAN.map((n, i) => `<option value="${i + 1}"${String(i + 1) === String(d.bulan) ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <button class="tombol dorong" data-aksi="pdf">${ikon('download')} Unduh PDF</button></div></div>
    <div class="grid g4">${[['Total kegiatan', d.total, 'clipboard-list'], ['Pemupukan', d.perJenis.Pemupukan || 0, 'sprout'], ['Pengendalian OPT', d.perJenis['Pengendalian OPT'] || 0, 'bug'], ['Kegiatan lain', d.perJenis['Kegiatan Lain'] || 0, 'leaf']].map((x) => `<div class="kartu stat"><span class="ik-sudut">${ikon(x[2])}</span><span class="lbl">${x[0]}</span><b>${angka(x[1])}</b></div>`).join('')}</div>
    <div class="grid g-utama" style="margin-top:16px"><div class="kartu"><div class="h2" style="margin-bottom:10px">Kegiatan per Bulan ${esc(d.tahun)}</div>${grafikBatang(d.perBulan.map((b) => ({ label: b.bulan, a: b.Pemupukan, b: b['Pengendalian OPT'], c: b['Kegiatan Lain'] })), ['a', 'b', 'c'], ['#2F6B4F', '#D97706', '#94A3B8'], { legenda: ['Pemupukan', 'Pengendalian OPT', 'Kegiatan lain'] })}</div>
      <div class="kartu"><div class="h2" style="margin-bottom:10px">Per Blok</div>${[['Blok A', d.perBlok.A], ['Blok B', d.perBlok.B], ['Blok C', d.perBlok.C], ['Seluruh kebun', d.perBlok.Kebun]].map((x) => `<div class="baris antara" style="padding:8px 0;border-bottom:1px solid var(--garis)"><span>${x[0]}</span><b class="angka">${angka(x[1])} kegiatan</b></div>`).join('')}</div></div>`;
  ctx.on('change', '#t', (e, s) => { st.tahunLap = s.value; Router.segarkan(); });
  ctx.on('change', '#b', (e, s) => { st.bulanLap = s.value; Router.segarkan(); });
  ctx.on('click', '[data-aksi="pdf"]', (e, b) => Cetak.cetak('lap_pml', Object.assign({ subjudul: 'Periode ' + (d.bulan ? BULAN[d.bulan - 1] + ' ' : '') + d.tahun }, d), b));
}

/* ======================= HAMA & PENYAKIT ======================= */
function kunciOpt(st) { const f = st.f || {}; return { status: st.status || '', jenis: f.jenis || '', tingkat: f.tingkat || '', blok: f.blok || '', pohon: f.pohon || '', dari: f.dari || '', sampai: f.sampai || '' }; }
Router.daftar('serangan', {
  judul: 'Hama & Penyakit', jagaForm: true,
  muat: (q, st) => { q = q || {}; st = st || {}; if (q.id) return [['opt.detail', { id: q.id }]]; if (q.ubah) return [['opt.detail', { id: q.ubah }]]; if (q.baru) return []; return [['opt.list', kunciOpt(st)]]; },
  render(ctx) {
    if (ctx.q.baru || ctx.q.ubah) return muatHal(ctx).then((h) => renderFormOpt(ctx, h[0] ? h[0].serangan : null));
    if (ctx.q.id) return muatHal(ctx).then(([d]) => renderDetailOpt(ctx, d));
    const st = ctx.st, bisaLapor = Sesi.adalah('koordinator', 'popt', 'perbenihan', 'admin'), bisaTl = bisaLapor, bisaSelesai = Sesi.adalah('koordinator', 'popt', 'admin');
    return muatHal(ctx).then(([d]) => {
      const f = st.f || {};
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Laporan Hama & Penyakit</h1><div class="sub-hal">Pantau serangan, tingkat keparahan, dan tindak lanjut lapangan</div></div>
          <div class="aksi"><button class="tombol garis" data-aksi="pdf">${ikon('download')} PDF</button>${bisaLapor ? `<a class="tombol aksen" href="#/serangan?baru=1">${ikon('plus')} Lapor</a>` : ''}</div></div>
        <div class="chips" style="margin-bottom:12px">${[['', 'Semua'], ['Belum Ditindaklanjuti', 'Belum ditindaklanjuti (' + d.hitung.belum + ')'], ['Sudah Ditindaklanjuti', 'Sudah ditindaklanjuti (' + d.hitung.sudah + ')'], ['Selesai', 'Selesai (' + d.hitung.selesai + ')']].map((c) => `<button class="chip ${(st.status || '') === c[0] ? 'aktif' : ''}" data-status="${esc(c[0])}">${esc(c[1])}</button>`).join('')}</div>
        <details class="akordeon" style="margin-bottom:16px" ${Object.values(f).some(Boolean) ? 'open' : ''}><summary>${ikon('filter', 'k')} Filter lain</summary><form class="ak-isi" id="filter"><div class="form-grid" style="grid-template-columns:repeat(auto-fit,minmax(140px,1fr));align-items:end">
          ${bidang({ nama: 'jenis', label: 'Jenis', tipe: 'select', kosong: 'Semua', nilai: f.jenis, pilihan: ['Hama', 'Penyakit'] })}${bidang({ nama: 'tingkat', label: 'Tingkat', tipe: 'select', kosong: 'Semua', nilai: f.tingkat, pilihan: ['Ringan', 'Sedang', 'Berat'] })}
          ${bidang({ nama: 'blok', label: 'Blok', tipe: 'select', kosong: 'Semua', nilai: f.blok, pilihan: ['A', 'B', 'C'] })}${bidang({ nama: 'pohon', label: 'Nomor pohon', tipe: 'number', nilai: f.pohon })}
          ${bidang({ nama: 'dari', label: 'Dari', tipe: 'date', nilai: f.dari })}${bidang({ nama: 'sampai', label: 'Sampai', tipe: 'date', nilai: f.sampai })}
          <div class="baris"><button class="tombol kecil" type="submit">Terapkan</button><button class="tombol hantu kecil" type="button" data-reset>Reset</button></div></div></form></details>
        ${d.data.length ? `<div class="grid g2">${d.data.map((r) => `<div class="item ${r.prioritas ? 'prioritas' : ''}">
            <div class="atas">${lencanaStatus(r.tingkat)}${lencanaStatus(r.status)}${r.pit ? lencanaPit() : ''}<span class="lencana l-abu dorong">${esc(r.jenis)}</span></div>
            <div class="baris nowrap" style="align-items:flex-start;gap:12px">${r.foto_thumb_id ? `<img data-thumb="${esc(r.foto_thumb_id)}" alt="" style="width:64px;height:64px;border-radius:10px;object-fit:cover;background:var(--permukaan-2);flex-shrink:0">` : ''}
              <div style="min-width:0"><a href="#/serangan?id=${encodeURIComponent(r.id)}" class="tebal" style="color:var(--teks);text-decoration:none;font-size:16px">${esc(r.nama_opt)}</a>
              <div class="meta" style="margin-top:4px"><span>${ikon('map-pin', 'k')}${esc(r.lokasi)}</span><span>${ikon('calendar', 'k')}${esc(tglId(r.tanggal))}</span><span>${ikon('user-round', 'k')}${esc(r.pelapor)}</span><span>${ikon('clipboard-check', 'k')}${r.tindakLanjut} tindak lanjut</span></div></div></div>
            <div class="baris akhir"><a class="tombol garis kecil" href="#/serangan?id=${encodeURIComponent(r.id)}">Detail</a>
              ${bisaTl && r.status !== 'Selesai' ? `<a class="tombol garis kecil" href="#/pemeliharaan?tab=input&serangan=${encodeURIComponent(r.id)}">${ikon('clipboard-check', 'k')} Catat Tindak Lanjut</a>` : ''}${bisaSelesai && r.status !== 'Selesai' ? `<button class="tombol kecil" data-selesai="${esc(r.id)}">${ikon('circle-check', 'k')} Tandai Selesai</button>` : ''}</div></div>`).join('')}</div>`
          : `<div class="kartu">${kosong('bug', 'Tidak ada laporan', st.status || Object.values(f).some(Boolean) ? 'Tidak ada laporan untuk filter ini.' : 'Belum ada serangan hama atau penyakit yang dilaporkan.', bisaLapor ? `<a class="tombol aksen" href="#/serangan?baru=1">${ikon('plus')} Lapor Serangan</a>` : '')}</div>`}`;
      ctx.on('click', '[data-status]', (e, b) => { st.status = b.getAttribute('data-status'); Router.segarkan(); });
      ctx.on('submit', '#filter', (e, fm) => { e.preventDefault(); st.f = nilaiForm(fm); Router.segarkan(); });
      ctx.on('click', '[data-reset]', () => { st.f = {}; Router.segarkan(); });
      ctx.on('click', '[data-selesai]', (e, b) => ubahStatusOpt(b.getAttribute('data-selesai'), 'Selesai', b, [['opt.list', kunciOpt(st)]]));
      ctx.on('click', '[data-aksi="pdf"]', (e, b) => Cetak.cetak('lap_opt', Object.assign({ filter: (st.status || 'Semua status') + (Object.values(f).some(Boolean) ? ' · filter tambahan' : ''), subjudul: 'Per ' + tglId(hariIni()) }, d), b));
    });
  }
});
function ubahStatusOpt(id, status, btn, sesudah) {
  const teks = status === 'Selesai' ? ['Tandai laporan sebagai Selesai?', 'Serangan dianggap sudah tertangani. Laporan tetap tersimpan sebagai riwayat.', 'Tandai Selesai'] : ['Buka kembali laporan?', 'Status kembali menjadi aktif untuk ditindaklanjuti.', 'Buka kembali'];
  konfirmasi(teks[0], teks[1], { ya: teks[2] }).then((y) => { if (y) sibuk(btn, T('opt.status', { id, status }, { sesudah })).then(() => { toast('Status laporan diperbarui.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); });
}
function renderDetailOpt(ctx, d) {
  const r = d.serangan, bisaTl = Sesi.adalah('koordinator', 'popt', 'perbenihan', 'admin'), bisaSelesai = Sesi.adalah('koordinator', 'popt', 'admin'), koord = Sesi.adalah('koordinator', 'admin');
  ctx.el.innerHTML = `<div class="kepala-hal"><div><a href="#/serangan" class="kecil" style="text-decoration:none">${ikon('chevron-left', 'k')} Semua laporan</a><h1 class="judul-hal" style="margin-top:4px">${esc(r.nama_opt)}</h1>
      <div class="baris" style="margin-top:6px">${lencanaStatus(r.tingkat)}${lencanaStatus(r.status)}${r.pit ? lencanaPit() : ''}<span class="lencana l-abu">${esc(r.jenis)}</span></div></div>
      <div class="aksi">${r.bisaUbah ? `<a class="tombol garis" href="#/serangan?ubah=${encodeURIComponent(r.id)}">${ikon('pencil')} Edit</a>` : ''}${bisaTl && r.status !== 'Selesai' ? `<a class="tombol aksen" href="#/pemeliharaan?tab=input&serangan=${encodeURIComponent(r.id)}">${ikon('clipboard-check')} Catat Tindak Lanjut</a>` : ''}</div></div>
    <div class="grid g-utama"><div class="tumpuk">
      <div class="kartu"><div class="grid g2">${[['Lokasi', r.lokasi], ['Tanggal temuan', tglId(r.tanggal, true)], ['Pelapor', r.pelapor], ['Dilaporkan', waktuId(r.waktu)], ['Cakupan', r.cakupan], ['Tingkat serangan', r.tingkat]].map((x) => `<div><div class="mini redup">${x[0]}</div><div class="tebal">${esc(x[1])}</div></div>`).join('')}</div>
        ${r.keterangan ? `<hr class="pemisah"><div class="mini redup">Keterangan</div><p style="margin:4px 0 0">${esc(r.keterangan)}</p>` : ''}
        ${r.status === 'Selesai' ? `<div class="catatan ok" style="margin-top:14px">${ikon('circle-check')}<p>Selesai oleh ${esc(r.selesai_oleh)} pada ${esc(tglId(r.selesai_tanggal))}.</p></div>` : ''}</div>
      <div class="kartu"><div class="kartu-kepala"><div class="h2">Riwayat Tindak Lanjut</div><span class="lencana l-hijau">${d.tindakLanjut.length}</span></div>
        ${d.tindakLanjut.length ? `<div class="garis-waktu">${d.tindakLanjut.map((t) => `<div class="gw"><div class="bul">${ikon('clipboard-check', 'k')}</div><div><div class="baris"><b>${esc(tglId(t.tanggal))}</b><span class="lencana l-oranye">${esc(lokasiTeks(t))}</span></div><div class="kecil">${esc(t.uraian)}</div><div class="mini redup">${t.pelaksana ? esc(t.pelaksana) + ' · ' : ''}dicatat ${esc(t.dicatat_oleh)}</div></div></div>`).join('')}</div>` : '<p class="redup kecil">Belum ada tindak lanjut.</p>'}</div></div>
      <div class="tumpuk">${r.foto_id ? `<div class="kartu tanpa-pad"><img data-thumb="${esc(r.foto_thumb_id || r.foto_id)}" alt="Foto temuan" style="width:100%;display:block;cursor:zoom-in;min-height:120px;background:var(--permukaan-2)" data-lihat></div>` : ''}
        <div class="kartu" style="display:grid;gap:8px">${bisaSelesai && r.status !== 'Selesai' ? `<button class="tombol penuh" data-status="Selesai">${ikon('circle-check')} Tandai Selesai</button>` : ''}${koord && r.status === 'Selesai' ? `<button class="tombol garis penuh" data-status="Buka">${ikon('rotate-ccw')} Buka kembali</button>` : ''}
          ${r.bisaUbah && !d.tindakLanjut.length ? `<button class="tombol bahaya-garis penuh" data-hapus>${ikon('trash-2')} Hapus laporan</button>` : ''}${r.cakupan === 'Per Pohon' ? `<button class="tombol hantu penuh" data-pohon="${r.pohon}">${ikon('trees')} Riwayat pohon #${r.pohon}</button>` : ''}</div></div></div>`;
  const ses = [['opt.detail', { id: r.id }]];
  ctx.on('click', '[data-status]', (e, b) => ubahStatusOpt(r.id, b.getAttribute('data-status'), b, ses));
  ctx.on('click', '[data-lihat]', () => lihatFoto(r.foto_id, r.nama_opt));
  ctx.on('click', '[data-pohon]', (e, b) => detailPohon(Number(b.getAttribute('data-pohon'))));
  ctx.on('click', '[data-hapus]', () => konfirmasi('Hapus laporan ini?', 'Laporan dan fotonya akan dihapus.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T('opt.hapus', { id: r.id }).then(() => { toast('Laporan dihapus.'); Router.ke('serangan'); }).catch((er) => toast(er.message, 'galat')); }));
}
function renderFormOpt(ctx, r) {
  const v = r || { tanggal: hariIni(), jenis: 'Hama', cakupan: 'Per Pohon', tingkat: '' };
  let foto = null;
  ctx.el.innerHTML = `<div class="kepala-hal"><div><a href="#/serangan" class="kecil" style="text-decoration:none">${ikon('chevron-left', 'k')} Batal</a><h1 class="judul-hal" style="margin-top:4px">${r ? 'Ubah Laporan Serangan' : 'Lapor Serangan Hama / Penyakit'}</h1><div class="sub-hal">Nama pelapor dan waktu tercatat otomatis</div></div></div>
    <form class="kartu" id="form-opt" style="max-width:760px" novalidate><div class="form-grid dua">
      ${bidang({ nama: 'tanggal', label: 'Tanggal temuan', tipe: 'date', wajib: true, nilai: v.tanggal, attr: 'max="' + hariIni() + '"' })}
      <div class="bidang"><span>Jenis serangan <i>*</i></span><div class="segmen penuh">${['Hama', 'Penyakit'].map((j) => `<button type="button" data-jenis="${j}" class="${v.jenis === j ? 'aktif' : ''}">${j}</button>`).join('')}</div><input type="hidden" name="jenis" value="${esc(v.jenis)}"></div>
      <div class="penuh">${bidang({ nama: 'nama_opt', label: 'Nama OPT atau gejala yang terlihat', wajib: true, nilai: v.nama_opt, ph: 'mis. Kumbang tanduk (Oryctes rhinoceros), bercak daun, busuk pucuk' })}</div>
      ${formCakupan(v)}
      <div class="bidang penuh"><span>Tingkat serangan <i>*</i></span><div class="grid g3" style="gap:8px">${[['Ringan', 'l-kuning'], ['Sedang', 'l-oranye'], ['Berat', 'l-merah']].map((t) => `<button type="button" class="tombol garis besar ${v.tingkat === t[0] ? 'aktif-t' : ''}" data-tingkat="${t[0]}" style="${v.tingkat === t[0] ? 'border:2px solid var(--primer);background:var(--tint)' : ''}"><span class="lencana ${t[1]}">${t[0]}</span></button>`).join('')}</div><input type="hidden" name="tingkat" value="${esc(v.tingkat)}"><small class="galat" data-galat="tingkat"></small></div>
      <div class="penuh">${bidang({ nama: 'keterangan', label: 'Keterangan', tipe: 'textarea', nilai: v.keterangan, ph: 'Kondisi tanaman, luas serangan, dugaan penyebab…' })}</div>
      <div class="bidang penuh"><span>Foto temuan (opsional)</span><div class="baris"><button type="button" class="tombol garis kecil" data-foto="kamera">${ikon('camera', 'k')} Ambil foto</button><button type="button" class="tombol garis kecil" data-foto="galeri">${ikon('image', 'k')} Pilih dari galeri</button>${r && r.foto_id ? `<label class="cek"><input type="checkbox" name="hapusFoto"> Hapus foto lama</label>` : ''}</div><div id="pratinjau-foto"></div></div>
    </div><div class="baris akhir" style="margin-top:16px"><button class="tombol aksen besar" type="submit">${ikon('send')} ${r ? 'Simpan Perubahan' : 'Kirim Laporan'}</button></div></form>`;
  const f = $('#form-opt', ctx.el);
  pasangCakupan(f);
  f.addEventListener('click', (e) => {
    const j = e.target.closest('[data-jenis]'); if (j) { $('[name="jenis"]', f).value = j.getAttribute('data-jenis'); $$('[data-jenis]', f).forEach((x) => x.classList.toggle('aktif', x === j)); }
    const t = e.target.closest('[data-tingkat]'); if (t) { $('[name="tingkat"]', f).value = t.getAttribute('data-tingkat'); $$('[data-tingkat]', f).forEach((x) => { x.style.border = x === t ? '2px solid var(--primer)' : ''; x.style.background = x === t ? 'var(--tint)' : ''; }); }
    const fb = e.target.closest('[data-foto]'); if (fb) pilihBerkas('image/*', false, fb.getAttribute('data-foto') === 'kamera' ? 'environment' : '').then(async (fs) => { if (!fs[0]) return; try { foto = await siapkanFoto(fs[0]); $('#pratinjau-foto', f).innerHTML = `<img src="${foto.thumb}" alt="Pratinjau" style="max-width:220px;border-radius:10px;margin-top:8px">`; } catch (er) { toast(er.message, 'galat'); } });
  });
  f.addEventListener('submit', (e) => {
    e.preventDefault(); const p = nilaiForm(f); if (r) p.id = r.id; if (foto) p.foto = foto;
    if (!p.tingkat) return tampilGalat(f, { fields: { tingkat: 'Pilih tingkat serangan.' } });
    sibuk($('button[type=submit]', f), T('opt.simpan', p, { sesudah: (r ? [['opt.detail', { id: r.id }]] : []).concat([['opt.list', kunciOpt(HST.serangan || {})]]) })).then((h) => { toast(r ? 'Laporan diperbarui.' : 'Laporan terkirim. Status: Belum Ditindaklanjuti.'); Router.ke('serangan', r ? { id: r.id } : undefined); }).catch((er) => tampilGalat(f, er));
  });
}

/* ======================= DATA POHON & STATUS PIT ======================= */
Router.daftar('pohon', {
  judul: 'Data Pohon & PIT',
  muat: () => [['pohon.list', {}]],
  render(ctx) {
    const st = ctx.st; st.tampil = st.tampil || 'peta';
    return muatHal(ctx).then(([d]) => {
      const r = d.ringkasan;
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Data Pohon & Status PIT</h1><div class="sub-hal">293 pohon · Kepmentan 75/Kpts/KB.020/09/2023</div></div></div>
        <div class="grid g4"><div class="kartu stat"><span class="ik-sudut">${ikon('trees')}</span><span class="lbl">Total pohon</span><b>${r.total}<small>pohon</small></b><span class="mini redup">${r.pit} bersertifikat PIT</span></div>
          ${['A', 'B', 'C'].map((b) => `<div class="kartu stat"><span class="ik-sudut kuning">${ikon('shield-check')}</span><span class="lbl">PIT Blok ${b}</span><b>${r.blok[b].pit}<small>/ ${r.blok[b].total}</small></b><div class="bar-kemajuan kuning"><i style="width:${Math.round(r.blok[b].pit / Math.max(1, r.blok[b].total) * 100)}%"></i></div></div>`).join('')}</div>
        <div class="kartu rata" style="padding:12px;margin:16px 0"><div class="baris">
          <div class="in-ikon" style="flex:1;min-width:180px">${ikon('search')}<input class="in" id="cari" type="search" inputmode="numeric" placeholder="Cari nomor pohon (mis. 42)" value="${esc(st.cari || '')}"></div>
          <select class="in" id="f-blok" style="width:auto"><option value="">Semua blok</option>${['A', 'B', 'C'].map((b) => `<option value="${b}"${st.blok === b ? ' selected' : ''}>Blok ${b}</option>`).join('')}</select>
          <select class="in" id="f-status" style="width:auto"><option value="">Semua status</option><option value="pit"${st.status === 'pit' ? ' selected' : ''}>Bersertifikat PIT</option><option value="non"${st.status === 'non' ? ' selected' : ''}>Belum bersertifikat</option></select>
          <div class="segmen dorong">${[['peta', 'layout-grid', 'Peta kotak'], ['tabel', 'table', 'Tabel']].map((t) => `<button data-tampil="${t[0]}" class="${st.tampil === t[0] ? 'aktif' : ''}">${ikon(t[1], 'k')} ${t[2]}</button>`).join('')}</div></div>
          <div class="legenda" style="margin-top:10px"><span><i style="background:#FDE7B0;border:1px solid #F2B134"></i>Pohon PIT (${r.pit})</span><span><i style="background:#fff;border:1px solid var(--garis)"></i>Non-PIT (${r.total - r.pit})</span></div></div>
        <div id="wadah-pohon"></div>`;
      const gambar = () => {
        const rows = d.data.filter((p) => (!st.blok || p.blok === st.blok) && (!st.status || (st.status === 'pit') === (p.status_pit === 'Bersertifikat PIT')) && (!st.cari || String(p.nomor).indexOf(st.cari) === 0));
        const w = $('#wadah-pohon', ctx.el);
        if (st.tampil === 'tabel') {
          w.innerHTML = `<div class="kartu tanpa-pad"><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Pohon</th><th>Blok</th><th>Status</th><th>No. PIT</th><th>No. sertifikat / SK</th><th>Tgl terbit</th><th>Warna buah</th><th></th></tr></thead><tbody>${rows.map((p) => `<tr><td class="tebal">#${p.nomor}</td><td>${p.blok}</td><td>${p.status_pit === 'Bersertifikat PIT' ? '<span class="lencana l-pit">PIT</span>' : '<span class="redup kecil">Belum</span>'}</td><td>${esc(p.no_pit || '-')}</td><td class="kecil">${esc(p.no_sertifikat || '-')}</td><td class="kecil">${p.tgl_terbit ? esc(tglId(p.tgl_terbit)) : '-'}</td><td>${esc(p.warna_buah || '-')}</td><td class="n"><button class="tombol garis kecil" data-pohon="${p.nomor}">Detail</button></td></tr>`).join('') || '<tr><td colspan="8" class="redup">Tidak ada data.</td></tr>'}</tbody></table></div></div>`;
        } else {
          const perBlok = { A: [], B: [], C: [] }; rows.forEach((p) => { if (perBlok[p.blok]) perBlok[p.blok].push(p); });
          w.innerHTML = ['A', 'B', 'C'].filter((b) => perBlok[b].length).map((b) => `<div class="kartu" style="margin-bottom:16px"><div class="kartu-kepala"><div><div class="h2">Blok ${b} <span class="redup kecil">(Nomor ${b === 'A' ? '1–76' : b === 'B' ? '77–159' : '160–293'})</span></div><div class="mini redup">${r.blok[b].pit} pohon PIT · ${r.blok[b].total - r.blok[b].pit} non-PIT</div></div><span class="lencana l-abu">${perBlok[b].length} pohon</span></div>
            <div class="peta-pohon">${perBlok[b].map((p) => `<button class="${p.status_pit === 'Bersertifikat PIT' ? 'pit' : ''}" data-pohon="${p.nomor}" title="Pohon #${p.nomor}${p.status_pit === 'Bersertifikat PIT' ? ' — PIT ' + esc(p.no_pit) : ''}">${p.nomor}</button>`).join('')}</div></div>`).join('') || `<div class="kartu">${kosong('search', 'Tidak ada pohon yang cocok', 'Ubah filter pencarian.')}</div>`;
        }
      };
      gambar();
      ctx.on('input', '#cari', (e, i) => { st.cari = i.value.trim(); gambar(); });
      ctx.on('change', '#f-blok', (e, s) => { st.blok = s.value; gambar(); });
      ctx.on('change', '#f-status', (e, s) => { st.status = s.value; gambar(); });
      ctx.on('click', '[data-tampil]', (e, b) => { st.tampil = b.getAttribute('data-tampil'); $$('[data-tampil]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); gambar(); });
      ctx.on('click', '[data-pohon]', (e, b) => detailPohon(Number(b.getAttribute('data-pohon'))));
    });
  }
});
function detailPohon(n) {
  const m = modal({ judul: 'Pohon #' + n, lebar: 'lebar', isi: kerangka('form') });
  Q('pohon.detail', { nomor: n }).then((d) => {
    const p = d.pohon, pit = p.status_pit === 'Bersertifikat PIT', bisa = Sesi.adalah('koordinator', 'admin');
    m.isi.innerHTML = `<div class="baris" style="margin-bottom:14px">${pit ? lencanaPit() : '<span class="lencana l-abu">Belum bersertifikat</span>'}<span class="lencana l-hijau">Blok ${p.blok}</span><span class="dorong tebal">${angka(d.totalBuah)} buah total</span></div>
      <div class="grid g2" style="gap:12px">${[['No. PIT', p.no_pit], ['No. sertifikat', p.no_sertifikat], ['Tanggal terbit', p.tgl_terbit ? tglId(p.tgl_terbit) : ''], ['SK penetapan', p.sk_nomor ? p.sk_nomor + (p.sk_tanggal ? ' (' + tglId(p.sk_tanggal) + ')' : '') : ''], ['Warna buah', p.warna_buah], ['Koordinat', p.lintang ? p.lintang + ', ' + p.bujur : '']].map((x) => `<div><div class="mini redup">${x[0]}</div><div class="tebal kecil">${esc(x[1] || '-')}</div></div>`).join('')}</div>
      ${p.keterangan ? `<p class="kecil redup" style="margin:12px 0 0">${esc(p.keterangan)}</p>` : ''}<p class="mini redup" style="margin:6px 0 0">Diubah oleh ${esc(p.diubah_oleh || '-')} · ${esc(waktuId(p.diubah_pada))}</p>
      ${bisa ? `<button class="tombol penuh" style="margin-top:14px" data-edit-pit>${ikon('pencil')} Edit Status PIT</button>` : ''}
      <hr class="pemisah"><div class="h3" style="margin-bottom:8px">Riwayat Panen</div>${d.panen.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Sesi</th><th class="n">Tandan</th><th class="n">Buah</th><th>Pencatat</th></tr></thead><tbody>${d.panen.map((x) => `<tr><td>${esc(tglId(x.tanggal))}</td><td class="n">${x.jml_tandan}</td><td class="n tebal">${angka(x.total_buah)}</td><td class="kecil">${esc(x.petugas)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="redup kecil">Belum pernah tercatat dipanen.</p>'}
      ${d.bibit.length ? `<div class="h3" style="margin:14px 0 8px">Bibit</div>${d.bibit.map((b) => `<div class="baris antara kecil" style="padding:4px 0"><span>${esc(tglId(b.tanggal))} · ${esc(b.kualitas)}</span><b>${angka(b.jumlah)} buah</b></div>`).join('')}` : ''}
      <div class="h3" style="margin:14px 0 8px">Pemeliharaan (termasuk per blok & kebun)</div>${d.pemeliharaan.length ? d.pemeliharaan.slice(0, 10).map((x) => `<div class="kecil" style="padding:6px 0;border-bottom:1px solid var(--garis)"><b>${esc(tglId(x.tanggal))}</b> · ${esc(x.jenis_lain || x.jenis)} <span class="lencana l-abu">${esc(x.cakupan)}</span><div class="redup">${esc(x.uraian)}</div></div>`).join('') : '<p class="redup kecil">Belum ada catatan.</p>'}
      <div class="h3" style="margin:14px 0 8px">Serangan Hama & Penyakit</div>${d.serangan.length ? d.serangan.map((x) => `<a href="#/serangan?id=${encodeURIComponent(x.id)}" class="baris kecil" style="padding:6px 0;border-bottom:1px solid var(--garis);color:inherit;text-decoration:none"><b>${esc(tglId(x.tanggal))}</b> ${esc(x.nama_opt)} ${lencanaStatus(x.tingkat)} ${lencanaStatus(x.status)}</a>`).join('') : '<p class="redup kecil">Tidak ada laporan.</p>'}`;
    const ed = $('[data-edit-pit]', m.isi);
    if (ed) ed.onclick = () => { m.tutup(); editPit(p); };
    $$('a', m.isi).forEach((a) => a.addEventListener('click', () => m.tutup()));
  }).catch((er) => { m.isi.innerHTML = kosong('triangle-alert', 'Gagal memuat', esc(er.message)); });
}
function editPit(p) {
  modal({
    judul: 'Edit Status PIT — Pohon #' + p.nomor,
    isi: `<div class="form-grid">${bidang({ nama: 'status_pit', label: 'Status', tipe: 'select', nilai: p.status_pit, pilihan: Sesi.pil().statusPit || ['Bersertifikat PIT', 'Belum Bersertifikat'] })}
      <div class="form-grid dua">${bidang({ nama: 'no_pit', label: 'Nomor PIT', nilai: p.no_pit })}${bidang({ nama: 'tgl_terbit', label: 'Tanggal terbit', tipe: 'date', nilai: p.tgl_terbit })}</div>
      ${bidang({ nama: 'no_sertifikat', label: 'Nomor sertifikat (opsional)', nilai: p.no_sertifikat })}${bidang({ nama: 'keterangan', label: 'Keterangan (opsional)', tipe: 'textarea', nilai: p.keterangan })}
      <p class="mini redup" style="margin:0">Perubahan dicatat bersama nama Anda dan waktu, serta masuk log aktivitas.</p></div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, { label: 'Simpan', aksi: (m) => T('pohon.simpanPit', Object.assign({ nomor: p.nomor }, nilaiForm(m.isi)), { sesudah: [['pohon.list', {}]] }).then(() => { toast('Status PIT pohon #' + p.nomor + ' disimpan.'); Router.segarkan(); }) }]
  });
}
