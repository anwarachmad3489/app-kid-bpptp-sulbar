/* hal-panen.js — Beranda, Input Panen (Mode Rinci & Input Cepat), Riwayat Sesi Aktif, Sortir/Tim/Biaya/Tutup Sesi. */
'use strict';

function bukaSesiModal(setelah) {
  modal({
    judul: 'Buka Sesi Panen Baru',
    isi: `<div class="form-grid">${bidang({ nama: 'tanggal', label: 'Tanggal panen', tipe: 'date', nilai: hariIni(), wajib: true, pet: 'Hari, tanggal, bulan, dan tahun tercatat otomatis. Hanya satu sesi aktif pada satu waktu.' })}${bidang({ nama: 'catatan', label: 'Catatan (opsional)', tipe: 'textarea', ph: 'mis. panen rutin triwulan IV' })}</div>`,
    tombol: [{ label: 'Batal', kelas: 'garis' }, { label: ikon('circle-plus') + ' Buka Sesi', aksi: (m) => T('sesi.buka', nilaiForm(m.isi), { sesudah: [['dash.data', {}]] }).then((s) => { toast('Sesi panen ' + tglId(s.tanggal, true) + ' dibuka.'); (setelah || (() => Router.segarkan()))(s); }) }]
  });
}

/* ======================= BERANDA ======================= */
Router.daftar('beranda', {
  judul: 'Beranda', kerangka: 'dash',
  muat: () => [['dash.data', {}]],
  render(ctx) {
    return muatHal(ctx).then(([d]) => {
      const koord = Sesi.adalah('koordinator', 'admin'), bisaInput = Sesi.bisa('input'), s = d.sesiAktif, inst = Sesi.set('NAMA_INSTANSI');
      let hero;
      if (s) {
        const persen = Math.round(s.tercatat / 293 * 100);
        hero = `<div class="kartu hero"><div class="baris antara" style="align-items:flex-start;gap:16px">
          <div><div class="baris"><span class="lencana l-ok">${ikon('circle-dot')}Sesi Aktif</span><span class="mini redup">${esc(inst)}</span></div>
          <h2 class="judul-hal" style="margin-top:8px">Sesi Panen — ${esc(tglId(s.tanggal, true))}</h2><div class="sub-hal">Dibuka oleh ${esc(s.dibuka_oleh || '-')}</div></div>
          <div class="baris">${bisaInput ? `<a class="tombol aksen besar" href="#/input">${ikon('circle-plus')} Input Panen</a>` : ''}${koord ? `<a class="tombol garis besar" href="#/sortir">${ikon('clipboard-check')} Sortir & Tutup</a>` : ''}</div></div>
          <div class="grid g2" style="margin-top:18px">
            <div class="kotak-angka"><div class="ik-b">${ikon('trees')}</div><div style="flex:1"><small>Progres pencatatan pohon</small><b>${angka(s.tercatat)} / 293</b> <span class="mini redup">pohon (${persen}%)</span><div class="bar-kemajuan" style="margin-top:6px"><i style="width:${persen}%"></i></div></div></div>
            <div class="kotak-angka"><div class="ik-b" style="background:#FEF3C7;color:#B45309">${ikon('layers')}</div><div><small>Akumulasi hasil panen sesi ini</small><b>${angka(s.total_buah)}</b> <span class="mini redup">buah · ${angka(s.tandan)} tandan</span></div></div>
          </div></div>`;
      } else {
        const t = d.sesiTerakhir;
        hero = `<div class="kartu hero"><div class="baris antara" style="gap:16px"><div><span class="lencana l-abu">Tidak ada sesi aktif</span>
          <h2 class="judul-hal" style="margin-top:8px">Belum ada sesi panen yang dibuka</h2>
          <div class="sub-hal">${koord ? 'Buka sesi panen agar petugas dapat mulai mencatat dari ponsel.' : 'Koordinator akan membuka sesi panen saat kegiatan panen dimulai.'}${t ? ' Sesi terakhir: ' + esc(tglId(t.tanggal)) + ' (' + angka(t.buah) + ' buah).' : ''}</div></div>
          ${koord ? `<button class="tombol aksen besar" data-aksi="buka-sesi">${ikon('circle-plus')} Buka Sesi Panen</button>` : ''}</div></div>`;
      }
      const opt = d.serangan;
      const kartuBa = d.ba ? `<a class="kartu ketuk stat" href="#/ba" style="text-decoration:none;color:inherit"><span class="ik-sudut kuning">${ikon('file-pen-line')}</span><span class="lbl">Berita acara perlu tindakan</span><b>${angka(d.ba.draft + d.ba.belumScan)}<small>dokumen</small></b><span class="baris">${d.ba.draft ? `<span class="lencana l-kuning">${d.ba.draft} draft</span>` : ''}${d.ba.belumScan ? `<span class="lencana l-biru">${d.ba.belumScan} belum scan TTD</span>` : ''}${!d.ba.draft && !d.ba.belumScan ? '<span class="lencana l-ok">Semua beres</span>' : ''}</span></a>`
        : `<a class="kartu ketuk stat" href="#/laporan" style="text-decoration:none;color:inherit"><span class="ik-sudut">${ikon('sprout')}</span><span class="lbl">Buah dijadikan bibit ${d.tahun}</span><b>${angka(d.bibitTahun)}<small>butir</small></b><span class="mini redup">dari ${angka(d.jumlahSesi)} sesi panen</span></a>`;
      const blok = d.blokTahun || {}, maksBlok = Math.max(1, blok.A || 0, blok.B || 0, blok.C || 0);
      ctx.el.innerHTML = `${hero}
        <div class="grid g4" style="margin-top:16px">
          <a class="kartu ketuk stat" href="#/laporan" style="text-decoration:none;color:inherit"><span class="ik-sudut">${ikon('chart-column')}</span><span class="lbl">Total panen tahun ${d.tahun}</span><b>${angka(d.totalTahun)}<small>buah</small></b><span class="mini redup">${angka(d.jumlahSesi)} sesi panen</span></a>
          <a class="kartu ketuk stat" href="#/pohon" style="text-decoration:none;color:inherit"><span class="ik-sudut kuning">${ikon('shield-check')}</span><span class="lbl">Pohon bersertifikat <span class="lencana l-pit">PIT</span></span><b>${angka(d.pit.total)}<small>pohon</small></b><span class="mini redup">A ${d.pit.blok.A} · B ${d.pit.blok.B} · C ${d.pit.blok.C}</span></a>
          <a class="kartu ketuk stat" href="#/serangan" style="text-decoration:none;color:inherit"><span class="ik-sudut ${opt.belum ? 'merah' : ''}">${ikon('bug')}</span><span class="lbl">Laporan hama belum ditindaklanjuti</span><b class="${opt.belum ? 'bahaya-t' : ''}">${angka(opt.belum)}<small>laporan</small></b>${opt.berat ? `<span class="lencana l-berat">${opt.berat} tingkat berat</span>` : '<span class="mini redup">Pantau di menu Hama & Penyakit</span>'}</a>
          ${kartuBa}
        </div>
        <div class="grid g2" style="margin-top:16px">
          <div class="kartu"><div class="kartu-kepala"><div><div class="h2">Perolehan Buah per Blok</div><div class="mini redup">Tahun ${d.tahun}, semua sesi</div></div><span class="mini redup">Total ${angka(d.totalTahun)} buah</span></div>
            <div class="blok-bar">${['A', 'B', 'C'].map((b) => `<div class="br"><div class="baris antara"><span><b>Blok ${b}</b> <span class="mini redup">(Pohon ${b === 'A' ? '1–76' : b === 'B' ? '77–159' : '160–293'})</span></span><span class="tebal angka">${angka(blok[b])} buah</span></div><div class="bar-kemajuan"><i style="width:${Math.round((blok[b] || 0) / maksBlok * 100)}%"></i></div></div>`).join('')}</div></div>
          <div class="kartu"><div class="kartu-kepala"><div><div class="h2">Tren Perolehan per Sesi</div><div class="mini redup">Sesi terakhir tahun ${d.tahun}</div></div></div>
            ${d.tren.length ? grafikBatang(d.tren.map((t) => ({ label: tglPendek(t.label), buah: t.buah, bibit: t.bibit })), ['buah', 'bibit'], ['#2F6B4F', '#F2B134'], { legenda: ['Total buah', 'Bibit'], nilai: true, tinggi: 200 }) : kosong('chart-column', 'Belum ada data panen', 'Grafik muncul setelah sesi panen pertama tercatat.')}</div>
        </div>`;
      ctx.on('click', '[data-aksi="buka-sesi"]', () => bukaSesiModal());
    });
  }
});

