/* hal-laporan.js — Laporan & Rekapitulasi (per sesi / per pohon / per tahun, detail sesi) dan Galeri Dokumentasi. */
'use strict';

const JENIS_PDF_REKAP = { sesi: 'rekap_sesi', pohon: 'rekap_pohon', tahun: 'rekap_tahun' };
function kunciRekap(st) { const tab = st.tab || 'sesi'; return { jenis: tab, tahun: st.tahun || '', blok: tab === 'pohon' ? (st.blok || '') : '', pit: tab === 'pohon' ? !!st.pit : false }; }

/* ======================= LAPORAN & REKAP ======================= */
Router.daftar('laporan', {
  judul: 'Laporan & Rekap',
  muat: (q, st) => (q && q.sesi) ? [['lap.sesi', { sesi_id: q.sesi }]] : [['lap.rekap', kunciRekap(st || {})]],
  render(ctx) {
    if (ctx.q.sesi) return renderDetailSesi(ctx);
    const st = ctx.st; st.tab = st.tab || 'sesi';
    return muatHal(ctx).then(([d]) => {
      st.tahun = st.tahun || d.tahun;
      const tab = st.tab;
      let isi = '';
      if (tab === 'sesi') {
        const t = d.total || {};
        isi = `<div class="grid g4">
            <div class="kartu stat"><span class="ik-sudut">${ikon('layers')}</span><span class="lbl">Total buah dipanen</span><b>${angka(t.buah)}<small>butir</small></b><span class="mini redup">${d.data.length} sesi · ${angka(t.tandan)} tandan</span></div>
            <div class="kartu stat"><span class="ik-sudut">${ikon('chart-column')}</span><span class="lbl">Rata-rata per sesi</span><b>${angka(d.rataSesi)}<small>butir</small></b></div>
            <div class="kartu stat"><span class="ik-sudut kuning">${ikon('sprout')}</span><span class="lbl">Total buah bibit</span><b>${angka(t.bibit)}<small>butir</small></b><span class="mini redup">${t.buah ? (t.bibit / t.buah * 100).toFixed(1).replace('.', ',') : 0}% dari panen</span></div>
            <div class="kartu stat"><span class="ik-sudut">${ikon('wallet')}</span><span class="lbl">Total biaya panen</span><b style="font-size:21px">${rupiah(t.biaya)}</b></div></div>
          <div class="kartu" style="margin-top:16px"><div class="kartu-kepala"><div><div class="h2">Tren Perolehan per Sesi</div><div class="mini redup">Tahun ${esc(d.tahun)}</div></div></div>
            ${d.data.length ? grafikBatang(d.data.slice().reverse().map((r) => ({ label: tglPendek(r.tanggal), buah: r.buah, bibit: r.bibit })), ['buah', 'bibit'], ['#2F6B4F', '#F2B134'], { legenda: ['Total buah', 'Bibit'], nilai: true }) : kosong('chart-column', 'Belum ada sesi pada tahun ini', 'Pilih tahun lain atau mulai sesi panen.')}</div>
          <div class="kartu tanpa-pad" style="margin-top:16px"><div style="padding:16px 18px" class="baris antara"><div><div class="h2">Rekapitulasi Sesi Panen</div><div class="mini redup">Klik baris untuk melihat laporan lengkap sesi</div></div></div>
            ${d.data.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tanggal sesi</th><th>Panen ke</th><th>Status</th><th class="n">Pohon</th><th class="n">Pohon PIT</th><th class="n">Tandan</th><th class="n">Total buah</th><th class="n">Bibit</th><th class="n">Biaya</th><th></th></tr></thead>
              <tbody>${d.data.map((r) => `<tr><td>${esc(tglId(r.tanggal, true))}</td><td>${r.panen_ke ? 'Panen ' + esc(r.panen_ke) : '<span class="redup kecil">-</span>'}</td><td>${lencanaStatus(r.status)}</td><td class="n">${angka(r.pohon)}</td><td class="n">${angka(r.pohonPit)}</td><td class="n">${angka(r.tandan)}</td><td class="n tebal">${angka(r.buah)}</td><td class="n">${angka(r.bibit)}</td><td class="n">${rupiah(r.biaya)}</td><td class="n"><a class="tombol garis kecil" href="#/laporan?sesi=${encodeURIComponent(r.id)}">Lihat detail</a></td></tr>`).join('')}</tbody>
              <tfoot><tr><td colspan="3">Jumlah</td><td class="n">${angka(t.pohon)}</td><td class="n">${angka(t.pohonPit)}</td><td class="n">${angka(t.tandan)}</td><td class="n">${angka(t.buah)}</td><td class="n">${angka(t.bibit)}</td><td class="n">${rupiah(t.biaya)}</td><td></td></tr></tfoot></table></div>` : ''}</div>`;
      } else if (tab === 'pohon') {
        const pv = d.pitVs, rataPit = pv.pit.pohon ? pv.pit.buah / pv.pit.pohon : 0, rataNon = pv.non.pohon ? pv.non.buah / pv.non.pohon : 0, totPv = pv.pit.buah + pv.non.buah;
        isi = `<div class="grid g4">
            <div class="kartu stat"><span class="ik-sudut kuning">${ikon('shield-check')}</span><span class="lbl">Pohon PIT</span><b>${angka(pv.pit.buah)}<small>buah</small></b><span class="mini redup">${angka(pv.pit.pohon)} pohon · rata-rata ${angka(rataPit)}</span></div>
            <div class="kartu stat"><span class="ik-sudut">${ikon('trees')}</span><span class="lbl">Pohon non-PIT</span><b>${angka(pv.non.buah)}<small>buah</small></b><span class="mini redup">${angka(pv.non.pohon)} pohon · rata-rata ${angka(rataNon)}</span></div>
            <div class="kartu stat" style="grid-column:span 2"><span class="lbl">Kontribusi PIT vs non-PIT</span><b>${totPv ? Math.round(pv.pit.buah / totPv * 100) : 0}%<small>PIT</small></b><div class="bar-kemajuan kuning" style="margin-top:6px"><i style="width:${totPv ? Math.round(pv.pit.buah / totPv * 100) : 0}%"></i></div></div></div>
          <div class="kartu tanpa-pad" style="margin-top:16px"><div style="padding:14px 18px" class="baris antara"><div class="h2">Rekap per Pohon</div><div class="in-ikon" style="width:220px">${ikon('search')}<input class="in" id="cari-pohon" type="search" inputmode="numeric" placeholder="Cari nomor pohon" value="${esc(st.cari || '')}"></div></div><div id="tabel-pohon"></div></div>`;
      } else {
        isi = `<div class="kartu"><div class="kartu-kepala"><div class="h2">Perolehan per Tahun</div></div>${d.data.length ? grafikBatang(d.data.slice().reverse().map((r) => ({ label: r.tahun, buah: r.buah, bibit: r.bibit })), ['buah', 'bibit'], ['#2F6B4F', '#F2B134'], { legenda: ['Total buah', 'Bibit'], nilai: true }) : kosong('chart-column', 'Belum ada data', '')}</div>
          <div class="kartu tanpa-pad" style="margin-top:16px"><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tahun</th><th class="n">Sesi</th><th class="n">Tandan</th><th class="n">Total buah</th><th class="n">Bibit</th><th class="n">Biaya</th></tr></thead><tbody>${d.data.map((r) => `<tr><td class="tebal">${esc(r.tahun)}</td><td class="n">${angka(r.sesi)}</td><td class="n">${angka(r.tandan)}</td><td class="n tebal">${angka(r.buah)}</td><td class="n">${angka(r.bibit)}</td><td class="n">${rupiah(r.biaya)}</td></tr>`).join('') || '<tr><td colspan="6" class="redup">Belum ada data.</td></tr>'}</tbody></table></div></div>`;
      }
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Laporan & Rekapitulasi</h1><div class="sub-hal">Ringkasan hasil panen dan produktivitas blok kebun</div></div>
          <div class="aksi"><button class="tombol" data-aksi="pdf">${ikon('download')} Unduh PDF</button><button class="tombol garis" data-aksi="pdf">${ikon('printer')} Cetak</button></div></div>
        <div class="segmen" style="margin-bottom:14px">${[['sesi', 'Per Sesi'], ['pohon', 'Per Pohon'], ['tahun', 'Per Tahun']].map((t) => `<button data-tab="${t[0]}" class="${tab === t[0] ? 'aktif' : ''}">${t[1]}</button>`).join('')}</div>
        ${tab !== 'tahun' ? `<div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris">
          <label class="baris kecil">Tahun <select class="in" id="f-tahun" style="width:auto;min-width:110px">${tab === 'pohon' ? `<option value="semua"${st.tahun === 'semua' ? ' selected' : ''}>Semua</option>` : ''}${pilihanTahun(d.tahunList, st.tahun)}</select></label>
          ${tab === 'pohon' ? `<label class="baris kecil">Blok <select class="in" id="f-blok" style="width:auto;min-width:130px"><option value="">Semua blok</option>${['A', 'B', 'C'].map((b) => `<option value="${b}"${st.blok === b ? ' selected' : ''}>Blok ${b}</option>`).join('')}</select></label>
            <label class="cek dorong"><input type="checkbox" id="f-pit" ${st.pit ? 'checked' : ''}> Hanya Pohon PIT</label>` : ''}</div></div>` : ''}
        ${isi}`;
      if (tab === 'pohon') {
        const gambarTabel = () => {
          const rows = d.data.filter((r) => !st.cari || String(r.pohon).indexOf(st.cari) === 0);
          $('#tabel-pohon', ctx.el).innerHTML = `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Pohon</th><th>Blok</th><th>Status</th><th class="n">Kali panen</th><th class="n">Tandan</th><th class="n">Total buah</th><th class="n">Rata-rata</th><th class="n">Bibit</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="tebal">#${r.pohon}</td><td>${r.blok}</td><td>${r.pit ? '<span class="lencana l-pit">PIT</span>' : '<span class="redup kecil">-</span>'}</td><td class="n">${r.kali}</td><td class="n">${angka(r.tandan)}</td><td class="n tebal">${angka(r.buah)}</td><td class="n">${(r.rata || 0).toFixed(1).replace('.', ',')}</td><td class="n">${angka(r.bibit)}</td></tr>`).join('') || '<tr><td colspan="8" class="redup">Tidak ada data.</td></tr>'}</tbody></table></div>`;
        };
        gambarTabel();
        ctx.on('input', '#cari-pohon', (e, i) => { st.cari = i.value.trim(); gambarTabel(); });
      }
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.getAttribute('data-tab'); Router.segarkan(); });
      ctx.on('change', '#f-tahun', (e, s) => { st.tahun = s.value; Router.segarkan(); });
      ctx.on('change', '#f-blok', (e, s) => { st.blok = s.value; Router.segarkan(); });
      ctx.on('change', '#f-pit', (e, c) => { st.pit = c.checked; Router.segarkan(); });
      ctx.on('click', '[data-aksi="pdf"]', (e, b) => {
        const sub = tab === 'sesi' ? 'Tahun ' + d.tahun : tab === 'pohon' ? 'Tahun ' + (st.tahun === 'semua' ? 'semua' : d.tahun) + (st.blok ? ' · Blok ' + st.blok : '') + (st.pit ? ' · Pohon PIT' : '') : 'Semua tahun';
        Cetak.cetak(JENIS_PDF_REKAP[tab], Object.assign({ subjudul: sub }, d, tab === 'pohon' && st.cari ? { data: d.data.filter((r) => String(r.pohon).indexOf(st.cari) === 0) } : {}), b);
      });
    });
  }
});

function renderDetailSesi(ctx) {
  return muatHal(ctx).then(([d]) => {
    const st = ctx.st, s = d.sesi, bibitTot = d.bibit.reduce((a, b) => a + b.jumlah, 0);
    const tahun = s.tahun || String(s.tanggal).slice(0, 4);
    const blokTot = ['A', 'B', 'C'].reduce((a, b) => ({ pohon: a.pohon + d.blok[b].pohon, tandan: a.tandan + d.blok[b].tandan, buah: a.buah + d.blok[b].buah }), { pohon: 0, tandan: 0, buah: 0 });
    ctx.el.innerHTML = `<div class="kepala-hal"><div><a href="#/laporan" class="kecil" style="text-decoration:none">${ikon('chevron-left', 'k')} Semua laporan</a><h1 class="judul-hal" style="margin-top:4px">Laporan Sesi Panen</h1><div class="sub-hal">${lencanaStatus(s.status)} ${esc(tglId(s.tanggal, true))} · <b>${s.panen_ke ? 'Panen ke-' + esc(s.panen_ke) + ' Tahun ' + esc(tahun) : 'Panen ke: belum diisi'}</b> · dibuka ${esc(s.dibuka_oleh || '-')}${s.ditutup_oleh ? ' · ditutup ' + esc(s.ditutup_oleh) : ''}</div></div>
        <div class="aksi"><select class="in" id="pilih-sesi" style="min-width:200px" aria-label="Pilih sesi">${d.sesiList.map((x) => `<option value="${esc(x.id)}"${x.id === s.id ? ' selected' : ''}>${esc(tglId(x.tanggal))} — ${x.panen_ke ? 'Panen ' + esc(x.panen_ke) + ' — ' : ''}${esc(x.status)}</option>`).join('')}</select><button class="tombol" data-aksi="pdf">${ikon('download')} Unduh PDF</button></div></div>
      <div class="grid g4">
        <div class="kartu stat"><span class="ik-sudut">${ikon('trees')}</span><span class="lbl">Pohon dipanen</span><b>${angka(d.pohon.length)}<small>/ 293</small></b><span class="mini redup">${angka(d.totalTandan)} tandan</span></div>
        <div class="kartu stat"><span class="ik-sudut">${ikon('layers')}</span><span class="lbl">Total buah</span><b>${angka(d.totalBuah)}<small>butir</small></b></div>
        <div class="kartu stat"><span class="ik-sudut kuning">${ikon('sprout')}</span><span class="lbl">Buah bibit</span><b>${angka(bibitTot)}<small>butir</small></b><span class="mini redup">${d.bibit.length} pohon asal</span></div>
        <div class="kartu stat"><span class="ik-sudut">${ikon('wallet')}</span><span class="lbl">Biaya panen</span><b style="font-size:21px">${rupiah(d.totalBiaya)}</b></div></div>
      <div class="grid g3" style="margin-top:16px">
        <div class="kartu"><div class="h3" style="margin-bottom:10px">Total per Blok</div>${['A', 'B', 'C'].map((b) => `<div class="baris antara" style="padding:6px 0;border-bottom:1px solid var(--garis)"><span>Blok ${b} <span class="mini redup">${d.blok[b].pohon} pohon</span></span><b class="angka">${angka(d.blok[b].buah)} buah</b></div>`).join('')}
          <div class="baris antara" style="padding:8px 0 0"><span class="tebal">Total <span class="mini redup">${angka(blokTot.pohon)} pohon · ${angka(blokTot.tandan)} tandan</span></span><b class="angka">${angka(blokTot.buah)} buah</b></div></div>
        <div class="kartu"><div class="h3" style="margin-bottom:10px">PIT vs Non-PIT</div>
          <div class="baris antara" style="padding:6px 0"><span><span class="lencana l-pit">PIT</span> ${d.pitVs.pit.pohon} pohon</span><b class="angka">${angka(d.pitVs.pit.buah)} buah</b></div>
          <div class="baris antara" style="padding:6px 0"><span><span class="lencana l-abu">Non-PIT</span> ${d.pitVs.non.pohon} pohon</span><b class="angka">${angka(d.pitVs.non.buah)} buah</b></div>
          <div class="bar-kemajuan kuning" style="margin-top:8px"><i style="width:${d.totalBuah ? Math.round(d.pitVs.pit.buah / d.totalBuah * 100) : 0}%"></i></div></div>
        <div class="kartu"><div class="h3" style="margin-bottom:10px">Hasil Sortir</div>${d.sortir ? [['bibit', 'Dijadikan bibit'], ['rusak', 'Tidak layak / rusak'], ['kecil', 'Kecil'], ['ringan', 'Ringan'], ['kopong', 'Kopong'], ['lain', 'Keperluan lain']].map((k) => `<div class="baris antara kecil" style="padding:3px 0"><span>${k[1]}</span><b class="angka">${angka(d.sortir[k[0]])}</b></div>`).join('') + `<div class="baris antara" style="padding-top:6px;border-top:1px solid var(--garis);margin-top:4px"><span class="tebal">Total</span><b class="angka">${angka(d.sortir.total)}</b></div>` : '<p class="redup kecil">Sortir belum disimpan.</p>'}</div></div>
      <div class="grid g2" style="margin-top:16px">
        <div class="kartu tanpa-pad"><div style="padding:14px 18px" class="h3">Tim Panen</div>${d.tim.length ? `<div class="tabel-wadah"><table class="tabel"><tbody>${d.tim.map((t) => `<tr><td class="tebal">${esc(t.nama)}</td><td>${esc(t.peran)}</td><td class="redup">${esc(t.keterangan || '')}</td></tr>`).join('')}</tbody></table></div>` : '<p class="redup kecil" style="padding:0 18px 14px">Belum dicatat.</p>'}</div>
        <div class="kartu tanpa-pad"><div style="padding:14px 18px" class="h3">Biaya Panen</div>${d.biaya.length ? `<div class="tabel-wadah"><table class="tabel"><tbody>${d.biaya.map((b) => `<tr><td>${esc(b.uraian)}</td><td class="n angka">${rupiah(b.jumlah)}</td></tr>`).join('')}</tbody><tfoot><tr><td>Total</td><td class="n">${rupiah(d.totalBiaya)}</td></tr></tfoot></table></div>` : '<p class="redup kecil" style="padding:0 18px 14px">Belum dicatat.</p>'}</div></div>
      ${d.bibit.length ? `<div class="kartu tanpa-pad" style="margin-top:16px"><div style="padding:14px 18px" class="h3">Bibit per Pohon Asal</div><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Pohon</th><th>Blok</th><th>Status</th><th class="n">Jumlah</th><th>Kualitas</th></tr></thead><tbody>${d.bibit.map((b) => `<tr><td class="tebal">#${b.pohon}</td><td>${b.blok}</td><td>${b.pit ? '<span class="lencana l-pit">PIT</span>' : '-'}</td><td class="n">${angka(b.jumlah)}</td><td>${esc(b.kualitas)}</td></tr>`).join('')}</tbody></table></div></div>` : ''}
      <div class="kartu tanpa-pad" style="margin-top:16px"><div style="padding:14px 18px" class="baris antara"><div class="h3">Data Panen per Pohon</div><div class="baris"><label class="cek"><input type="checkbox" id="hanya-pit" ${st.pitSesi ? 'checked' : ''}> Hanya PIT</label><div class="in-ikon" style="width:180px">${ikon('search')}<input class="in" id="cari" type="search" inputmode="numeric" placeholder="Nomor pohon" value="${esc(st.cariSesi || '')}"></div></div></div><div id="tbl"></div></div>
      ${d.foto.length ? `<div class="kartu" style="margin-top:16px"><div class="h3" style="margin-bottom:12px">Dokumentasi (${d.foto.length})</div><div class="galeri">${d.foto.map((f) => `<div class="foto-kartu"><div class="gbr" data-foto="${esc(f.id)}"><img data-thumb="${esc(f.thumb_id)}" alt="${esc(f.keterangan || f.jenis)}"><span class="lencana l-hijau">${esc(f.jenis)}</span></div><div class="ket"><b>${esc(f.keterangan || f.jenis)}</b></div></div>`).join('')}</div></div>` : ''}`;
    const gambar = () => {
      const rows = d.pohon.filter((r) => (!st.pitSesi || r.pit) && (!st.cariSesi || String(r.pohon).indexOf(st.cariSesi) === 0));
      $('#tbl', ctx.el).innerHTML = `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Pohon</th><th>Blok</th><th>Status</th><th class="n">Tandan</th><th>Buah per tandan</th><th class="n">Total buah</th><th>Pencatat</th><th>Keterangan</th></tr></thead><tbody>${rows.map((r) => `<tr><td class="tebal">#${r.pohon}</td><td>${r.blok}</td><td>${r.pit ? '<span class="lencana l-pit">PIT</span>' : '-'}</td><td class="n">${r.jml_tandan}</td><td class="redup kecil">${esc(String(r.buah_tandan).replace(/,/g, ' · '))}</td><td class="n tebal">${angka(r.total_buah)}</td><td class="kecil">${esc(r.petugas)}</td><td class="kecil redup" style="min-width:140px">${esc(r.keterangan || '')}</td></tr>`).join('') || '<tr><td colspan="8" class="redup">Tidak ada data.</td></tr>'}</tbody></table></div>`;
    };
    gambar();
    ctx.on('input', '#cari', (e, i) => { st.cariSesi = i.value.trim(); gambar(); });
    ctx.on('change', '#hanya-pit', (e, c) => { st.pitSesi = c.checked; gambar(); });
    ctx.on('change', '#pilih-sesi', (e, s2) => Router.ke('laporan', { sesi: s2.value }));
    ctx.on('click', '[data-foto]', (e, g) => { const f = d.foto.find((x) => x.id === g.getAttribute('data-foto')); if (f) lihatFoto(f.file_id, f.keterangan || f.jenis); });
    ctx.on('click', '[data-aksi="pdf"]', (e, b) => {
      /* Nama file PDF: Laporan Sesi Panen - Panen ke-2 Tahun 2026 (sesi lama tanpa nomor panen: memakai tanggal) */
      const namaPdf = 'Laporan Sesi Panen - ' + (s.panen_ke ? 'Panen ke-' + s.panen_ke + ' Tahun ' + tahun : tglId(s.tanggal));
      sibuk(b, Thumbs.ambil(d.foto.map((f) => f.thumb_id)).then((m) => Cetak.cetak('lap_sesi', Object.assign({}, d, { subjudul: tglId(s.tanggal, true), foto: d.foto.slice(0, 12).map((f) => ({ url: m[f.thumb_id] || '', keterangan: f.keterangan || f.jenis })) }), null, namaPdf)));
    });
  });
}

/* ======================= GALERI DOKUMENTASI ======================= */
Router.daftar('galeri', {
  judul: 'Galeri Dokumentasi',
  muat: (q, st) => { st = st || {}; return [['foto.list', { sesi_id: st.sesi || '', jenis: st.jenis || '' }], ['sesi.list', { tahun: '' }]]; },
  render(ctx) {
    const st = ctx.st;
    return muatHal(ctx).then(([fl, sesi]) => {
      const bisaUnggah = Sesi.adalah('pencatat', 'koordinator', 'admin'), aktif = sesi.find((s) => s.status === 'Aktif');
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Galeri Dokumentasi</h1><div class="sub-hal">Foto kegiatan panen, penyortiran, buah bibit, dan kegiatan lain</div></div>
          ${bisaUnggah ? `<div class="aksi"><button class="tombol aksen" data-aksi="unggah" ${sesi.length ? '' : 'disabled'}>${ikon('camera')} Unggah Foto</button></div>` : ''}</div>
        <div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris">
          <select class="in" id="f-sesi" style="width:auto;min-width:220px" aria-label="Sesi panen"><option value="">Semua sesi</option>${sesi.map((s) => `<option value="${esc(s.id)}"${st.sesi === s.id ? ' selected' : ''}>Sesi ${esc(tglId(s.tanggal))}${s.status === 'Aktif' ? ' (aktif)' : ''}</option>`).join('')}</select>
          <div class="chips">${[''].concat(Sesi.pil().jenisDok || []).map((j) => `<button class="chip ${(st.jenis || '') === j ? 'aktif' : ''}" data-jenis="${esc(j)}">${esc(j || 'Semua')}</button>`).join('')}</div>
          <span class="mini redup dorong">${fl.data.length} foto</span></div></div>
        ${fl.data.length ? `<div class="galeri">${fl.data.map((f) => `<div class="foto-kartu"><div class="gbr" data-lihat="${esc(f.file_id)}" data-ket="${esc(f.keterangan || f.jenis)}"><img data-thumb="${esc(f.thumb_id || f.file_id)}" alt="${esc(f.keterangan || f.jenis)}" loading="lazy"><span class="lencana ${f.jenis === 'Buah Bibit' ? 'l-pit' : f.jenis === 'Penyortiran' ? 'l-biru' : 'l-hijau'}">${esc(f.jenis)}</span></div>
            <div class="ket"><b>${esc(f.keterangan || f.jenis)}</b><span class="redup">${ikon('user-round', 'k')} ${esc(f.pengunggah)} · ${esc(waktuId(f.waktu))}</span><span class="redup mini">Sesi ${esc(tglId(f.tanggal_sesi))}</span>
            ${f.bisaHapus ? `<button class="tombol hantu kecil" style="justify-self:start;padding:0 6px;color:var(--bahaya)" data-hapus="${esc(f.id)}">${ikon('trash-2', 'k')} Hapus</button>` : ''}</div></div>`).join('')}</div>`
          : `<div class="kartu">${kosong('images', 'Belum ada foto', st.sesi || st.jenis ? 'Tidak ada foto untuk filter ini.' : 'Unggah dokumentasi panen dan penyortiran agar tersimpan rapi.', bisaUnggah && sesi.length ? `<button class="tombol aksen" data-aksi="unggah">${ikon('camera')} Unggah Foto</button>` : '')}</div>`}`;
      ctx.on('change', '#f-sesi', (e, s) => { st.sesi = s.value; Router.segarkan(); });
      ctx.on('click', '[data-jenis]', (e, b) => { st.jenis = b.getAttribute('data-jenis'); Router.segarkan(); });
      ctx.on('click', '[data-lihat]', (e, g) => lihatFoto(g.getAttribute('data-lihat'), g.getAttribute('data-ket')));
      ctx.on('click', '[data-hapus]', (e, b) => konfirmasi('Hapus foto ini?', 'Foto akan dipindahkan ke sampah Google Drive.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) sibuk(b, T('foto.hapus', { id: b.getAttribute('data-hapus') }, { sesudah: Halaman.galeri.muat({}, st) })).then(() => { toast('Foto dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); }));
      ctx.on('click', '[data-aksi="unggah"]', () => modalUnggahFoto(sesi, st.sesi || (aktif && aktif.id) || (sesi[0] && sesi[0].id), st.jenis || 'Panen', () => Router.segarkan(), Halaman.galeri.muat({}, st)));
    });
  }
});

