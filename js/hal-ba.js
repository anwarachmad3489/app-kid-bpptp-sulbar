/* hal-ba.js — Berita Acara Pengambilan Buah Bibit: daftar, rekap tahunan, editor draft + pratinjau A4, finalisasi, scan, batal, revisi. */
'use strict';

function kunciBa(st) { return { tahun: st.tahun || '', status: st.status || '', q: '' }; }
Router.daftar('ba', {
  judul: 'Berita Acara Bibit', jagaForm: true,
  muat: (q, st) => (q && q.id) ? [['ba.detail', { id: q.id }]] : [['ba.list', kunciBa(st || {})]],
  render(ctx) { return ctx.q.id ? renderDetailBa(ctx) : renderDaftarBa(ctx); }
});

function renderDaftarBa(ctx) {
  const st = ctx.st, koord = Sesi.adalah('koordinator', 'admin');
  return muatHal(ctx).then(([d]) => {
    ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Berita Acara Bibit</h1><div class="sub-hal">Administrasi UPTD Balai Proteksi dan Perbenihan Tanaman Perkebunan</div></div>
        ${koord ? `<div class="aksi"><button class="tombol aksen" data-aksi="buat">${ikon('file-pen-line')} Buat Berita Acara</button></div>` : ''}</div>
      <div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris">
        <div class="in-ikon" style="flex:1;min-width:220px">${ikon('search')}<input class="in" id="cari" type="search" placeholder="Cari nomor surat (mis. 001/BA-BIBIT…) atau tanggal" value="${esc(st.cari || '')}"></div>
        <div class="segmen">${[''].concat(d.tahunList).map((t) => `<button data-tahun="${esc(t)}" class="${(st.tahun || '') === t ? 'aktif' : ''}">${esc(t || 'Semua')}</button>`).join('')}</div>
        <select class="in" id="f-status" style="width:auto"><option value="">Semua status</option>${['Draft', 'Final', 'Ditandatangani', 'Dibatalkan'].map((s) => `<option${st.status === s ? ' selected' : ''}>${s}</option>`).join('')}</select></div></div>
      <div class="grid g3" style="margin-bottom:16px">
        <div class="kartu stat"><span class="ik-sudut">${ikon('file-pen-line')}</span><span class="lbl">Berita acara berlaku${st.tahun ? ' ' + esc(st.tahun) : ''}</span><b>${angka(d.rekap.jumlah)}<small>dokumen</small></b></div>
        <div class="kartu stat"><span class="ik-sudut kuning">${ikon('sprout')}</span><span class="lbl">Total buah bibit</span><b>${angka(d.rekap.totalBibit)}<small>butir</small></b></div>
        <div class="kartu stat"><span class="ik-sudut">${ikon('badge-check')}</span><span class="lbl">Sudah ditandatangani</span><b>${angka(d.data.filter((b) => b.status === 'Ditandatangani').length)}<small>dokumen</small></b></div></div>
      <div class="kartu tanpa-pad"><div style="padding:14px 18px" class="baris antara"><div class="h2">Rekap Berita Acara</div><span class="mini redup">Nomor yang dibatalkan tetap tercatat</span></div><div id="tabel-ba"></div></div>`;
    const gambar = () => {
      const q = (st.cari || '').toLowerCase();
      const rows = d.data.filter((b) => !q || String(b.nomor).toLowerCase().indexOf(q) >= 0 || String(b.tanggal_ambil).indexOf(q) >= 0 || tglId(b.tanggal_ambil).toLowerCase().indexOf(q) >= 0);
      $('#tabel-ba', ctx.el).innerHTML = rows.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nomor</th><th>Tanggal pengambilan</th><th class="n">Pohon asal</th><th class="n">Total bibit</th><th>Status</th><th></th></tr></thead><tbody>${rows.map((b) => `<tr><td class="tebal">${esc(b.nomor)}</td><td>${esc(tglId(b.tanggal_ambil, true))}</td><td class="n">${angka(b.jml_pohon)}</td><td class="n tebal">${angka(b.total_bibit)}</td><td>${lencanaStatus(b.status)}</td><td class="n"><a class="tombol garis kecil" href="#/ba?id=${encodeURIComponent(b.id)}">${b.status === 'Draft' && koord ? 'Buka editor' : 'Lihat'}</a></td></tr>`).join('')}</tbody></table></div>`
        : `<div style="padding:0 18px 18px">${kosong('file-pen-line', 'Belum ada berita acara', koord ? 'Berita acara dibuat dari sesi yang sortirannya berisi Buah Dijadikan Bibit.' : 'Berita acara final akan tampil di sini.')}</div>`;
    };
    gambar();
    ctx.on('input', '#cari', (e, i) => { st.cari = i.value; gambar(); });
    ctx.on('click', '[data-tahun]', (e, b) => { st.tahun = b.getAttribute('data-tahun'); Router.segarkan(); });
    ctx.on('change', '#f-status', (e, s) => { st.status = s.value; Router.segarkan(); });
    ctx.on('click', '[data-aksi="buat"]', (e, b) => modalBuatBa(b));
  });
}