/* ======================= INPUT PANEN ======================= */
function bagiRata(total, n) { total = Math.max(0, Math.floor(Number(total) || 0)); n = Math.max(1, Math.floor(Number(n) || 1)); const b = Math.floor(total / n), s = total % n; return Array.from({ length: n }, (_, i) => b + (i < s ? 1 : 0)); }

Router.daftar('input', {
  judul: 'Input Panen', kerangka: 'form', jagaForm: true,
  muat: () => [['panen.list', {}]],
  render(ctx) {
    return muatHal(ctx).then(([pl]) => {
      if (!pl.sesi) {
        ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Input Panen</h1></div></div><div class="kartu">${kosong('calendar', 'Belum ada sesi panen aktif', 'Input panen dibuka setelah Koordinator membuka sesi panen.', Sesi.adalah('koordinator', 'admin') ? `<button class="tombol aksen" data-aksi="buka-sesi">${ikon('circle-plus')} Buka Sesi Panen</button>` : '')}</div>`;
        ctx.on('click', '[data-aksi="buka-sesi"]', () => bukaSesiModal());
        return;
      }
      const st = ctx.st, edit = ctx.q.id ? pl.data.find((x) => x.id === ctx.q.id) : null;
      if (ctx.q.id && !edit) { toast('Catatan tidak ditemukan di sesi aktif.', 'peringatan'); }
      let mode = edit ? edit.mode : (st.mode || 'Rinci');
      let tandan = edit ? String(edit.buah_tandan).split(',').map(Number) : [''];
      const pit = Sesi.pitSet(), s = pl.sesi;
      const sudah = {}; pl.data.forEach((c) => { sudah[c.pohon] = c; });
      ctx.el.innerHTML = `
        <div class="kepala-hal"><div><h1 class="judul-hal">${edit ? 'Ubah Catatan Panen' : 'Input Panen'}</h1><div class="sub-hal"><span class="lencana l-ok">${ikon('circle-dot')}Sesi Aktif</span> ${esc(tglId(s.tanggal, true))}</div></div>
          ${edit ? `<div class="aksi"><a class="tombol garis" href="#/riwayat">${ikon('chevron-left')} Kembali ke riwayat</a></div>` : ''}</div>
        <div class="grid g-utama">
          <form class="kartu" id="form-panen" novalidate>
            <div class="segmen penuh" role="tablist"><button type="button" data-mode="Rinci" class="${mode === 'Rinci' ? 'aktif' : ''}">Mode Rinci</button><button type="button" data-mode="Cepat" class="${mode === 'Cepat' ? 'aktif' : ''}">Input Cepat</button></div>
            <div style="margin-top:18px" class="bidang"><span class="baris antara">Nomor Pohon <span class="mini redup">Rentang 1–293</span></span>
              <input class="in besar" id="f-pohon" name="pohon" type="number" inputmode="numeric" min="1" max="293" placeholder="mis. 42" value="${edit ? edit.pohon : ''}" ${edit ? 'readonly' : ''} autocomplete="off"><small class="galat" data-galat="pohon"></small></div>
            <div class="baris" id="info-pohon" style="margin-top:8px;min-height:24px"></div>
            <div id="peringatan-dup" style="margin-top:10px"></div>
            <hr class="pemisah">
            <div class="baris antara"><div><div class="tebal">Jumlah Tandan</div><div class="mini redup">Tandan yang dipanen dari pohon ini</div></div>
              <div class="stepper"><button type="button" data-step="-1" aria-label="Kurangi tandan">${ikon('minus')}</button><output id="f-n">${tandan.length}</output><button type="button" data-step="1" aria-label="Tambah tandan">${ikon('plus')}</button></div></div>
            <div id="blok-cepat" style="margin-top:16px" ${mode === 'Cepat' ? '' : 'hidden'}>${bidang({ nama: 'total_buah', label: 'Total buah dipanen', tipe: 'number', sfx: 'buah', attr: 'id="f-total" min="0"', nilai: edit && mode === 'Cepat' ? edit.total_buah : '' })}</div>
            <div style="margin-top:16px"><div class="tebal kecil" id="lbl-tandan" style="margin-bottom:8px">${mode === 'Cepat' ? 'Pembagian rata per tandan <span class="redup">(dapat diedit)</span>' : 'Jumlah buah per tandan'}</div><div class="tandan-grid" id="grid-tandan"></div><small class="galat" data-galat="tandan"></small></div>
            <div class="bilah-simpan lengket-hp"><div class="total"><span id="f-jml">Total: 0 buah</span><small>${esc(Sesi.me.nama)} · ${esc(sekarangTeks().slice(11))}</small></div>
              <button type="submit" class="tombol aksen besar dorong" id="btn-simpan">${ikon('save')} ${edit ? 'Simpan Perubahan' : 'Simpan'}</button></div>
          </form>
          <div class="tumpuk sembunyi-hp">
            <div class="kartu"><div class="h3">Ringkasan Sesi</div><div class="grid g2" style="margin-top:12px">
              <div class="stat"><span class="lbl">Pohon tercatat</span><b>${angka(s.tercatat)}<small>/ 293</small></b></div><div class="stat"><span class="lbl">Total buah</span><b>${angka(s.total_buah)}</b></div></div>
              <div class="bar-kemajuan" style="margin-top:12px"><i style="width:${Math.round(s.tercatat / 293 * 100)}%"></i></div></div>
            <div class="kartu"><div class="kartu-kepala"><div class="h3">Entri Terakhir</div><a href="#/riwayat" class="kecil">Lihat semua</a></div>
              ${pl.data.length ? pl.data.slice(0, 6).map((c) => `<div class="baris antara" style="padding:8px 0;border-bottom:1px solid var(--garis)"><span>Pohon #${c.pohon} <span class="mini redup">Blok ${c.blok}</span> ${c.pit ? '<span class="lencana l-pit">PIT</span>' : ''}</span><b class="angka">${angka(c.total_buah)} buah</b></div>`).join('') : '<p class="redup kecil">Belum ada entri pada sesi ini.</p>'}</div>
          </div>
        </div>`;
      const f = $('#form-panen', ctx.el), grid = $('#grid-tandan', f), elN = $('#f-n', f), elTotal = $('#f-total', f), elPohon = $('#f-pohon', f);
      const gambarGrid = () => {
        grid.innerHTML = tandan.map((v, i) => `<label>Tandan ${i + 1}<input type="number" inputmode="numeric" min="0" data-tandan="${i}" value="${v === '' ? '' : v}" aria-label="Buah tandan ${i + 1}"></label>`).join('');
        elN.textContent = tandan.length; hitung();
      };
      const hitung = () => {
        const tot = tandan.reduce((a, b) => a + (Number(b) || 0), 0);
        $('#f-jml', f).textContent = 'Total: ' + angka(tot) + ' buah';
        return tot;
      };
      const infoPohon = () => {
        const n = Number(elPohon.value), ok = Number.isInteger(n) && n >= 1 && n <= 293;
        $('#info-pohon', f).innerHTML = ok ? `<span class="lencana l-hijau">${ikon('map-pin')}Blok ${blokDari(n)} (${blokDari(n) === 'A' ? '1–76' : blokDari(n) === 'B' ? '77–159' : '160–293'})</span>${pit[n] ? lencanaPit() : ''}` : (elPohon.value ? '<span class="mini bahaya-t">Nomor pohon harus 1 sampai 293.</span>' : '');
        const d = ok && sudah[n] && (!edit || sudah[n].id !== edit.id) ? sudah[n] : null;
        $('#peringatan-dup', f).innerHTML = d ? `<div class="catatan peringatan">${ikon('triangle-alert')}<p>Pohon #${n} sudah tercatat pada sesi ini oleh <b>${esc(d.petugas)}</b> (${esc(String(d.waktu).slice(11, 16))}, ${angka(d.total_buah)} buah). Simpan untuk memperbarui, atau periksa <a href="#/riwayat">riwayat</a>.</p></div>` : '';
      };
      const terapkanCepat = () => { if (mode !== 'Cepat') return; const t = elTotal.value; tandan = t === '' ? tandan.map(() => '') : bagiRata(t, tandan.length); gambarGrid(); };
      gambarGrid(); infoPohon();
      ctx.on('click', '[data-mode]', (e, b) => {
        mode = b.getAttribute('data-mode'); if (!edit) st.mode = mode;
        $$('[data-mode]', f).forEach((x) => x.classList.toggle('aktif', x === b));
        $('#blok-cepat', f).hidden = mode !== 'Cepat';
        $('#lbl-tandan', f).innerHTML = mode === 'Cepat' ? 'Pembagian rata per tandan <span class="redup">(dapat diedit)</span>' : 'Jumlah buah per tandan';
        if (mode === 'Cepat') { if (elTotal.value === '' && tandan.some((x) => x !== '')) elTotal.value = hitung(); terapkanCepat(); }
      });
      ctx.on('click', '[data-step]', (e, b) => {
        const n = Math.max(1, Math.min(60, tandan.length + Number(b.getAttribute('data-step'))));
        if (n > tandan.length) tandan.push(''); else tandan = tandan.slice(0, n);
        if (mode === 'Cepat') terapkanCepat(); else gambarGrid();
      });
      ctx.on('input', '#f-pohon', infoPohon);
      ctx.on('input', '#f-total', terapkanCepat);
      ctx.on('input', '[data-tandan]', (e, i) => { tandan[Number(i.getAttribute('data-tandan'))] = i.value === '' ? '' : Number(i.value); const tot = hitung(); if (mode === 'Cepat') elTotal.value = tot; });
      ctx.on('keydown', '[data-tandan]', (e, i) => { if (e.key === 'Enter') { e.preventDefault(); const nx = $(`[data-tandan="${Number(i.getAttribute('data-tandan')) + 1}"]`, f); if (nx) nx.focus(); else $('#btn-simpan', f).focus(); } });
      const kirim = (perbarui) => {
        const pohon = Number(elPohon.value), btn = $('#btn-simpan', f);
        tampilGalat(f, null);
        if (!Number.isInteger(pohon) || pohon < 1 || pohon > 293) return tampilGalat(f, { fields: { pohon: 'Nomor pohon harus 1 sampai 293.' } });
        if (tandan.some((v) => v === '' || !Number.isInteger(Number(v)) || Number(v) < 0)) return tampilGalat(f, { fields: { tandan: 'Isi jumlah buah setiap tandan (bilangan bulat, tidak negatif).' } });
        const payload = { pohon, mode, tandan: tandan.map(Number) };
        if (mode === 'Cepat') payload.total_buah = hitung();
        if (edit) payload.id = edit.id; if (perbarui) payload.perbarui = true;
        sibuk(btn, T('panen.simpan', payload, { sesudah: [['panen.list', {}]] })).then((r) => {
          toast(`Pohon #${r.pohon} tersimpan: ${angka(r.total_buah)} buah dari ${r.jml_tandan} tandan.`);
          if (edit) Router.ke('riwayat'); else { Router.segarkan(); setTimeout(() => { const p = $('#f-pohon'); if (p) p.focus(); }, 60); }
        }).catch((er) => {
          if (er.code === 'DUPLIKAT') return konfirmasi('Pohon #' + pohon + ' sudah tercatat', esc(er.message) + '<br><br>Simpan untuk <b>memperbarui</b> catatan tersebut dengan data baru?', { ya: 'Perbarui catatan' }).then((y) => { if (y) kirim(true); });
          tampilGalat(f, er);
        });
      };
      f.addEventListener('submit', (e) => { e.preventDefault(); kirim(false); });
      if (!edit) ctx.nanti(() => { if (window.matchMedia('(min-width: 761px)').matches) elPohon.focus(); });
    });
  }
});

