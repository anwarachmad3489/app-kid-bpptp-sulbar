/**
 * cetak.js — Mesin template PDF (salinan identik backend/Cetak.gs; dipakai server & peramban).
 * Satu fungsi render(jenis, data, template) menghasilkan HTML siap cetak A4/F4.
 * Server memakainya untuk PDF final berita acara; peramban untuk pratinjau dan Cetak/Simpan PDF.
 * Tata letak memakai tabel (tanpa flex/grid) agar konverter PDF Google Drive menampilkannya sama.
 */
var CETAK = (function () {
  var FONT = ['Times New Roman', 'Arial', 'Georgia', 'Verdana', 'Tahoma'];
  var JENIS = {
    lap_sesi: 'Laporan Sesi Panen', rekap_sesi: 'Rekapitulasi per Sesi Panen', rekap_pohon: 'Rekapitulasi per Pohon',
    rekap_tahun: 'Rekapitulasi per Tahun', lap_pml: 'Laporan Pemeliharaan Tanaman', lap_opt: 'Laporan Serangan Hama dan Penyakit',
    ba: 'Berita Acara Pengambilan Buah Bibit'
  };
  var BAGIAN = {
    lap_sesi: [['ringkasan', 'Ringkasan sesi'], ['per_blok', 'Total per blok'], ['pit_vs', 'Perbandingan PIT vs non-PIT'], ['tabel', 'Tabel panen per pohon'], ['sortir', 'Hasil sortir'], ['bibit', 'Bibit per pohon asal'], ['tim', 'Tim panen'], ['biaya', 'Biaya panen'], ['foto', 'Dokumentasi foto'], ['ttd', 'Tanda tangan']],
    rekap_sesi: [['ringkasan', 'Ringkasan'], ['grafik', 'Grafik per sesi'], ['tabel', 'Tabel rekap'], ['ttd', 'Tanda tangan']],
    rekap_pohon: [['ringkasan', 'Ringkasan & PIT vs non-PIT'], ['tabel', 'Tabel rekap per pohon'], ['ttd', 'Tanda tangan']],
    rekap_tahun: [['ringkasan', 'Ringkasan'], ['grafik', 'Grafik per tahun'], ['tabel', 'Tabel rekap per tahun'], ['ttd', 'Tanda tangan']],
    lap_pml: [['ringkasan', 'Ringkasan'], ['grafik', 'Grafik per bulan'], ['rekap_jenis', 'Rekap per jenis'], ['rekap_blok', 'Rekap per blok'], ['tabel', 'Daftar kegiatan'], ['ttd', 'Tanda tangan']],
    lap_opt: [['ringkasan', 'Ringkasan status'], ['tabel', 'Daftar laporan serangan'], ['ttd', 'Tanda tangan']],
    ba: [['pembuka', 'Kalimat pembuka (tanggal & lokasi)', 1], ['tabel_bibit', 'Tabel bibit per pohon asal', 1], ['rekap_kualitas', 'Rekap kualitas'], ['info_admin', 'Informasi administrasi'], ['tim', 'Tim pengambilan', 1], ['catatan', 'Catatan'], ['foto', 'Dokumentasi foto', 1], ['penutup', 'Kalimat penutup'], ['ttd', 'Tanda tangan', 1]]
  };
  /* Kolom: [kunci, judul, wajib, tersembunyi-bawaan] */
  var KOLOM = {
    lap_sesi: { tabel: [['no', 'No'], ['pohon', 'No. Pohon'], ['blok', 'Blok'], ['pit', 'PIT'], ['jml_tandan', 'Tandan'], ['buah_tandan', 'Buah per Tandan'], ['total_buah', 'Total Buah'], ['petugas', 'Pencatat'], ['keterangan', 'Keterangan', 0, 1]] },
    rekap_sesi: { tabel: [['no', 'No'], ['tanggal', 'Tanggal'], ['panen_ke', 'Panen Ke'], ['status', 'Status'], ['pohon', 'Pohon'], ['pohonPit', 'Pohon PIT'], ['tandan', 'Tandan'], ['buah', 'Total Buah'], ['bibit', 'Bibit'], ['biaya', 'Biaya (Rp)']] },
    rekap_pohon: { tabel: [['no', 'No'], ['pohon', 'No. Pohon'], ['blok', 'Blok'], ['pit', 'PIT'], ['kali', 'Kali Panen'], ['tandan', 'Tandan'], ['buah', 'Total Buah'], ['rata', 'Rata-rata/Panen'], ['bibit', 'Bibit']] },
    rekap_tahun: { tabel: [['tahun', 'Tahun'], ['sesi', 'Sesi'], ['tandan', 'Tandan'], ['buah', 'Total Buah'], ['bibit', 'Bibit'], ['biaya', 'Biaya (Rp)']] },
    lap_pml: { tabel: [['no', 'No'], ['tanggal', 'Tanggal'], ['jenis', 'Jenis'], ['lokasi', 'Cakupan'], ['uraian', 'Uraian'], ['pelaksana', 'Pelaksana'], ['dicatat_oleh', 'Pencatat']] },
    lap_opt: { tabel: [['no', 'No'], ['tanggal', 'Tanggal'], ['jenis', 'Jenis'], ['nama_opt', 'OPT / Gejala'], ['lokasi', 'Lokasi'], ['tingkat', 'Tingkat'], ['status', 'Status'], ['tindakLanjut', 'Tindak Lanjut'], ['pelapor', 'Pelapor']] },
    ba: { tabel_bibit: [['no', 'No'], ['pohon', 'Nomor Pohon', 1], ['blok', 'Blok'], ['pit', 'Status PIT'], ['jumlah', 'Jumlah Buah', 1], ['kualitas', 'Kualitas', 1]] }
  };
  var TERBILANG = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

  function terbilang(n) {
    n = Math.floor(Number(n) || 0);
    if (n < 12) return TERBILANG[n] || 'nol';
    if (n < 20) return terbilang(n - 10) + ' belas';
    if (n < 100) return terbilang(Math.floor(n / 10)) + ' puluh' + (n % 10 ? ' ' + terbilang(n % 10) : '');
    if (n < 200) return 'seratus' + (n - 100 ? ' ' + terbilang(n - 100) : '');
    if (n < 1000) return terbilang(Math.floor(n / 100)) + ' ratus' + (n % 100 ? ' ' + terbilang(n % 100) : '');
    if (n < 2000) return 'seribu' + (n - 1000 ? ' ' + terbilang(n - 1000) : '');
    if (n < 1000000) return terbilang(Math.floor(n / 1000)) + ' ribu' + (n % 1000 ? ' ' + terbilang(n % 1000) : '');
    return String(n);
  }
  function tgl(s) { if (!s) return ''; var p = String(s).slice(0, 10).split('-'); return p.length < 3 ? s : Number(p[2]) + ' ' + BULAN[Number(p[1]) - 1] + ' ' + p[0]; }
  function hari(s) { var p = String(s).slice(0, 10).split('-').map(Number); return HARI[new Date(p[0], p[1] - 1, p[2]).getDay()]; }
  function esc(s) { return String(s === null || s === undefined ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function angka(n) { n = Math.round(Number(n) || 0); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function isiPola(teks, v) { return String(teks || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined ? v[k] : m; }); }

  function bawaan(jenis) {
    var t = {
      v: 1,
      kop: { tampil: true, logo: '', baris1: 'PEMERINTAH PROVINSI SULAWESI BARAT', baris2: 'DINAS PERKEBUNAN', baris3: 'UPTD BALAI PROTEKSI DAN PERBENIHAN TANAMAN PERKEBUNAN', alamat: 'Kebun Induk Darma, Kelurahan Darma, Kecamatan Polewali, Kabupaten Polewali Mandar', garis: true },
      judul: (JENIS[jenis] || 'Laporan').toUpperCase(), kaki: 'Dicetak dari APP KID BPPTP SULBAR',
      halaman: { ukuran: 'A4', orientasi: jenis === 'lap_opt' || jenis === 'lap_pml' ? 'landscape' : 'portrait', margin: 15, font: jenis === 'ba' ? 'Times New Roman' : 'Arial', ukuranFont: jenis === 'ba' ? 12 : 10 },
      bagian: (BAGIAN[jenis] || []).map(function (b) { return { k: b[0], t: true }; }),
      kolom: {},
      ttd: { tampil: true, posisi: jenis === 'ba' ? 'sebar' : 'kanan', kota: 'Polewali', tanggalOtomatis: true, kolom: [] }
    };
    var kol = KOLOM[jenis] || {};
    Object.keys(kol).forEach(function (tb) { t.kolom[tb] = kol[tb].map(function (c) { return { k: c[0], j: c[1], t: !c[3] }; }); });
    if (jenis === 'ba') {
      t.judul = 'BERITA ACARA PENGAMBILAN BUAH BIBIT KELAPA DALAM';
      t.formatNomor = '{urut}/BA-BIBIT/KID-DARMA/{romawi}/{tahun}';
      t.teks = {
        pembuka: 'Pada hari ini {hari} tanggal {tanggal_terbilang}, bertempat di {lokasi}, telah dilaksanakan pengambilan buah bibit kelapa dalam dari pohon induk pada {kebun} sebanyak {total} ({total_terbilang}) butir dari {jml_pohon} pohon asal, dengan rincian sebagai berikut:',
        penutup: 'Demikian berita acara ini dibuat dengan sebenar-benarnya untuk dipergunakan sebagaimana mestinya.'
      };
      t.ttd.kolom = [
        { jabatan: 'Koordinator Kebun Induk Darma', nama: '', nip: '', sumber: 'koordinator' },
        { jabatan: 'Kepala Seksi Perbenihan', nama: '', nip: '', sumber: 'kasi' },
        { jabatan: 'Kepala UPTD BPPTP', nama: '', nip: '', sumber: 'kupt' }
      ];
    } else {
      t.ttd.kolom = [{ jabatan: 'Koordinator Kebun Induk Darma', nama: '', nip: '', sumber: 'koordinator' }];
    }
    return t;
  }

  /** Lengkapi template tersimpan dengan kunci baru dari bawaan; bagian/kolom wajib tidak bisa disembunyikan. */
  function lengkapi(jenis, tpl) {
    var b = bawaan(jenis), t = tpl && typeof tpl === 'object' ? JSON.parse(JSON.stringify(tpl)) : {};
    ['kop', 'halaman', 'ttd', 'teks'].forEach(function (k) { if (b[k]) { t[k] = t[k] || {}; Object.keys(b[k]).forEach(function (x) { if (t[k][x] === undefined) t[k][x] = b[k][x]; }); } });
    ['judul', 'kaki', 'formatNomor', 'v'].forEach(function (k) { if (t[k] === undefined && b[k] !== undefined) t[k] = b[k]; });
    var adaB = {}; (t.bagian || []).forEach(function (x) { adaB[x.k] = 1; });
    t.bagian = (t.bagian || []).filter(function (x) { return (BAGIAN[jenis] || []).some(function (d) { return d[0] === x.k; }); });
    b.bagian.forEach(function (x) { if (!adaB[x.k]) t.bagian.push(x); });
    (BAGIAN[jenis] || []).forEach(function (d) { if (d[2]) t.bagian.forEach(function (x) { if (x.k === d[0]) x.t = true; }); });
    t.kolom = t.kolom || {};
    Object.keys(KOLOM[jenis] || {}).forEach(function (tb) {
      var def = KOLOM[jenis][tb], cur = t.kolom[tb] || [], ada = {};
      cur = cur.filter(function (c) { return def.some(function (d) { return d[0] === c.k; }); });
      cur.forEach(function (c) { ada[c.k] = 1; });
      def.forEach(function (d, di) {
        if (!ada[d[0]]) {                         // kolom baru: sisipkan setelah kolom bawaan sebelumnya
          var pos = di === 0 ? 0 : cur.length;
          for (var j = di - 1; j >= 0; j--) { var ix = -1; cur.forEach(function (c, ci) { if (c.k === def[j][0]) ix = ci; }); if (ix >= 0) { pos = ix + 1; break; } }
          cur.splice(pos, 0, { k: d[0], j: d[1], t: !d[3] });
        }
        if (d[2]) cur.forEach(function (c) { if (c.k === d[0]) c.t = true; });
      });
      t.kolom[tb] = cur;
    });
    if (FONT.indexOf(t.halaman.font) < 0) t.halaman.font = b.halaman.font;
    t.halaman.margin = Math.min(40, Math.max(5, Number(t.halaman.margin) || 15));
    t.halaman.ukuranFont = Math.min(16, Math.max(8, Number(t.halaman.ukuranFont) || 11));
    if (jenis === 'ba') t.ttd.tampil = true;
    return t;
  }

  /* ---------- potongan HTML ---------- */
  function css(t) {
    var h = t.halaman, ukuran = h.ukuran === 'F4' ? '215mm 330mm' : 'A4';
    if (h.ukuran === 'F4' && h.orientasi === 'landscape') ukuran = '330mm 215mm';
    else if (h.orientasi === 'landscape') ukuran = 'A4 landscape';
    return '@page{size:' + ukuran + ';margin:' + h.margin + 'mm}' +
      'body{font-family:"' + h.font + '",serif;font-size:' + h.ukuranFont + 'pt;color:#000;margin:0;line-height:1.35}' +
      '.kop{width:100%;border-collapse:collapse;margin-bottom:4pt}.kop td{vertical-align:middle;text-align:center;padding:0}' +
      '.kop .lg{width:72pt}.kop img{max-width:66pt;max-height:72pt}.k1{font-size:1.05em;font-weight:bold}.k2{font-size:1.25em;font-weight:bold}.k3{font-size:1.15em;font-weight:bold}.ka{font-size:.85em}' +
      '.garis{border-top:3px double #000;margin:2pt 0 10pt}.judul{text-align:center;font-weight:bold;font-size:1.15em;margin:6pt 0 2pt;text-decoration:underline}' +
      '.sub{text-align:center;margin:0 0 10pt}h3{font-size:1em;margin:12pt 0 4pt}p{margin:4pt 0;text-align:justify}' +
      'table.t{width:100%;border-collapse:collapse;margin:4pt 0}table.t th,table.t td{border:1px solid #000;padding:2pt 4pt;vertical-align:top}' +
      'table.t th{background:#eee;font-weight:bold;text-align:center}td.n{text-align:right}td.c{text-align:center}tr.tot td{font-weight:bold;background:#f3f3f3}' +
      'table.kv td{padding:1pt 6pt 1pt 0;vertical-align:top}table.ttd{width:100%;border-collapse:collapse;margin-top:18pt;page-break-inside:avoid}table.ttd td{text-align:center;vertical-align:top;padding:0 4pt}' +
      '.ruang{height:58pt}.nm{font-weight:bold;text-decoration:underline}.foto{width:100%;border-collapse:collapse}.foto td{width:50%;padding:4pt;text-align:center;vertical-align:top;font-size:.85em}' +
      '.foto img{max-width:100%;max-height:170pt}.kaki{margin-top:14pt;font-size:.8em;color:#444;border-top:1px solid #999;padding-top:3pt}' +
      'thead{display:table-header-group}tr{page-break-inside:avoid}';
  }
  function kop(t) {
    var k = t.kop; if (!k.tampil) return '';
    var isi = (k.baris1 ? '<div class="k1">' + esc(k.baris1) + '</div>' : '') + (k.baris2 ? '<div class="k2">' + esc(k.baris2) + '</div>' : '') +
      (k.baris3 ? '<div class="k3">' + esc(k.baris3) + '</div>' : '') + (k.alamat ? '<div class="ka">' + esc(k.alamat) + '</div>' : '');
    var h = '<table class="kop"><tr>' + (k.logo ? '<td class="lg"><img src="' + esc(k.logo) + '" alt=""></td>' : '') + '<td>' + isi + '</td>' + (k.logo ? '<td class="lg"></td>' : '') + '</tr></table>';
    return h + (k.garis ? '<div class="garis"></div>' : '<div style="height:8pt"></div>');
  }
  function tabel(kolom, rows, nilai, totalRow) {
    var vis = kolom.filter(function (c) { return c.t; });
    var h = '<table class="t"><thead><tr>' + vis.map(function (c) { return '<th>' + esc(c.j) + '</th>'; }).join('') + '</tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="' + vis.length + '" class="c">Tidak ada data.</td></tr>';
    rows.forEach(function (r, i) { h += '<tr>' + vis.map(function (c) { var v = nilai(r, c.k, i); return '<td class="' + (v && v.cls || '') + '">' + (v && v.h !== undefined ? v.h : esc(v)) + '</td>'; }).join('') + '</tr>'; });
    if (totalRow) h += '<tr class="tot">' + vis.map(function (c) { var v = totalRow(c.k); return '<td class="' + (v && v.cls || '') + '">' + (v && v.h !== undefined ? v.h : esc(v === undefined ? '' : v)) + '</td>'; }).join('') + '</tr>';
    return h + '</tbody></table>';
  }
  function N(v) { return { h: angka(v), cls: 'n' }; }
  function C(v) { return { h: esc(v), cls: 'c' }; }
  function kv(pasangan) { return '<table class="kv">' + pasangan.map(function (p) { return '<tr><td>' + esc(p[0]) + '</td><td>:</td><td><b>' + esc(p[1]) + '</b></td></tr>'; }).join('') + '</table>'; }
  function grafik(seri, kunci, warna, label) {
    var w = 640, h = 180, pad = 26, maks = 1;
    seri.forEach(function (s) { kunci.forEach(function (k) { maks = Math.max(maks, Number(s[k]) || 0); }); });
    var lebar = (w - pad * 2) / Math.max(1, seri.length), bw = Math.max(4, lebar / (kunci.length + 1));
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 ' + w + ' ' + (h + 34) + '" style="max-width:' + w + 'px">';
    svg += '<line x1="' + pad + '" y1="' + h + '" x2="' + (w - pad) + '" y2="' + h + '" stroke="#000" stroke-width="1"/>';
    seri.forEach(function (s, i) {
      kunci.forEach(function (k, j) {
        var v = Number(s[k]) || 0, bh = Math.round((h - 20) * v / maks), x = pad + i * lebar + bw * 0.5 + j * bw;
        svg += '<rect x="' + x.toFixed(1) + '" y="' + (h - bh) + '" width="' + (bw * 0.9).toFixed(1) + '" height="' + bh + '" fill="' + warna[j] + '"/>';
        if (v) svg += '<text x="' + (x + bw * 0.45).toFixed(1) + '" y="' + (h - bh - 3) + '" font-size="9" text-anchor="middle">' + angka(v) + '</text>';
      });
      svg += '<text x="' + (pad + i * lebar + lebar / 2).toFixed(1) + '" y="' + (h + 13) + '" font-size="9" text-anchor="middle">' + esc(s.label) + '</text>';
    });
    kunci.forEach(function (k, j) { svg += '<rect x="' + (pad + j * 130) + '" y="' + (h + 22) + '" width="9" height="9" fill="' + warna[j] + '"/><text x="' + (pad + 13 + j * 130) + '" y="' + (h + 30) + '" font-size="9">' + esc(label[j]) + '</text>'; });
    return svg + '</svg>';
  }
  function ttd(t, data) {
    var d = t.ttd; if (!d.tampil || !d.kolom || !d.kolom.length) return '';
    var sumber = (data && data.ttd) || {};
    var kol = d.kolom.map(function (c) {
      var s = sumber[c.sumber] || {};
      return { jabatan: c.jabatan || s.jabatan || '', nama: c.nama || s.nama || '', nip: c.nip || s.nip || '' };
    });
    var tanggal = d.tanggalOtomatis ? (data && data.tanggalCetak ? tgl(data.tanggalCetak) : '') : '';
    var kota = d.kota ? esc(d.kota) + (tanggal ? ', ' + tanggal : '') : tanggal;
    var sel = function (c, i) {
      var atas = (i === kol.length - 1 && kota) ? kota + '<br>' : (kota ? '&nbsp;<br>' : '');
      return '<td>' + atas + esc(c.jabatan) + '<div class="ruang"></div><div class="nm">' + (esc(c.nama) || '(....................................)') + '</div>' + (c.nip ? 'NIP. ' + esc(c.nip) : (c.nama ? '' : 'NIP. ..............................')) + '</td>';
    };
    if (d.posisi === 'kanan' && kol.length === 1) return '<table class="ttd"><tr><td style="width:55%"></td>' + sel(kol[0], 0) + '</tr></table>';
    if (d.posisi === 'kiri' && kol.length === 1) return '<table class="ttd"><tr>' + sel(kol[0], 0) + '<td style="width:55%"></td></tr></table>';
    var h = '<table class="ttd"><tr>';
    kol.forEach(function (c, i) { h += sel(c, i).replace('<td>', '<td style="width:' + Math.floor(100 / kol.length) + '%">'); });
    return h + '</tr></table>';
  }
  function fotoGrid(foto) {
    if (!foto || !foto.length) return '<p><i>Tidak ada foto.</i></p>';
    var h = '<table class="foto">';
    for (var i = 0; i < foto.length; i += 2) {
      h += '<tr>' + [foto[i], foto[i + 1]].map(function (f) { return f ? '<td>' + (f.url ? '<img src="' + esc(f.url) + '" alt="">' : '[foto]') + '<br>' + esc(f.keterangan || f.jenis || '') + '</td>' : '<td></td>'; }).join('') + '</tr>';
    }
    return h + '</table>';
  }

  /* ---------- isi per jenis ---------- */
  var ISI = {
    lap_sesi: function (k, d, t) {
      var s = d.sesi || {};
      if (k === 'ringkasan') return kv([['Tanggal panen', (s.hari ? s.hari + ', ' : '') + tgl(s.tanggal)], ['Panen ke', s.panen_ke ? s.panen_ke + ' (Tahun ' + (s.tahun || String(s.tanggal || '').slice(0, 4)) + ')' : '-'], ['Pohon dipanen', angka((d.pohon || []).length) + ' dari 293 pohon'], ['Total tandan', angka(d.totalTandan)], ['Total buah', angka(d.totalBuah) + ' butir']]);
      if (k === 'per_blok') { var rb = ['A', 'B', 'C'].map(function (b) { var x = (d.blok || {})[b] || {}; return { blok: b, pohon: x.pohon || 0, tandan: x.tandan || 0, buah: x.buah || 0 }; }), jb = function (c) { return rb.reduce(function (a, r) { return a + (Number(r[c]) || 0); }, 0); };
        return '<h3>Total per Blok</h3>' + tabel([{ k: 'blok', j: 'Blok', t: 1 }, { k: 'pohon', j: 'Pohon', t: 1 }, { k: 'tandan', j: 'Tandan', t: 1 }, { k: 'buah', j: 'Total Buah', t: 1 }], rb, function (r, c) { return c === 'blok' ? C('Blok ' + r.blok) : N(r[c]); }, function (c) { return c === 'blok' ? C('Total') : N(jb(c)); }); }
      if (k === 'pit_vs') { var p = d.pitVs || { pit: {}, non: {} }; return '<h3>Perbandingan Pohon PIT dan Non-PIT</h3>' + tabel([{ k: 'g', j: 'Kelompok', t: 1 }, { k: 'pohon', j: 'Pohon', t: 1 }, { k: 'buah', j: 'Total Buah', t: 1 }, { k: 'rata', j: 'Rata-rata/Pohon', t: 1 }], [{ g: 'Pohon PIT', pohon: p.pit.pohon || 0, buah: p.pit.buah || 0 }, { g: 'Non-PIT', pohon: p.non.pohon || 0, buah: p.non.buah || 0 }], function (r, c) { return c === 'g' ? r.g : c === 'rata' ? N(r.pohon ? r.buah / r.pohon : 0) : N(r[c]); }); }
      if (k === 'tabel') return '<h3>Data Panen per Pohon</h3>' + tabel(t.kolom.tabel, d.pohon || [], function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'pit' ? C(r.pit ? 'PIT' : '-') : c === 'pohon' || c === 'blok' ? C(r[c]) : c === 'jml_tandan' || c === 'total_buah' ? N(r[c]) : c === 'buah_tandan' ? String(r.buah_tandan || '').replace(/,/g, ', ') : c === 'keterangan' ? (r.keterangan || '') : r[c]; }, function (c) { return c === 'no' ? 'Jumlah' : c === 'jml_tandan' ? N(d.totalTandan) : c === 'total_buah' ? N(d.totalBuah) : ''; });
      if (k === 'sortir') { var so = d.sortir; if (!so) return '<h3>Hasil Sortir</h3><p><i>Sortir belum disimpan.</i></p>'; var kat = [['bibit', 'Buah Dijadikan Bibit'], ['rusak', 'Buah Tidak Layak / Rusak'], ['kecil', 'Kecil'], ['ringan', 'Ringan'], ['kopong', 'Kopong'], ['lain', 'Keperluan Lain']]; return '<h3>Hasil Sortir</h3>' + tabel([{ k: 'l', j: 'Kategori', t: 1 }, { k: 'v', j: 'Jumlah Buah', t: 1 }], kat.map(function (x) { return { l: x[1], v: so[x[0]] }; }), function (r, c) { return c === 'v' ? N(r.v) : r.l; }, function (c) { return c === 'l' ? 'Total tersortir (dipanen: ' + angka(d.totalBuah) + ')' : N(so.total); }); }
      if (k === 'bibit') return (d.bibit && d.bibit.length) ? '<h3>Bibit per Pohon Asal</h3>' + tabel([{ k: 'no', j: 'No', t: 1 }, { k: 'pohon', j: 'No. Pohon', t: 1 }, { k: 'pit', j: 'PIT', t: 1 }, { k: 'jumlah', j: 'Jumlah', t: 1 }, { k: 'kualitas', j: 'Kualitas', t: 1 }], d.bibit, function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'pit' ? C(r.pit ? 'PIT' : '-') : c === 'jumlah' ? N(r.jumlah) : C(r[c]); }) : '';
      if (k === 'tim') return '<h3>Tim Panen</h3>' + tabel([{ k: 'no', j: 'No', t: 1 }, { k: 'nama', j: 'Nama', t: 1 }, { k: 'peran', j: 'Peran', t: 1 }, { k: 'keterangan', j: 'Keterangan', t: 1 }], d.tim || [], function (r, c, i) { return c === 'no' ? C(i + 1) : r[c]; });
      if (k === 'biaya') return '<h3>Biaya Panen</h3>' + tabel([{ k: 'no', j: 'No', t: 1 }, { k: 'uraian', j: 'Uraian', t: 1 }, { k: 'jumlah', j: 'Jumlah (Rp)', t: 1 }, { k: 'keterangan', j: 'Keterangan', t: 1 }], d.biaya || [], function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'jumlah' ? N(r.jumlah) : r[c]; }, function (c) { return c === 'uraian' ? 'Total biaya' : c === 'jumlah' ? N(d.totalBiaya) : ''; });
      if (k === 'foto') return (d.foto && d.foto.length) ? '<h3>Dokumentasi</h3>' + fotoGrid(d.foto) : '';
      return '';
    },
    rekap_sesi: function (k, d, t) {
      var rows = d.data || [], tot = d.total || {};
      if (k === 'ringkasan') return kv([['Tahun', d.tahun], ['Jumlah sesi', angka(rows.length)], ['Total buah', angka(tot.buah) + ' butir'], ['Total bibit', angka(tot.bibit) + ' butir'], ['Total biaya', 'Rp ' + angka(tot.biaya)]]);
      if (k === 'grafik') return '<h3>Perolehan per Sesi</h3>' + grafik(rows.slice().reverse().map(function (r) { return { label: tgl(r.tanggal).replace(/ \d{4}$/, ''), buah: r.buah, bibit: r.bibit }; }), ['buah', 'bibit'], ['#2f6b4f', '#f2b134'], ['Total buah', 'Bibit']);
      if (k === 'tabel') return '<h3>Rekap per Sesi</h3>' + tabel(t.kolom.tabel, rows, function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'tanggal' ? tgl(r.tanggal) : c === 'panen_ke' ? C(r.panen_ke || '-') : c === 'status' ? C(r.status) : N(r[c]); }, function (c) { return c === 'no' ? '' : c === 'tanggal' ? 'Jumlah' : c === 'status' || c === 'panen_ke' ? '' : N(tot[c]); });
      return '';
    },
    rekap_pohon: function (k, d, t) {
      var rows = d.data || [], p = d.pitVs || { pit: {}, non: {} };
      if (k === 'ringkasan') return kv([['Tahun', d.tahun || 'Semua'], ['Filter', (d.blok ? 'Blok ' + d.blok : 'Semua blok') + (d.hanyaPit ? ', hanya pohon PIT' : '')], ['Pohon PIT', angka(p.pit.pohon) + ' pohon, ' + angka(p.pit.buah) + ' buah'], ['Non-PIT', angka(p.non.pohon) + ' pohon, ' + angka(p.non.buah) + ' buah']]);
      if (k === 'tabel') return '<h3>Rekap per Pohon</h3>' + tabel(t.kolom.tabel, rows, function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'pit' ? C(r.pit ? 'PIT' : '-') : c === 'blok' || c === 'pohon' ? C(r[c]) : c === 'rata' ? { h: (Number(r.rata) || 0).toFixed(1).replace('.', ','), cls: 'n' } : N(r[c]); });
      return '';
    },
    rekap_tahun: function (k, d, t) {
      var rows = d.data || [];
      if (k === 'ringkasan') return kv([['Rentang', rows.length ? rows[rows.length - 1].tahun + ' – ' + rows[0].tahun : '-'], ['Total buah', angka(rows.reduce(function (a, r) { return a + (r.buah || 0); }, 0)) + ' butir']]);
      if (k === 'grafik') return '<h3>Perolehan per Tahun</h3>' + grafik(rows.slice().reverse().map(function (r) { return { label: r.tahun, buah: r.buah, bibit: r.bibit }; }), ['buah', 'bibit'], ['#2f6b4f', '#f2b134'], ['Total buah', 'Bibit']);
      if (k === 'tabel') return '<h3>Rekap per Tahun</h3>' + tabel(t.kolom.tabel, rows, function (r, c) { return c === 'tahun' ? C(r.tahun) : N(r[c]); });
      return '';
    },
    lap_pml: function (k, d, t) {
      if (k === 'ringkasan') return kv([['Periode', (d.bulan ? BULAN[Number(d.bulan) - 1] + ' ' : '') + d.tahun], ['Jumlah kegiatan', angka(d.total)]]);
      if (k === 'grafik') return '<h3>Kegiatan per Bulan</h3>' + grafik((d.perBulan || []).map(function (b) { return { label: b.bulan, a: b.Pemupukan, b: b['Pengendalian OPT'], c: b['Kegiatan Lain'] }; }), ['a', 'b', 'c'], ['#2f6b4f', '#b45309', '#64748b'], ['Pemupukan', 'Pengendalian OPT', 'Kegiatan Lain']);
      if (k === 'rekap_jenis') { var pj = d.perJenis || {}; return '<h3>Rekap per Jenis</h3>' + tabel([{ k: 'j', j: 'Jenis Kegiatan', t: 1 }, { k: 'n', j: 'Jumlah', t: 1 }], ['Pemupukan', 'Pengendalian OPT', 'Kegiatan Lain'].map(function (j) { return { j: j, n: pj[j] || 0 }; }), function (r, c) { return c === 'n' ? N(r.n) : r.j; }); }
      if (k === 'rekap_blok') { var pb = d.perBlok || {}; return '<h3>Rekap per Blok</h3>' + tabel([{ k: 'j', j: 'Cakupan', t: 1 }, { k: 'n', j: 'Jumlah', t: 1 }], [['Blok A', pb.A], ['Blok B', pb.B], ['Blok C', pb.C], ['Seluruh kebun', pb.Kebun]].map(function (x) { return { j: x[0], n: x[1] || 0 }; }), function (r, c) { return c === 'n' ? N(r.n) : r.j; }); }
      if (k === 'tabel') return '<h3>Daftar Kegiatan</h3>' + tabel(t.kolom.tabel, d.data || [], function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'tanggal' ? tgl(r.tanggal) : c === 'jenis' ? (r.jenis_lain || r.jenis) : c === 'lokasi' ? (r.cakupan === 'Per Pohon' ? 'Pohon #' + r.pohon : r.cakupan === 'Per Blok' ? 'Blok ' + r.blok : 'Seluruh kebun') : r[c]; });
      return '';
    },
    lap_opt: function (k, d, t) {
      var h = d.hitung || {};
      if (k === 'ringkasan') return kv([['Filter', d.filter || 'Semua laporan'], ['Belum ditindaklanjuti', angka(h.belum)], ['Sudah ditindaklanjuti', angka(h.sudah)], ['Selesai', angka(h.selesai)]]);
      if (k === 'tabel') return '<h3>Daftar Laporan Serangan</h3>' + tabel(t.kolom.tabel, d.data || [], function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'tanggal' ? tgl(r.tanggal) : c === 'lokasi' ? (r.lokasi + (r.pit ? ' [PIT]' : '')) : c === 'tindakLanjut' ? C(r.tindakLanjut || 0) : r[c]; });
      return '';
    },
    ba: function (k, d, t) {
      var b = d.ba || {}, v = {
        hari: hari(b.tanggal_ambil), tanggal: tgl(b.tanggal_ambil), lokasi: d.lokasi || '', kebun: d.kebun || 'Kebun Induk Darma',
        tanggal_terbilang: (function () { var p = String(b.tanggal_ambil).split('-'); return p.length < 3 ? '' : terbilang(Number(p[2])) + ' bulan ' + BULAN[Number(p[1]) - 1] + ' tahun ' + terbilang(Number(p[0])); })(),
        total: angka(d.total), total_terbilang: terbilang(d.total), jml_pohon: angka((d.pohon || []).length), nomor: b.nomor || '', instansi: d.instansi || ''
      };
      if (k === 'pembuka') return '<p>' + esc(isiPola(t.teks.pembuka, v)) + '</p>';
      if (k === 'tabel_bibit') return tabel(t.kolom.tabel_bibit, d.pohon || [], function (r, c, i) { return c === 'no' ? C(i + 1) : c === 'pit' ? C(r.pit ? 'Pohon Induk Terpilih' : 'Non-PIT') : c === 'jumlah' ? N(r.jumlah) : C(r[c]); }, function (c) { return c === 'no' ? '' : c === 'pohon' ? C('Total') : c === 'jumlah' ? N(d.total) : c === 'kualitas' ? C(angka((d.pohon || []).length) + ' pohon') : ''; });
      if (k === 'rekap_kualitas') { var rk = d.rekapKualitas || {}; return '<h3>Rekap Kualitas</h3>' + tabel([{ k: 'q', j: 'Kualitas', t: 1 }, { k: 'n', j: 'Jumlah Buah', t: 1 }], Object.keys(rk).map(function (q) { return { q: q, n: rk[q] }; }), function (r, c) { return c === 'n' ? N(r.n) : r.q; }); }
      if (k === 'info_admin') return '<h3>Informasi Administrasi</h3>' + kv([['Jumlah tandan dipanen', angka(b.jml_tandan) + ' tandan'], ['Tanggal sortir', tgl(b.tgl_sortir) || '-'], ['Tanggal selesai sortir', tgl(b.tgl_selesai_sortir) || '-'], ['Tujuan / peruntukan bibit', b.tujuan || '-']]);
      if (k === 'tim') return '<h3>Tim Pengambilan</h3>' + tabel([{ k: 'no', j: 'No', t: 1 }, { k: 'nama', j: 'Nama', t: 1 }, { k: 'peran', j: 'Peran', t: 1 }], d.tim || [], function (r, c, i) { return c === 'no' ? C(i + 1) : r[c]; });
      if (k === 'catatan') return b.catatan ? '<h3>Catatan</h3><p>' + esc(b.catatan) + '</p>' : '';
      if (k === 'foto') return '<h3>Dokumentasi Foto Buah Bibit</h3>' + fotoGrid(d.foto);
      if (k === 'penutup') return '<p>' + esc(isiPola(t.teks.penutup, v)) + '</p>';
      return '';
    }
  };

  function render(jenis, data, tplMentah, opsi) {
    opsi = opsi || {};
    var t = lengkapi(jenis, tplMentah), d = data || {}, isi = ISI[jenis];
    var body = kop(t) + '<div class="judul">' + esc(t.judul) + '</div>';
    if (jenis === 'ba') body += '<div class="sub">Nomor: ' + esc((d.ba && d.ba.nomor) || '') + '</div>';
    else if (d.subjudul) body += '<div class="sub">' + esc(d.subjudul) + '</div>';
    t.bagian.forEach(function (b) {
      if (!b.t) return;
      body += b.k === 'ttd' ? ttd(t, d) : (isi ? isi(b.k, d, t) : '');
    });
    if (t.kaki) body += '<div class="kaki">' + esc(t.kaki) + (d.dicetakOleh ? ' · dicetak oleh ' + esc(d.dicetakOleh) : '') + (d.waktuCetak ? ' · ' + esc(d.waktuCetak) : '') + '</div>';
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>' + esc(opsi.judulDokumen || t.judul) + '</title><style>' + css(t) + (opsi.cssTambahan || '') + '</style></head><body>' + body + '</body></html>';
  }

  function nomorBa(format, urut, tanggal) {
    var p = String(tanggal).split('-');
    return isiPola(format || bawaan('ba').formatNomor, { urut: ('00' + urut).slice(-3), romawi: ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'][Number(p[1]) - 1], bulan: p[1], tahun: p[0] });
  }

  return { FONT: FONT, JENIS: JENIS, BAGIAN: BAGIAN, KOLOM: KOLOM, bawaan: bawaan, lengkapi: lengkapi, render: render, nomorBa: nomorBa, terbilang: terbilang, tgl: tgl, angka: angka, esc: esc };
})();