function modalBuatBa(btn, sesiId) {
  sibuk(btn, Q('ba.konteks', { sesi_id: sesiId || '' }, { paksa: true })).then((k) => {
    if (!k.sesi.length) return modal({ judul: 'Buat Berita Acara', isi: kosong('sprout', 'Tidak ada sesi yang memenuhi syarat', 'Berita acara hanya untuk sesi yang hasil sortirnya berisi Buah Dijadikan Bibit dan belum memiliki berita acara aktif. Isi bibit per pohon di menu Sortir.'), tombol: [{ label: 'Tutup', kelas: 'garis' }, { label: 'Buka Sortir', aksi: () => Router.ke('sortir') }] });
    modal({
      judul: 'Buat Berita Acara',
      isi: `<div class="form-grid">${bidang({ nama: 'sesi_id', label: 'Sesi panen', tipe: 'select', nilai: sesiId || k.sesi[0].id, pilihan: k.sesi.map((s) => ({ v: s.id, l: tglId(s.tanggal) + ' — ' + angka(s.bibit) + ' bibit (' + s.status + ')' })) })}
        ${bidang({ nama: 'koordinator_id', label: 'Koordinator penandatangan', tipe: 'select', kosong: k.koordinator.length ? 'Pilih koordinator…' : 'Belum ada akun koordinator', nilai: Sesi.adalah('koordinator') ? Sesi.me.id : '', pilihan: k.koordinator.map((u) => ({ v: u.id, l: u.nama + (u.nip ? ' (NIP ' + u.nip + ')' : '') })) })}
        <div class="catatan info">${ikon('info')}<p>Nomor berita acara dibuat otomatis dan tidak dipakai ulang meskipun dibatalkan. Data pohon, jumlah, kualitas, dan tim diambil langsung dari data sesi.</p></div></div>`,
      tombol: [{ label: 'Batal', kelas: 'garis' }, { label: ikon('file-pen-line') + ' Buat Draft', aksi: (m) => T('ba.buat', nilaiForm(m.isi)).then((ba) => { toast('Draft ' + ba.nomor + ' dibuat.'); Router.ke('ba', { id: ba.id }); }) }]
    });
  }).catch((er) => toast(er.message, 'galat'));
}