/* ======================= RIWAYAT SESI AKTIF ======================= */
Router.daftar('riwayat', {
  judul: 'Riwayat Sesi Aktif',
  muat: () => [['panen.list', {}]],
  render(ctx) {
    return muatHal(ctx).then(([pl]) => {
      if (!pl.sesi) { ctx.el.innerHTML = `<div class="kepala-hal"><h1 class="judul-hal">Riwayat Panen Sesi Aktif</h1></div><div class="kartu">${kosong('history', 'Belum ada sesi panen aktif', 'Riwayat tampil setelah sesi dibuka dan pohon mulai dicatat.')}</div>`; return; }
      const st = ctx.st; st.blok = st.blok || ''; st.cari = st.cari || '';
      const s = pl.sesi;
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Riwayat Panen Sesi Aktif</h1><div class="sub-hal">${esc(tglId(s.tanggal, true))} · ${angka(s.tercatat)} / 293 pohon · ${angka(s.total_buah)} buah</div></div>
          <div class="aksi">${Sesi.bisa('input') ? `<a class="tombol aksen" href="#/input">${ikon('circle-plus')} Input Panen</a>` : ''}</div></div>
        <div class="kartu rata" style="padding:12px;margin-bottom:16px"><div class="baris">
          <div class="in-ikon" style="flex:1;min-width:200px">${ikon('search')}<input class="in" id="cari" type="search" inputmode="numeric" placeholder="Cari nomor pohon…" value="${esc(st.cari)}"></div>
          <div class="chips">${[['', 'Semua'], ['A', 'Blok A (1–76)'], ['B', 'Blok B (77–159)'], ['C', 'Blok C (160–293)']].map((b) => `<button class="chip ${st.blok === b[0] ? 'aktif' : ''}" data-blok="${b[0]}">${b[1]}</button>`).join('')}</div></div></div>
        <div id="daftar-riwayat" class="grid g2"></div>`;
      const gambar = () => {
        const rows = pl.data.filter((c) => (!st.blok || c.blok === st.blok) && (!st.cari || String(c.pohon).indexOf(st.cari) === 0));
        $('#daftar-riwayat', ctx.el).innerHTML = rows.length ? rows.map((c) => `<div class="item">
          <div class="atas"><b style="font-size:17px">Pohon #${c.pohon}</b><span class="lencana l-hijau">Blok ${c.blok}</span>${c.pit ? lencanaPit() : ''}<span class="lencana l-abu dorong">${esc(c.mode)}</span></div>
          <div class="meta"><span>${ikon('user-round', 'k')}${esc(c.petugas)}</span><span>${ikon('history', 'k')}${esc(String(c.waktu).slice(11, 16))}</span>${c.diubah_oleh ? `<span>${ikon('pencil', 'k')}diubah ${esc(c.diubah_oleh)}</span>` : ''}</div>
          <div class="angka2"><div><small>Jumlah tandan</small><b>${c.jml_tandan} tandan</b></div><div><small>Total buah</small><b>${angka(c.total_buah)} buah</b></div></div>
          <div class="mini redup">Per tandan: ${esc(String(c.buah_tandan).replace(/,/g, ' · '))}</div>
          ${c.bisaUbah ? `<div class="baris akhir"><a class="tombol garis kecil" href="#/input?id=${encodeURIComponent(c.id)}">${ikon('pencil', 'k')} Edit</a><button class="tombol bahaya-garis kecil" data-hapus="${esc(c.id)}" data-pohon="${c.pohon}">${ikon('trash-2', 'k')} Hapus</button></div>` : ''}
        </div>`).join('') : `<div class="kartu" style="grid-column:1/-1">${kosong('search', pl.data.length ? 'Tidak ada yang cocok' : 'Belum ada pohon tercatat', pl.data.length ? 'Ubah kata kunci atau filter blok.' : 'Mulai dari menu Input Panen.')}</div>`;
      };
      gambar();
      ctx.on('input', '#cari', (e, i) => { st.cari = i.value.trim(); gambar(); });
      ctx.on('click', '[data-blok]', (e, b) => { st.blok = b.getAttribute('data-blok'); $$('[data-blok]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); gambar(); });
      ctx.on('click', '[data-hapus]', (e, b) => {
        konfirmasi('Hapus catatan pohon #' + b.getAttribute('data-pohon') + '?', 'Data panen pohon ini pada sesi aktif akan dihapus. Tindakan tercatat di log aktivitas.', { ya: 'Hapus', bahaya: true }).then((y) => {
          if (y) sibuk(b, T('panen.hapus', { id: b.getAttribute('data-hapus') }, { sesudah: [['panen.list', {}]] })).then(() => { toast('Catatan dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat'));
        });
      });
    });
  }
});

/* ======================= SORTIR, TIM, BIAYA, TUTUP SESI ======================= */
Router.daftar('sortir', {
  judul: 'Sortir & Tutup Sesi', kerangka: 'form', jagaForm: true,
  muat: (q) => [['sesi.kelola', { sesi_id: (q && q.sesi) || '' }]],
  render(ctx) {
    const kunciMuat = { sesi_id: ctx.q.sesi || '' };
    return muatHal(ctx).then(([d]) => {
      if (!d.sesi) {
        ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Sortir & Tutup Sesi</h1><div class="sub-hal">Tidak ada sesi aktif.</div></div><div class="aksi"><button class="tombol aksen" data-aksi="buka-sesi">${ikon('circle-plus')} Buka Sesi Panen</button></div></div>
          <div class="kartu tanpa-pad"><div style="padding:16px 18px" class="h3">Sesi sebelumnya</div>${d.daftarSesi.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Tanggal</th><th>Status</th><th class="n">Pohon</th><th class="n">Total buah</th><th></th></tr></thead><tbody>${d.daftarSesi.map((s) => `<tr><td>${esc(tglId(s.tanggal, true))}</td><td>${lencanaStatus(s.status)}</td><td class="n">${angka(s.tercatat)}</td><td class="n">${angka(s.total_buah)}</td><td class="n"><a class="tombol garis kecil" href="#/sortir?sesi=${encodeURIComponent(s.id)}">Kelola</a></td></tr>`).join('')}</tbody></table></div>` : kosong('calendar', 'Belum ada sesi', 'Buka sesi panen pertama untuk mulai mencatat.')}</div>`;
        ctx.on('click', '[data-aksi="buka-sesi"]', () => bukaSesiModal(() => Router.ke('sortir')));
        return;
      }
      const st = ctx.st; st.tab = st.tab || 'sortir';
      const s = d.sesi, aktif = s.status === 'Aktif', terkunci = d.ba && d.ba.status !== 'Draft';
      const totalPanen = d.pohon.reduce((a, p) => a + p.total_buah, 0);
      const so = d.sortir || {};
      const sesudah = [['sesi.kelola', kunciMuat]];
      ctx.el.innerHTML = `<div class="kepala-hal"><div><h1 class="judul-hal">Sortir & Tutup Sesi Panen</h1><div class="sub-hal">${lencanaStatus(s.status)} ${esc(tglId(s.tanggal, true))} · ${angka(d.pohon.length)} pohon · ${angka(totalPanen)} buah</div></div>
          <div class="aksi"><select class="in" id="pilih-sesi" style="min-width:220px" aria-label="Pilih sesi">${d.daftarSesi.map((x) => `<option value="${esc(x.id)}"${x.id === s.id ? ' selected' : ''}>${esc(tglId(x.tanggal))} — ${esc(x.status)}</option>`).join('')}</select></div></div>
        <div class="langkah">${[['sortir', 'clipboard-check', '1. Sortir'], ['tim', 'users', '2. Tim Panen'], ['biaya', 'wallet', '3. Biaya'], ['tutup', 'lock', '4. Tutup Sesi']].map((t) => `<button data-tab="${t[0]}" class="${st.tab === t[0] ? 'aktif' : ''}">${ikon(t[1], 'k')}${t[2]}</button>`).join('')}</div>
        <div id="isi-tab"></div>`;
      ctx.on('change', '#pilih-sesi', (e, sel) => Router.ke('sortir', { sesi: sel.value }));
      ctx.on('click', '[data-tab]', (e, b) => { st.tab = b.getAttribute('data-tab'); $$('[data-tab]', ctx.el).forEach((x) => x.classList.toggle('aktif', x === b)); gambarTab(); });
      const wadah = () => $('#isi-tab', ctx.el);

      /* ---- Sortir ---- */
      let bibit = d.bibit.map((b) => ({ pohon: b.pohon, jumlah: b.jumlah, kualitas: b.kualitas }));
      const pohonMap = {}; d.pohon.forEach((p) => { pohonMap[p.pohon] = p; });
      const tabSortir = () => {
        const kat = [['rusak', 'Tidak Layak / Rusak'], ['kecil', 'Kecil'], ['ringan', 'Ringan'], ['kopong', 'Kopong'], ['lain', 'Keperluan Lain']];
        wadah().innerHTML = `${terkunci ? `<div class="catatan peringatan" style="margin-bottom:14px">${ikon('lock')}<p>Berita acara <b>${esc(d.ba.nomor)}</b> sudah <b>${esc(d.ba.status)}</b>. Data sortir bibit terkunci; koreksi dilakukan lewat revisi berita acara oleh Admin.</p></div>` : ''}
          <div class="grid g-utama"><div class="tumpuk" id="form-sortir">
            <div class="kartu"><div class="kartu-kepala"><div><div class="h2">Hasil Penyortiran Buah</div><div class="mini redup">Total per sesi untuk enam kategori</div></div></div>
              <div class="form-grid tiga">
                <label class="bidang"><span>Buah Dijadikan Bibit</span><div class="in-akhir"><input class="in" id="f-bibit" readonly value="${angka(bibit.reduce((a, b) => a + (Number(b.jumlah) || 0), 0))}" style="background:var(--latar)"><span class="sfx">buah</span></div><small class="pet">Terisi otomatis dari tabel bibit per pohon</small></label>
                ${kat.map((k) => bidang({ nama: k[0], label: k[1], tipe: 'number', nilai: so[k[0]] !== undefined ? so[k[0]] : '', sfx: 'buah', attr: 'min="0" ' + (terkunci ? '' : '') })).join('')}
              </div></div>
            <div class="kartu"><div class="kartu-kepala"><div><div class="h2">Daftar Buah Bibit per Pohon</div><div class="mini redup">Isi hanya pohon yang menghasilkan bibit pada sesi ini</div></div><span class="lencana l-hijau" id="tot-bibit">Total bibit: 0</span></div>
              <div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nomor pohon</th><th>Status</th><th class="n">Jumlah</th><th>Kualitas</th><th></th></tr></thead><tbody id="baris-bibit"></tbody></table></div>
              ${terkunci ? '' : `<button class="tombol garis kecil" style="margin-top:12px" data-aksi="tambah-bibit" ${d.pohon.length ? '' : 'disabled'}>${ikon('plus', 'k')} Tambah pohon</button>`}
              ${d.pohon.length ? '' : '<p class="redup kecil">Belum ada pohon dipanen pada sesi ini.</p>'}</div>
          </div>
          <div class="tumpuk sticky-atas"><div class="kartu"><div class="h2">Ringkasan Sortir vs Panen</div>
            <div class="baris antara" style="margin-top:14px"><span class="redup">Total panen</span><b class="angka">${angka(totalPanen)} buah</b></div>
            <div class="baris antara" style="margin-top:8px"><span class="redup">Total tersortir</span><b class="angka" id="tot-sortir">0 buah</b></div>
            <div id="selisih" style="margin-top:12px"></div>
            ${terkunci ? '' : `<button class="tombol penuh besar" style="margin-top:14px" data-aksi="simpan-sortir">${ikon('save')} Simpan Sortir</button>`}
            ${so.disimpan_oleh ? `<p class="mini redup" style="margin:10px 0 0">Terakhir disimpan ${esc(so.disimpan_oleh)}, ${esc(waktuId(so.disimpan_pada))}</p>` : ''}</div>
            <div class="kartu" id="kotak-ba"></div></div></div>`;
        const tb = $('#baris-bibit', ctx.el), kualitas = d.kualitas;
        const opsiPohon = (pilih) => `<option value="">Pilih pohon…</option>` + d.pohon.map((p) => `<option value="${p.pohon}"${Number(pilih) === p.pohon ? ' selected' : ''}>#${p.pohon} (Blok ${p.blok}) — ${angka(p.total_buah)} buah</option>`).join('');
        const gambarBibit = () => {
          tb.innerHTML = bibit.length ? bibit.map((b, i) => { const p = pohonMap[b.pohon]; return `<tr data-i="${i}">
            <td style="min-width:200px"><select class="in" data-f="pohon" ${terkunci ? 'disabled' : ''}>${opsiPohon(b.pohon)}</select></td>
            <td>${p && p.pit ? '<span class="lencana l-pit">Pohon PIT</span>' : (p ? '<span class="lencana l-abu">Non-PIT</span>' : '')}</td>
            <td class="n" style="width:110px"><input class="in" data-f="jumlah" type="number" inputmode="numeric" min="0" max="${p ? p.total_buah : ''}" value="${b.jumlah === '' ? '' : b.jumlah}" style="text-align:right" ${terkunci ? 'disabled' : ''}></td>
            <td style="min-width:140px"><select class="in" data-f="kualitas" ${terkunci ? 'disabled' : ''}><option value="">Pilih…</option>${kualitas.map((q) => `<option${q === b.kualitas ? ' selected' : ''}>${esc(q)}</option>`).join('')}</select></td>
            <td class="c">${terkunci ? '' : `<button class="tombol hantu kecil ikon" data-hapus-bibit="${i}" aria-label="Hapus baris">${ikon('trash-2', 'k')}</button>`}</td></tr>`; }).join('') : `<tr><td colspan="5" class="redup kecil">Belum ada bibit. ${terkunci ? '' : 'Klik "Tambah pohon" bila ada buah yang dijadikan bibit.'}</td></tr>`;
          hitungSortir();
        };
        const hitungSortir = () => {
          const tBibit = bibit.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);
          const lain = ['rusak', 'kecil', 'ringan', 'kopong', 'lain'].reduce((a, k) => a + (Number(($(`[name="${k}"]`, ctx.el) || {}).value) || 0), 0);
          const tot = tBibit + lain, sel = totalPanen - tot;
          $('#f-bibit', ctx.el).value = angka(tBibit); $('#tot-bibit', ctx.el).textContent = 'Total bibit: ' + angka(tBibit);
          $('#tot-sortir', ctx.el).textContent = angka(tot) + ' buah';
          $('#selisih', ctx.el).innerHTML = sel === 0 ? `<div class="catatan ok">${ikon('circle-check')}<p>Sesuai — selisih 0 buah</p></div>` : `<div class="catatan peringatan">${ikon('triangle-alert')}<p>Selisih ${angka(Math.abs(sel))} buah ${sel > 0 ? '(belum tersortir)' : '(tersortir melebihi panen)'}</p></div>`;
          const hs = d.sortir, kotak = $('#kotak-ba', ctx.el);
          kotak.innerHTML = `<div class="h3">Berita Acara Bibit</div>` + (d.ba ? `<p class="kecil" style="margin:8px 0 12px">Nomor <b>${esc(d.ba.nomor)}</b> ${lencanaStatus(d.ba.status)}</p><a class="tombol garis penuh" href="#/ba?id=${encodeURIComponent(d.ba.id)}">${ikon('file-pen-line')} Buka berita acara</a>`
            : hs && hs.bibit > 0 ? `<p class="kecil redup" style="margin:8px 0 12px">Sortir berisi ${angka(hs.bibit)} buah bibit. Buat berita acara untuk administrasi UPTD.</p><button class="tombol aksen penuh" data-aksi="buat-ba">${ikon('file-pen-line')} Buat Berita Acara</button>`
              : `<p class="kecil redup" style="margin:8px 0 0">Tombol pembuatan berita acara muncul setelah sortir disimpan dengan Buah Dijadikan Bibit lebih dari nol.</p>`);
        };
        gambarBibit();
        $('#form-sortir', ctx.el).addEventListener('input', (e) => {
          const tr = e.target.closest('tr[data-i]');
          if (tr) { const i = Number(tr.getAttribute('data-i')), f = e.target.getAttribute('data-f'); bibit[i][f] = f === 'jumlah' ? (e.target.value === '' ? '' : Number(e.target.value)) : f === 'pohon' ? Number(e.target.value) || '' : e.target.value; if (f === 'pohon') gambarBibit(); else hitungSortir(); }
          else hitungSortir();
        });
        $('#form-sortir', ctx.el).addEventListener('change', (e) => { if (e.target.getAttribute('data-f') === 'pohon' || e.target.getAttribute('data-f') === 'kualitas') { const tr = e.target.closest('tr[data-i]'); if (tr) { const i = Number(tr.getAttribute('data-i')), f = e.target.getAttribute('data-f'); bibit[i][f] = f === 'pohon' ? Number(e.target.value) || '' : e.target.value; if (f === 'pohon') gambarBibit(); } } });
      };

      /* ---- Tim ---- */
      const tabTim = () => {
        wadah().innerHTML = `<div class="grid g-utama"><div class="kartu tanpa-pad"><div style="padding:16px 18px" class="baris antara"><div class="h2">Tim Panen</div><span class="lencana l-hijau">${d.tim.length} orang</span></div>
            ${d.tim.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Nama</th><th>Peran</th><th>Keterangan</th><th></th></tr></thead><tbody>${d.tim.map((t) => `<tr><td class="tebal">${esc(t.nama)}</td><td><span class="lencana ${t.peran === 'Pemanjat Kelapa' ? 'l-pit' : t.peran === 'Pemungut Kelapa' ? 'l-ok' : 'l-abu'}">${esc(t.peran)}</span></td><td class="redup">${esc(t.keterangan || '-')}</td><td class="n"><button class="tombol hantu kecil ikon" data-edit-tim="${esc(t.id)}" aria-label="Edit">${ikon('pencil', 'k')}</button><button class="tombol hantu kecil ikon" data-hapus-tim="${esc(t.id)}" aria-label="Hapus">${ikon('trash-2', 'k')}</button></td></tr>`).join('')}</tbody></table></div>` : `<div style="padding:0 18px 18px">${kosong('users', 'Belum ada tim', 'Catat pemanjat, pemungut, dan petugas lain yang terlibat.')}</div>`}</div>
          <form class="kartu" id="form-tim" novalidate><div class="h2" style="margin-bottom:12px">Tambah Anggota Tim</div><div class="form-grid">
            ${bidang({ nama: 'nama', label: 'Nama', wajib: true, ph: 'Nama lengkap' })}
            ${bidang({ nama: 'peran_pilih', label: 'Peran', tipe: 'select', pilihan: ['Pemanjat Kelapa', 'Pemungut Kelapa', 'Petugas Lain'] })}
            <div id="peran-lain" hidden>${bidang({ nama: 'peran_lain', label: 'Peran lain', ph: 'mis. Pengangkut, Pencatat lapangan' })}</div>
            ${bidang({ nama: 'keterangan', label: 'Keterangan (opsional)' })}
            <button class="tombol" type="submit">${ikon('user-plus')} Tambah</button></div></form></div>`;
        const ft = $('#form-tim', ctx.el);
        ft.addEventListener('change', (e) => { if (e.target.name === 'peran_pilih') $('#peran-lain', ft).hidden = e.target.value !== 'Petugas Lain'; });
        ft.addEventListener('submit', (e) => {
          e.preventDefault(); const v = nilaiForm(ft), peran = v.peran_pilih === 'Petugas Lain' ? (v.peran_lain || 'Petugas Lain') : v.peran_pilih;
          sibuk($('button[type=submit]', ft), T('tim.simpan', { sesi_id: s.id, nama: v.nama, peran, keterangan: v.keterangan }, { sesudah })).then(() => { toast(v.nama + ' ditambahkan ke tim.'); Router.segarkan(); }).catch((er) => tampilGalat(ft, er));
        });
      };

      /* ---- Biaya ---- */
      const tabBiaya = () => {
        const total = d.biaya.reduce((a, b) => a + (Number(b.jumlah) || 0), 0);
        wadah().innerHTML = `<div class="grid g-utama"><div class="kartu tanpa-pad"><div style="padding:16px 18px" class="baris antara"><div class="h2">Biaya Operasional Panen</div><b class="angka">Total: ${rupiah(total)}</b></div>
            ${d.biaya.length ? `<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Uraian</th><th class="n">Jumlah</th><th>Keterangan</th><th></th></tr></thead><tbody>${d.biaya.map((b) => `<tr><td class="tebal">${esc(b.uraian)}</td><td class="n angka">${rupiah(b.jumlah)}</td><td class="redup">${esc(b.keterangan || '-')}</td><td class="n"><button class="tombol hantu kecil ikon" data-edit-biaya="${esc(b.id)}" aria-label="Edit">${ikon('pencil', 'k')}</button><button class="tombol hantu kecil ikon" data-hapus-biaya="${esc(b.id)}" aria-label="Hapus">${ikon('trash-2', 'k')}</button></td></tr>`).join('')}</tbody><tfoot><tr><td>Total biaya sesi</td><td class="n">${rupiah(total)}</td><td colspan="2"></td></tr></tfoot></table></div>` : `<div style="padding:0 18px 18px">${kosong('wallet', 'Belum ada biaya', 'Catat upah, konsumsi, transportasi, dan biaya lain.')}</div>`}</div>
          <form class="kartu" id="form-biaya" novalidate><div class="h2" style="margin-bottom:12px">Tambah Biaya</div><div class="form-grid">
            ${bidang({ nama: 'uraian', label: 'Uraian biaya', wajib: true, ph: 'mis. Upah pemanjat 4 orang' })}
            ${bidang({ nama: 'jumlah', label: 'Jumlah (Rp)', tipe: 'number', wajib: true, ph: '600000', pet: 'Tulis angka tanpa titik atau koma.' })}
            ${bidang({ nama: 'keterangan', label: 'Keterangan (opsional)' })}
            <button class="tombol" type="submit">${ikon('plus')} Tambah Biaya</button></div></form></div>`;
        const fb = $('#form-biaya', ctx.el);
        fb.addEventListener('submit', (e) => { e.preventDefault(); const v = nilaiForm(fb); sibuk($('button[type=submit]', fb), T('biaya.simpan', Object.assign({ sesi_id: s.id }, v), { sesudah })).then(() => { toast('Biaya ditambahkan.'); Router.segarkan(); }).catch((er) => tampilGalat(fb, er)); });
      };

      /* ---- Tutup sesi ---- */
      const tabTutup = () => {
        const cek = [[d.pohon.length > 0, angka(d.pohon.length) + ' pohon dipanen (' + angka(totalPanen) + ' buah)'], [!!d.sortir, d.sortir ? 'Sortir tersimpan (' + angka(d.sortir.total) + ' buah, bibit ' + angka(d.sortir.bibit) + ')' : 'Sortir belum disimpan'], [d.tim.length > 0, d.tim.length + ' anggota tim tercatat'], [true, 'Biaya: ' + rupiah(d.biaya.reduce((a, b) => a + (Number(b.jumlah) || 0), 0))]];
        wadah().innerHTML = `<div class="kartu" style="max-width:720px"><div class="h2">Tutup Sesi Panen</div><p class="redup kecil">Setelah ditutup, Petugas Pencatat tidak dapat menambah atau mengubah data. Koordinator dan Admin tetap dapat mengubah data bila diperlukan. Salinan spreadsheet dibuat otomatis.</p>
          <div style="display:grid;gap:10px;margin:16px 0">${cek.map((c) => `<div class="baris nowrap">${c[0] ? `<span class="ok-t">${ikon('circle-check')}</span>` : `<span class="bahaya-t">${ikon('circle-x')}</span>`}<span>${esc(c[1])}</span></div>`).join('')}</div>
          ${aktif ? `<button class="tombol bahaya besar" data-aksi="tutup" ${d.sortir && d.pohon.length ? '' : 'disabled'}>${ikon('lock')} Tutup Sesi Panen</button>${!d.sortir ? '<p class="mini bahaya-t" style="margin-top:8px">Simpan hasil sortir terlebih dahulu.</p>' : ''}`
            : `<div class="catatan info">${ikon('info')}<p>Sesi ini sudah ditutup. Lihat <a href="#/laporan?sesi=${encodeURIComponent(s.id)}">laporan sesi</a>.</p></div>`}</div>`;
      };
      const gambarTab = () => ({ sortir: tabSortir, tim: tabTim, biaya: tabBiaya, tutup: tabTutup })[st.tab]();
      gambarTab();

      /* ---- aksi ---- */
      ctx.on('click', '[data-aksi="tambah-bibit"]', () => { bibit.push({ pohon: '', jumlah: '', kualitas: '' }); tabSortirUlang(); });
      const tabSortirUlang = () => { const nilai = {}; ['rusak', 'kecil', 'ringan', 'kopong', 'lain'].forEach((k) => { const i = $(`[name="${k}"]`, ctx.el); if (i) nilai[k] = i.value; }); tabSortir(); Object.keys(nilai).forEach((k) => { $(`[name="${k}"]`, ctx.el).value = nilai[k]; }); $('#form-sortir', ctx.el).dispatchEvent(new Event('input')); };
      ctx.on('click', '[data-hapus-bibit]', (e, b) => { bibit.splice(Number(b.getAttribute('data-hapus-bibit')), 1); tabSortirUlang(); });
      ctx.on('click', '[data-aksi="simpan-sortir"]', (e, btn) => {
        const f = $('#form-sortir', ctx.el), v = nilaiForm(f);
        const isi = bibit.filter((b) => b.pohon !== '' || b.jumlah !== '');
        const salah = isi.find((b) => !b.pohon || !(Number(b.jumlah) > 0) || !b.kualitas);
        if (salah) return toast('Lengkapi nomor pohon, jumlah (> 0), dan kualitas setiap baris bibit, atau hapus barisnya.', 'galat');
        const payload = { sesi_id: s.id, rusak: v.rusak, kecil: v.kecil, ringan: v.ringan, kopong: v.kopong, lain: v.lain, bibit: isi };
        sibuk(btn, T('sortir.simpan', payload, { sesudah })).then((r) => { toast('Hasil sortir disimpan.' + (r.selisih ? ' Selisih ' + angka(Math.abs(r.selisih)) + ' buah.' : '')); if (r.info) toast(r.info, 'peringatan', 6000); Router.segarkan(); }).catch((er) => tampilGalat(f, er));
      });
      ctx.on('click', '[data-aksi="buat-ba"]', (e, btn) => {
        sibuk(btn, T('ba.buat', { sesi_id: s.id })).then((ba) => { toast('Draft ' + ba.nomor + ' dibuat.'); Router.ke('ba', { id: ba.id }); }).catch((er) => toast(er.message, 'galat'));
      });
      const ubahModal = (judul, aksi, data, kolom) => modal({ judul, isi: `<div class="form-grid">${kolom.map((k) => bidang(Object.assign({ nilai: data[k.nama] }, k))).join('')}</div>`,
        tombol: [{ label: 'Batal', kelas: 'garis' }, { label: 'Simpan', aksi: (m) => T(aksi, Object.assign({ id: data.id, sesi_id: s.id }, nilaiForm(m.isi)), { sesudah }).then(() => { toast('Perubahan disimpan.'); Router.segarkan(); }) }] });
      ctx.on('click', '[data-edit-tim]', (e, b) => { const t = d.tim.find((x) => x.id === b.getAttribute('data-edit-tim')); ubahModal('Ubah Anggota Tim', 'tim.simpan', t, [{ nama: 'nama', label: 'Nama', wajib: true }, { nama: 'peran', label: 'Peran', pet: 'Pemanjat Kelapa / Pemungut Kelapa / peran lain' }, { nama: 'keterangan', label: 'Keterangan' }]); });
      ctx.on('click', '[data-edit-biaya]', (e, b) => { const t = d.biaya.find((x) => x.id === b.getAttribute('data-edit-biaya')); ubahModal('Ubah Biaya', 'biaya.simpan', t, [{ nama: 'uraian', label: 'Uraian', wajib: true }, { nama: 'jumlah', label: 'Jumlah (Rp)', tipe: 'number' }, { nama: 'keterangan', label: 'Keterangan' }]); });
      const hapus = (aksi, id, nama) => konfirmasi('Hapus ' + nama + '?', 'Data akan dihapus dari sesi ini.', { ya: 'Hapus', bahaya: true }).then((y) => { if (y) T(aksi, { id }, { sesudah }).then(() => { toast('Dihapus.'); Router.segarkan(); }).catch((er) => toast(er.message, 'galat')); });
      ctx.on('click', '[data-hapus-tim]', (e, b) => { const t = d.tim.find((x) => x.id === b.getAttribute('data-hapus-tim')); hapus('tim.hapus', t.id, t.nama); });
      ctx.on('click', '[data-hapus-biaya]', (e, b) => { const t = d.biaya.find((x) => x.id === b.getAttribute('data-hapus-biaya')); hapus('biaya.hapus', t.id, t.uraian); });
      ctx.on('click', '[data-aksi="tutup"]', (e, btn) => {
        konfirmasi('Tutup sesi panen ' + tglId(s.tanggal) + '?', 'Pencatat tidak bisa lagi menambah atau mengubah data sesi ini.', { ya: 'Tutup Sesi', bahaya: true }).then((y) => {
          if (y) sibuk(btn, T('sesi.tutup', { sesi_id: s.id }, { sesudah: [['sesi.kelola', { sesi_id: s.id }]] })).then(() => { toast('Sesi panen ditutup. Laporan sesi siap.'); Router.ke('sortir', { sesi: s.id }); }).catch((er) => toast(er.message, 'galat'));
        });
      });
    });
  }
});
