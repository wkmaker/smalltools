import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseExifDateString,
  formatCameraName,
  parseJpegExif,
  resolveWatermarkText,
  computeAnchorPosition,
  computeTilePositions,
  getPresetConfigs,
  buildOutputFilename,
  deduplicateFilenames,
  seededUnit,
} from '../../app/watermark-studio/engine.ts';

/**
 * 輔助函式：構造合法的最小 JPEG + APP1 EXIF 二進位資料，支援 Little Endian 與 Big Endian
 */
function buildSyntheticJpegExif({
  littleEndian = true,
  make = 'SONY',
  model = 'ILCE-7M4',
  dateTimeOriginal = '2026:08:19 14:35:22',
} = {}) {
  const encodeAscii = (str) => {
    const bytes = new Uint8Array(str.length + 1);
    for (let i = 0; i < str.length; i++) bytes[i] = str.charCodeAt(i);
    bytes[str.length] = 0;
    return bytes;
  };

  const makeBytes = encodeAscii(make);
  const modelBytes = encodeAscii(model);
  const dtBytes = encodeAscii(dateTimeOriginal);

  // TIFF layout:
  // 0..7: TIFF header (8 bytes)
  // 8..49: IFD0 (2 + 3*12 + 4 = 42 bytes) -> tags: Make(0x010F), Model(0x0110), ExifIFDPointer(0x8769)
  // 50..67: ExifIFD (2 + 1*12 + 4 = 18 bytes) -> tag: DateTimeOriginal(0x9003)
  // 68..: string data
  const ifd0Offset = 8;
  const exifIfdOffset = 8 + 2 + 3 * 12 + 4; // 50
  const dataStart = exifIfdOffset + 2 + 1 * 12 + 4; // 68
  const makeOffset = dataStart;
  const modelOffset = makeOffset + makeBytes.length;
  const dtOffset = modelOffset + modelBytes.length;
  const tiffLen = dtOffset + dtBytes.length;

  const app1PayloadLen = 6 + tiffLen; // "Exif\0\0" + TIFF
  const totalLen = 2 + 2 + 2 + app1PayloadLen + 2; // SOI + APP1 marker + length + payload + EOI
  const buf = new ArrayBuffer(totalLen);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  let p = 0;
  view.setUint16(p, 0xffd8, false); // SOI
  p += 2;
  view.setUint16(p, 0xffe1, false); // APP1
  p += 2;
  view.setUint16(p, 2 + app1PayloadLen, false); // segment length (includes 2 length bytes)
  p += 2;

  // "Exif\0\0"
  bytes.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], p);
  p += 6;

  const tiffStart = p;
  view.setUint16(tiffStart, littleEndian ? 0x4949 : 0x4d4d, false);
  view.setUint16(tiffStart + 2, 42, littleEndian);
  view.setUint32(tiffStart + 4, ifd0Offset, littleEndian);

  // IFD0: 3 entries
  let e = tiffStart + ifd0Offset;
  view.setUint16(e, 3, littleEndian);
  e += 2;

  // Make (0x010F)
  view.setUint16(e, 0x010f, littleEndian);
  view.setUint16(e + 2, 2, littleEndian);
  view.setUint32(e + 4, makeBytes.length, littleEndian);
  view.setUint32(e + 8, makeOffset, littleEndian);
  e += 12;

  // Model (0x0110)
  view.setUint16(e, 0x0110, littleEndian);
  view.setUint16(e + 2, 2, littleEndian);
  view.setUint32(e + 4, modelBytes.length, littleEndian);
  view.setUint32(e + 8, modelOffset, littleEndian);
  e += 12;

  // ExifIFDPointer (0x8769)
  view.setUint16(e, 0x8769, littleEndian);
  view.setUint16(e + 2, 4, littleEndian);
  view.setUint32(e + 4, 1, littleEndian);
  view.setUint32(e + 8, exifIfdOffset, littleEndian);
  e += 12;
  view.setUint32(e, 0, littleEndian); // next IFD = 0

  // ExifIFD: 1 entry (DateTimeOriginal 0x9003)
  let x = tiffStart + exifIfdOffset;
  view.setUint16(x, 1, littleEndian);
  x += 2;
  view.setUint16(x, 0x9003, littleEndian);
  view.setUint16(x + 2, 2, littleEndian);
  view.setUint32(x + 4, dtBytes.length, littleEndian);
  view.setUint32(x + 8, dtOffset, littleEndian);
  x += 12;
  view.setUint32(x, 0, littleEndian);

  bytes.set(makeBytes, tiffStart + makeOffset);
  bytes.set(modelBytes, tiffStart + modelOffset);
  bytes.set(dtBytes, tiffStart + dtOffset);

  // EOI
  view.setUint16(totalLen - 2, 0xffd9, false);
  return buf;
}