function renderDetailBa(ctx) {
  return muatHal(ctx).then(([d]) => {
    const b = d.ba, bisa = d.bisa, edit = bisa.ubah, maksFoto = Number(Sesi.set('BATAS_FOTO_BA') || 4);
    const draft = { koordinator_id: b.koordinator_id, jml_tandan: b.jml_tandan, tgl_sortir: b.tgl_sortir, tgl_selesai_sortir: b.tgl_selesai_sortir, tujuan: b.tujuan, catatan: b.catatan, foto_ids: (b.foto_ids || '').split(',').filter(Boolean) };
    const fotoSemua = {}; d.fotoPilihan.forEach((f) => { fotoSemua[f.id] = f; }); d.data.foto.forEach((f) => { fotoSemua[f.id] = fotoSemua[f.id] || f; });
    const info = d.data;
    ctx.el.innerHTML = `<div class="kepala-hal"><div><a href="#/ba" class="kecil" style="text-decoration:none">${ikon('chevron-left', 'k')} Daftar berita acara</a><h1 class="judul-hal" style="margin-top:4px">${esc(b.nomor)}</h1>
        <div class="sub-hal">${lencanaStatus(b.status)} Pengambilan ${esc(tglId(b.tanggal_ambil, true))} · ${angka(info.total)} bibit dari ${info.pohon.length} pohon${b.final_oleh ? ' · final oleh ' + esc(b.final_oleh) + ' (' + esc(waktuId(b.final_pada)) + ')' : ''}</div></div>
        <div class="aksi">
          <button class="tombol garis" data-aksi="pdf">${ikon('download')} ${b.status === 'Final' || b.status === 'Ditandatangani' ? 'Unduh PDF final' : 'Cetak draft'}</button>
          ${b.status === 'Ditandatangani' ? `<button class="tombol garis" data-aksi="unduh-scan">${ikon('badge-check')} Unduh scan TTD</button>` : ''}
          ${bisa.scan ? `<button class="tombol aksen" data-aksi="scan">${ikon('upload')} Unggah Scan Tanda Tangan</button>` : ''}
          ${bisa.revisi ? `<button class="tombol garis" data-aksi="revisi">${ikon('rotate-ccw')} Revisi</button>` : ''}
          ${bisa.batal ? `<button class="tombol bahaya-garis" data-aksi="batal">${ikon('circle-x')} Batalkan</button>` : ''}</div></div>
      ${b.status === 'Dibatalkan' ? `<div class="catatan galat" style="margin-bottom:16px">${ikon('circle-x')}<p>Dibatalkan: ${esc(b.alasan || '-')}</p></div>` : b.alasan && b.status === 'Draft' ? `<div class="catatan peringatan" style="margin-bottom:16px">${ikon('rotate-ccw')}<p>${esc(b.alasan)}</p></div>` : ''}
      <div class="grid g2" style="align-items:start">
        <div class="tumpuk">${edit ? `<form class="kartu" id="form-ba" novalidate>
            <div class="kartu-kepala"><div><div class="h2">Editor Dokumen</div><div class="mini redup">Lengkapi informasi administrasi sebelum finalisasi</div></div>${lencanaStatus('Draft')}</div>
            <div class="kotak-angka" style="display:block;margin-bottom:14px"><div class="baris antara mini redup"><span>Data panen (dari sortir)</span><span>${ikon('lock', 'k')} terkunci</span></div>
              <div class="grid g2" style="gap:6px;margin-top:6px"><div><small>Tanggal pengambilan</small><b class="kecil">${esc(tglId(b.tanggal_ambil))}</b></div><div><small>Total bibit</small><b class="kecil">${angka(info.total)} buah (${info.pohon.length} pohon)</b></div><div><small>Tim</small><b class="kecil">${info.tim.length} orang</b></div><div><small>Lokasi</small><b class="kecil">${esc(info.kebun)}</b></div></div></div>
            <div class="form-grid dua">
              <div class="penuh">${bidang({ nama: 'koordinator_id', label: 'Koordinator penandatangan', tipe: 'select', kosong: 'Pilih…', nilai: draft.koordinator_id, pilihan: d.koordinator.map((u) => ({ v: u.id, l: u.nama })) })}</div>
              ${bidang({ nama: 'jml_tandan', label: 'Jumlah tandan dipanen', tipe: 'number', nilai: draft.jml_tandan, pet: 'Terisi dari tandan pohon asal; ubah bila perlu' })}
              <div></div>
              ${bidang({ nama: 'tgl_sortir', label: 'Tanggal sortir', tipe: 'date', nilai: draft.tgl_sortir })}${bidang({ nama: 'tgl_selesai_sortir', label: 'Tanggal selesai sortir', tipe: 'date', nilai: draft.tgl_selesai_sortir })}
              <div class="penuh">${bidang({ nama: 'tujuan', label: 'Tujuan / peruntukan bibit (opsional)', nilai: draft.tujuan, ph: 'mis. Pembibitan UPTD untuk distribusi kabupaten' })}</div>
              <div class="penuh">${bidang({ nama: 'catatan', label: 'Catatan kondisi buah / kendala (opsional)', tipe: 'textarea', nilai: draft.catatan })}</div>
            </div>
            <div style="margin-top:14px"><div class="baris antara"><span class="tebal kecil">Foto Dokumentasi Buah Bibit</span><span class="mini redup" id="jml-foto"></span></div>
              ${d.fotoPilihan.length ? `<div class="galeri" style="grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;margin-top:8px">${d.fotoPilihan.map((f) => `<label class="foto-kartu" style="cursor:pointer"><div class="gbr" style="cursor:pointer"><img data-thumb="${esc(f.thumb_id || f.file_id)}" alt="${esc(f.keterangan)}"><input type="checkbox" data-foto="${esc(f.id)}" ${draft.foto_ids.indexOf(f.id) >= 0 ? 'checked' : ''} style="position:absolute;top:8px;right:8px;width:22px;height:22px;accent-color:var(--primer)"></div><div class="ket mini">${esc(f.keterangan)}</div></label>`).join('')}</div>` : `<p class="kecil redup">Belum ada foto berjenis <b>Buah Bibit</b> untuk sesi ini.</p>`}
              <button type="button" class="tombol garis kecil" style="margin-top:8px" data-aksi="unggah-foto">${ikon('camera', 'k')} Unggah foto buah bibit</button></div>
            ${d.syaratFinal.length ? `<div class="catatan peringatan" style="margin-top:14px">${ikon('triangle-alert')}<div><b>Belum bisa difinalkan:</b><ul style="margin:4px 0 0;padding-left:18px">${d.syaratFinal.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div></div>` : ''}
            <div class="grid g2" style="margin-top:16px;gap:8px"><button type="submit" class="tombol garis">${ikon('save')} Simpan Draft</button><button type="button" class="tombol" data-aksi="final">${ikon('lock')} Finalkan</button></div>
            <p class="mini redup" style="margin:8px 0 0">Saat difinalkan, berita acara dikunci dan PDF A4 dibuat otomatis lalu disimpan di folder Drive Berita Acara.</p></form>`
          : `<div class="kartu"><div class="h2" style="margin-bottom:10px">Ringkasan</div>${[['Nomor', b.nomor], ['Tanggal pengambilan', tglId(b.tanggal_ambil, true)], ['Total bibit', angka(info.total) + ' buah dari ' + info.pohon.length + ' pohon'], ['Rekap kualitas', Object.keys(info.rekapKualitas).map((k) => k + ': ' + info.rekapKualitas[k]).join(' · ')], ['Tujuan', b.tujuan || '-'], ['Status', b.status]].map((x) => `<div class="baris antara kecil" style="padding:6px 0;border-bottom:1px solid var(--garis)"><span class="redup">${x[0]}</span><b style="text-align:right">${esc(x[1])}</b></div>`).join('')}</div>`}
          ${d.riwayat.length ? `<div class="kartu"><div class="h3" style="margin-bottom:8px">Riwayat versi (Admin)</div>${d.riwayat.map((r) => `<div class="kecil" style="padding:8px 0;border-bottom:1px solid var(--garis)"><b>${esc(waktuId(r.waktu))}</b> · ${esc(r.status_lama)} oleh ${esc(r.oleh)}<div class="redup">${esc(r.alasan)}</div><div class="baris" style="margin-top:4px">${r.pdf_id ? `<button class="tombol garis kecil" data-riwayat="${esc(r.id)}" data-jenis="pdf">PDF lama</button>` : ''}${r.scan_id ? `<button class="tombol garis kecil" data-riwayat="${esc(r.id)}" data-jenis="scan">Scan lama</button>` : ''}</div></div>`).join('')}</div>` : ''}
        </div>
        <div class="tumpuk sticky-atas"><div class="baris antara"><span class="tebal kecil">${ikon('eye', 'k')} Pratinjau dokumen A4</span><span class="mini redup">Template versi ${d.templateVersi || 'bawaan'}</span></div>
          <div class="pratinjau-kertas"><iframe id="pratinjau" title="Pratinjau berita acara"></iframe></div></div>
      </div>`;

    const frame = $('#pratinjau', ctx.el), form = $('#form-ba', ctx.el);
    const dataPratinjau = () => {
      const dd = JSON.parse(JSON.stringify(info));
      if (form) {
        const v = nilaiForm(form);
        Object.assign(dd.ba, { jml_tandan: v.jml_tandan, tgl_sortir: v.tgl_sortir, tgl_selesai_sortir: v.tgl_selesai_sortir, tujuan: v.tujuan, catatan: v.catatan });
        const k = d.koordinator.find((u) => u.id === v.koordinator_id); if (k) dd.ttd.koordinator = Object.assign({}, dd.ttd.koordinator, { nama: k.nama });
        dd.foto = $$('[data-foto]', form).filter((c) => c.checked).map((c) => fotoSemua[c.getAttribute('data-foto')]).filter(Boolean);
      }
      dd.foto = dd.foto.slice(0, maksFoto).map((f) => ({ url: Thumbs.c[f.thumb_id || f.file_id] || '', keterangan: f.keterangan }));
      return dd;
    };
    const perbarui = () => { frame.srcdoc = CETAK.render('ba', dataPratinjau(), d.template); };
    const perbaruiNanti = debounce(perbarui, 250);
    const idsFoto = Object.keys(fotoSemua).map((id) => fotoSemua[id].thumb_id || fotoSemua[id].file_id);
    perbarui(); Thumbs.ambil(idsFoto).then(perbarui);
    const hitungFoto = () => { if (!form) return; const n = $$('[data-foto]', form).filter((c) => c.checked).length; $('#jml-foto', form).textContent = n + ' dipilih (maks. ' + maksFoto + ', min. 1)'; };
    hitungFoto();

    const simpanDraft = () => {
      const v = nilaiForm(form);
      v.id = b.id; v.foto_ids = $$('[data-foto]', form).filter((c) => c.checked).map((c) => c.getAttribute('data-foto'));
      delete v.undefined;
      return T('ba.simpanDraft', v, { sesudah: [['ba.detail', { id: b.id }]] });
    };
    if (form) {
      form.addEventListener('input', perbaruiNanti);
      form.addEventListener('change', (e) => {
        if (e.target.hasAttribute('data-foto')) {
          const dipilih = $$('[data-foto]', form).filter((c) => c.checked);
          if (dipilih.length > maksFoto) { e.target.checked = false; toast('Maksimal ' + maksFoto + ' foto.', 'peringatan'); }
          hitungFoto();
        }
        perbaruiNanti();
      });
      form.addEventListener('submit', (e) => { e.preventDefault(); sibuk($('button[type=submit]', form), simpanDraft()).then(() => { toast('Draft disimpan.'); Router.segarkan(); }).catch((er) => tampilGalat(form, er)); });
    }
    ctx.on('click', '[data-aksi="final"]', (e, btn) => {
      konfirmasi('Finalkan ' + b.nomor + '?', 'Berita acara akan <b>dikunci</b>, PDF A4 dibuat dan disimpan di Drive, dan data sortir bibit sesi ini ikut terkunci. Perubahan setelah final hanya dapat dilakukan Admin melalui revisi.', { ya: 'Finalkan' }).then((y) => {
        if (!y) return;
        sibuk(btn, simpanDraft().then(() => T('ba.final', { id: b.id }, { sesudah: [['ba.detail', { id: b.id }]] }))).then(() => { toast(b.nomor + ' final. PDF tersimpan di Drive.'); Router.segarkan(); }).catch((er) => { toast(er.message, 'galat'); Router.segarkan(); });
      });
    });
    ctx.on('click', '[data-aksi="unggah-foto"]', () => Q('sesi.list', { tahun: '' }).then((sl) => modalUnggahFoto(sl.filter((s) => s.id === b.sesi_id), b.sesi_id, 'Buah Bibit', () => { Data.prefetch([['ba.detail', { id: b.id }]], true); setTimeout(() => Router.segarkan(), 300); }, [['ba.detail', { id: b.id }]])));
    ctx.on('click', '[data-aksi="pdf"]', (e, btn) => {
      if (b.status === 'Final' || b.status === 'Ditandatangani') sibuk(btn, API.panggil('ba.unduh', { id: b.id, jenis: 'pdf' })).then((f) => unduhB64(f.nama, f.mime, f.data)).catch((er) => toast(er.message, 'galat'));
      else Cetak.kertas(CETAK.render('ba', dataPratinjau(), d.template));
    });
    ctx.on('click', '[data-aksi="unduh-scan"]', (e, btn) => sibuk(btn, API.panggil('ba.unduh', { id: b.id, jenis: 'scan' })).then((f) => unduhB64(f.nama, f.mime, f.data)).catch((er) => toast(er.message, 'galat')));
    ctx.on('click', '[data-riwayat]', (e, btn) => sibuk(btn, API.panggil('ba.unduh', { riwayat_id: btn.getAttribute('data-riwayat'), jenis: btn.getAttribute('data-jenis') })).then((f) => unduhB64(f.nama, f.mime, f.data)).catch((er) => toast(er.message, 'galat')));
    ctx.on('click', '[data-aksi="scan"]', (e, btn) => pilihBerkas('application/pdf,.pdf').then(async (fs) => {
      const f = fs[0]; if (!f) return;
      const batas = Number(Sesi.set('BATAS_PDF_MB') || 10);
      if (f.type !== 'application/pdf' && !/\.pdf$/i.test(f.name)) return toast('Hanya file PDF yang diterima.', 'galat');
      if (f.size > batas * 1048576) return toast('Ukuran file melebihi ' + batas + ' MB.', 'galat');
      sibuk(btn, bacaDataUrl(f).then((data) => T('ba.scan', { id: b.id, file: { data, nama: f.name } }, { sesudah: [['ba.detail', { id: b.id }]] }))).then(() => { toast('Scan tersimpan. Status: Ditandatangani.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
    }));
    ctx.on('click', '[data-aksi="batal"]', (e, btn) => tanya('Batalkan ' + b.nomor + '?', 'Alasan pembatalan', { pesan: 'Nomor tetap tercatat dan tidak dipakai ulang. Sesi ini dapat dibuatkan berita acara baru setelahnya.', minimal: 5, ya: 'Batalkan', bahaya: true }).then((alasan) => {
      if (alasan) sibuk(btn, T('ba.batal', { id: b.id, alasan }, { sesudah: [['ba.detail', { id: b.id }]] })).then(() => { toast(b.nomor + ' dibatalkan.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
    }));
    ctx.on('click', '[data-aksi="revisi"]', (e, btn) => tanya('Revisi ' + b.nomor + '?', 'Alasan revisi', { pesan: 'Versi saat ini (PDF & scan) disimpan di riwayat. Status kembali menjadi Draft dan data sortir bibit dibuka untuk dikoreksi.', minimal: 5, ya: 'Buka untuk revisi' }).then((alasan) => {
      if (alasan) sibuk(btn, T('ba.revisi', { id: b.id, alasan }, { sesudah: [['ba.detail', { id: b.id }]] })).then(() => { toast('Berita acara dibuka untuk revisi.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
    }));
  });
}