function modalUnggahFoto(sesiList, sesiPilih, jenisPilih, selesai, sesudah) {
  let berkas = [];
  const m = modal({
    judul: 'Unggah Dokumentasi', lebar: '',
    isi: `<div class="form-grid">
      ${bidang({ nama: 'sesi_id', label: 'Sesi panen', tipe: 'select', nilai: sesiPilih, pilihan: sesiList.map((s) => ({ v: s.id, l: 'Sesi ' + tglId(s.tanggal) + (s.status === 'Aktif' ? ' (aktif)' : '') })) })}
      ${bidang({ nama: 'jenis', label: 'Jenis dokumentasi', tipe: 'select', nilai: jenisPilih, pilihan: Sesi.pil().jenisDok || [] })}
      ${bidang({ nama: 'keterangan', label: 'Keterangan singkat', ph: 'mis. Panen Blok A — pohon PIT' })}
      <div class="zona-unggah" data-pilih>${ikon('image', 'xl')}<div class="tebal" style="color:var(--teks)">Pilih atau seret foto ke sini</div><div class="mini">Foto dikompres otomatis sebelum diunggah (JPG/PNG)</div></div>
      <div class="baris"><button type="button" class="tombol garis kecil" data-kamera>${ikon('camera', 'k')} Ambil dari kamera</button><span class="mini redup" id="jml-berkas"></span></div>
      <div id="daftar-berkas" class="daftar"></div></div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, {
      label: ikon('upload') + ' Unggah', aksi: async (mm, btn) => {
        if (!berkas.length) { toast('Pilih minimal satu foto.', 'peringatan'); return false; }
        const v = nilaiForm(mm.isi), status = $$('[data-st]', mm.isi);
        let ok = 0;
        for (let i = 0; i < berkas.length; i++) {
          status[i].textContent = 'Mengompres…';
          try {
            const foto = await siapkanFoto(berkas[i]);
            status[i].textContent = 'Mengunggah…';
            await T('foto.unggah', { sesi_id: v.sesi_id, jenis: v.jenis, keterangan: v.keterangan, foto }, i === berkas.length - 1 && sesudah ? { sesudah } : {});
            status[i].innerHTML = '<span class="ok-t">Terunggah ✓</span>'; ok++;
          } catch (er) { status[i].innerHTML = '<span class="bahaya-t">' + esc(er.message) + '</span>'; }
        }
        toast(ok + ' dari ' + berkas.length + ' foto terunggah.', ok === berkas.length ? 'ok' : 'peringatan');
        if (selesai) selesai();
        return ok === berkas.length;
      }
    }]
  });
  const tampilkan = () => {
    $('#jml-berkas', m.isi).textContent = berkas.length ? berkas.length + ' foto dipilih' : '';
    $('#daftar-berkas', m.isi).innerHTML = berkas.map((f, i) => `<div class="baris antara kecil" style="border:1px solid var(--garis);border-radius:10px;padding:8px 12px"><span>${ikon('image', 'k')} ${esc(f.name)} <span class="redup">(${ukuranBerkas(f.size)})</span></span><span data-st="${i}" class="redup">Siap</span></div>`).join('');
  };
  const tambah = (files) => { berkas = berkas.concat(files.filter((f) => /^image\//.test(f.type))).slice(0, 20); tampilkan(); };
  const zona = $('[data-pilih]', m.isi);
  zona.onclick = () => pilihBerkas('image/*', true).then(tambah);
  $('[data-kamera]', m.isi).onclick = () => pilihBerkas('image/*', false, 'environment').then(tambah);
  zona.addEventListener('dragover', (e) => { e.preventDefault(); zona.classList.add('seret'); });
  zona.addEventListener('dragleave', () => zona.classList.remove('seret'));
  zona.addEventListener('drop', (e) => { e.preventDefault(); zona.classList.remove('seret'); tambah(Array.from(e.dataTransfer.files || [])); });
}