describe('watermark-studio engine', () => {
  it('parses EXIF date string accurately and rejects invalid zeros', () => {
    assert.deepEqual(parseExifDateString('2026:08:19 14:35:22'), {
      date: '2026-08-19',
      dateTime: '2026-08-19 14:35',
    });
    assert.equal(parseExifDateString('0000:00:00 00:00:00'), null);
    assert.equal(parseExifDateString('invalid'), null);
  });

  it('deduplicates repeated camera brand prefix in Make + Model', () => {
    assert.equal(formatCameraName('NIKON CORPORATION', 'NIKON Z 6'), 'NIKON Z 6');
    assert.equal(formatCameraName('SONY', 'ILCE-7M4'), 'SONY ILCE-7M4');
    assert.equal(formatCameraName('Apple', 'iPhone 16 Pro'), 'Apple iPhone 16 Pro');
    assert.equal(formatCameraName('', ''), undefined);
  });

  it('parses synthetic JPEG EXIF in both Little Endian and Big Endian', () => {
    const leBuf = buildSyntheticJpegExif({
      littleEndian: true,
      make: 'SONY',
      model: 'ILCE-7M4',
      dateTimeOriginal: '2026:08:19 14:35:22',
    });
    const leExif = parseJpegExif(leBuf);
    assert.ok(leExif);
    assert.equal(leExif.date, '2026-08-19');
    assert.equal(leExif.dateTime, '2026-08-19 14:35');
    assert.equal(leExif.camera, 'SONY ILCE-7M4');

    const beBuf = buildSyntheticJpegExif({
      littleEndian: false,
      make: 'Canon',
      model: 'Canon EOS R5',
      dateTimeOriginal: '2025:11:02 09:05:00',
    });
    const beExif = parseJpegExif(beBuf);
    assert.ok(beExif);
    assert.equal(beExif.date, '2025-11-02');
    assert.equal(beExif.camera, 'Canon EOS R5');
  });

  it('returns null safely on non-JPEG or truncated buffers', () => {
    assert.equal(parseJpegExif(new ArrayBuffer(0)), null);
    assert.equal(parseJpegExif(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]).buffer), null);
    assert.equal(parseJpegExif(new Uint8Array([0xff, 0xd8, 0xff, 0xe1, 0x00, 0x10]).buffer), null);
  });

  it('resolves watermark variables and cleanly strips orphaned separators when EXIF camera is absent', () => {
    const fixedNow = new Date(2026, 11, 15, 16, 20, 0);

    const withExif = resolveWatermarkText('{camera} · 拍攝於 {datetime} ({filename})', {
      exif: { date: '2026-08-19', dateTime: '2026-08-19 14:35', camera: 'SONY ILCE-7M4' },
      fileName: 'IMG_001.JPG',
      now: fixedNow,
    });
    assert.equal(withExif, 'SONY ILCE-7M4 · 拍攝於 2026-08-19 14:35 (IMG_001)');

    const withoutExif = resolveWatermarkText('{camera} · 拍攝於 {datetime}', {
      exif: null,
      fileName: 'scan.png',
      now: fixedNow,
    });
    assert.equal(withoutExif, '拍攝於 2026-12-15 16:20');
  });

  it('computes 9-point anchor coordinates with safe padding and offset', () => {
    const center = computeAnchorPosition(1000, 800, 200, 100, 'center', 0, 0);
    assert.deepEqual(center, { x: 500, y: 400 });

    const br = computeAnchorPosition(1000, 800, 200, 100, 'bottom-right', 0, 0);
    assert.equal(br.x, 1000 - 40 - 100);
    assert.equal(br.y, 800 - 32 - 50);

    const shifted = computeAnchorPosition(1000, 800, 200, 100, 'center', 10, -10);
    assert.deepEqual(shifted, { x: 600, y: 320 });
  });

  it('generates staggered and non-staggered tile grids covering the canvas', () => {
    const plain = computeTilePositions(1000, 800, 250, 200, false);
    const staggered = computeTilePositions(1000, 800, 250, 200, true);
    assert.ok(plain.length >= 25);
    assert.equal(plain.length, staggered.length);
    const hasDifference = plain.some((pt, i) => pt.x !== staggered[i].x);
    assert.equal(hasDifference, true);
  });

  it('returns localized presets for all 4 scenarios in zh-TW and en', () => {
    for (const presetId of ['id-card', 'copyright', 'confidential', 'exif-stamp']) {
      const zh = getPresetConfigs(presetId, 'zh-TW');
      const en = getPresetConfigs(presetId, 'en');
      assert.ok(zh.text.text.length > 0);
      assert.ok(en.text.text.length > 0);
      assert.notEqual(zh.text.text, en.text.text);
    }
  });

  it('builds safe output filenames and deduplicates ZIP entries case-insensitively', () => {
    assert.equal(buildOutputFilename('id_front.jpg', 'image', 'png', '_wm'), 'id_front_wm.png');
    assert.equal(buildOutputFilename('photo.png', 'image', 'jpeg', '_watermarked'), 'photo_watermarked.jpg');
    assert.equal(buildOutputFilename('contract.pdf', 'pdf', 'png', '_signed'), 'contract_signed.pdf');

    const deduped = deduplicateFilenames(['a.png', 'A.png', 'a.png', 'b.pdf']);
    assert.deepEqual(deduped, ['a.png', 'A (2).png', 'a (3).png', 'b.pdf']);
  });

  it('produces deterministic seededUnit values in [0, 1) for enhanced anti-removal jitter', () => {
    const a = seededUnit(5, 101);
    const b = seededUnit(5, 101);
    const c = seededUnit(6, 101);
    assert.equal(a, b);
    assert.notEqual(a, c);
    for (let i = 0; i < 50; i++) {
      const v = seededUnit(i, 307);
      assert.ok(v >= 0 && v < 1);
    }
  });
});
