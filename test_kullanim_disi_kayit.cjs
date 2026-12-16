// Kullanım dışı cihaz: yeni kayıt açılmaz, Excel'den kayıt gelmez, referans seçilemez (16.12.2026). GERÇEK fonksiyonlarla.
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/index.html', 'utf8');
function govde(bas) {
    const j = src.indexOf(bas); assert(j >= 0, bas);
    let d = 0, b = false, k = j;
    for (; k < src.length; k++) { if (src[k] === '{') { d++; b = true; } else if (src[k] === '}') { d--; if (b && d === 0) { k++; break; } } }
    return src.slice(j, k);
}
const al = (ad) => { const j = src.indexOf('const ' + ad + ' = '); const s = src.slice(j); return s.slice(0, s.search(/;\r?\n/) + 1); };
const yard = al('_katla') + al('_rprAnahtar') + al('_seriAnahtar') + govde('const _seriSayi = ') + ';' + src.match(/function konumListesi.*/)[0] + ';';
const Y = new Function(yard + 'return {_katla,_rprAnahtar,_seriAnahtar,_seriSayi,konumListesi};')();
const H = ['Cihaz ID', 'Cihaz Adı', 'Seri No', 'Konum', 'Kayıt Tipi', 'Tarih', 'Zimmetli Personel'];
function aktar(satirlar, cihazlar, secenek) {
    const out = { cihaz: cihazlar, uyari: [] };
    const ortam = Object.assign({}, Y, {
        instruments: cihazlar, calibrationRecords: [], settings: { locations: ['Hendek', 'Veliköy'] },
        RecordType: { CALIBRATION: 'Kalibrasyon', VERIFICATION: 'Doğrulama' }, calculateEffectiveDeviation: (a, b) => a + b, getCalibrationResult: () => 'Uygun',
        generateSequentialId: p => 'SF' + String(p.length + 1).padStart(5, '0'), _excelGunu: d => d, dateKeyOf: d => d.toISOString().slice(0, 10),
        setInstruments: v => { out.cihaz = v; }, setCalibrationRecords: v => { out.kayit = v; },
        toastService: { error: t => out.uyari.push(t), info() {}, success() {}, warning: t => out.uyari.push(t) }, console: { log() {}, warn() {} },
        XLSX: { SSF: {} }, String, Number, Object, Array, Date, Map, Set, JSON, Math, isNaN, parseInt, parseFloat });
    new Function('__k', 'with (__k) {\n' + govde('const handleUnifiedImport = (data, sayfaAdi, secenek) => {') + '\nreturn handleUnifiedImport;\n}')(
        new Proxy(ortam, { has: () => true, get: (t, p) => (p in t ? t[p] : function () {}) }))([H].concat(satirlar), null, secenek);
    return out;
}
const A = { id: 'SM-VEL-001', name: 'Şerit Metre', serialNumber: '01', location: 'Veliköy', lastCalibrationDate: '2026-06-17' };
const P = { ...A, kullanimDisi: true };
const satir = ['SM-VEL-001', 'Şerit Metre', '01', 'Veliköy', 'Doğrulama', '17.12.2026', 'X'];
// 1) Excel aktarımı: aktif cihaza eklenir, pasife eklenmez ve kartı değişmez; pasif satır diğerlerini durdurmaz
assert.strictEqual(aktar([satir], [A]).kayit.length, 1);
let o = aktar([satir], [P]);
assert.strictEqual(o.kayit, undefined); assert.deepStrictEqual(o.cihaz, [P]); assert(o.uyari.some(u => /kullanım dışı/.test(u)));
const B = { ...A, id: 'SM-VEL-002', serialNumber: '02' };
o = aktar([satir, ['SM-VEL-002', 'Şerit Metre', '02', 'Veliköy', 'Doğrulama', '17.12.2026', 'X']], [P, B]);
assert.deepStrictEqual(o.kayit.map(k => k.instrumentId), ['SM-VEL-002']); assert.deepStrictEqual(o.cihaz.find(c => c.id === P.id), P);
// 2) Kayıt Ekle / Yeni Kayıt düğmesi
function ekle(c) {
    let acildi = false, uyari = 0;
    new Function('instruments', 'toastService', 'setInstrumentIdForNewRecord', 'setEditingRecord', 'setCalibrationFormOpen',
        govde('const handleAddRecord = ') + ';handleAddRecord("SM-VEL-001")')([c], { warning() { uyari++; } }, () => {}, () => {}, v => { acildi = v; });
    return [acildi, uyari];
}
assert.deepStrictEqual(ekle(A), [true, 0]); assert.deepStrictEqual(ekle(P), [false, 1]);
// 3) Referans listesi: pasif cetvel yeni kayıtta yok, eski kaydın kendi referansı görünür
const ref = (cihazlar, record) => new Function('useMemo', 'instruments', 'instrument', 'record', 'calculateNextCalibrationDate',
    govde('const referenceInstruments = useMemo(') + ');return referenceInstruments;')(f => f(), cihazlar, A, record, () => new Date(2999, 0, 1)).map(i => i.id);
const C = { id: 'ÇC', name: 'Çelik Cetvel', lastCalibrationDate: '2026-01-01' };
assert.deepStrictEqual(ref([A, C], null), ['ÇC']); assert.deepStrictEqual(ref([A, { ...C, kullanimDisi: true }], null), []);
assert.deepStrictEqual(ref([A, { ...C, kullanimDisi: true }], { referenceInstrumentId: 'ÇC' }), ['ÇC']);
console.log('test_kullanim_disi_kayit: geçti');
