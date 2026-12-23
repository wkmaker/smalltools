import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CARRIER_IDS,
  MOBILE_CARRIER_IDS,
  REGIONS,
  countAvailableBlocks,
  formatPhone,
  formatPhoneExport,
  generateBatchTaiwanPhones,
  generateSingleTaiwanPhone,
  getRegionSummaries,
  normalizePhoneInput,
  parseBatchPhoneInput,
  toE164,
  validateMobilePrefix,
  validateTaiwanPhone,
} from '../../app/taiwan-phone-generator/engine.ts';
import {
  LANDLINE_EXCHANGE_COUNT,
  LANDLINE_EXCHANGES,
  MOBILE_BLOCKS,
} from '../../app/taiwan-phone-generator/data/ncc-allocations.ts';
import { TRANSLATIONS } from '../../app/taiwan-phone-generator/translations.ts';

const dash = { countryCode: false, separator: 'dash' };

describe('taiwan-phone-generator NCC 資料檔', () => {
  it('手機字首涵蓋 09000–09899 共 900 個區塊，且只用已知代碼', () => {
    assert.equal(MOBILE_BLOCKS.length, 900);
    assert.match(MOBILE_BLOCKS, /^[-CTFSAcftsa]+$/);
    assert.ok(MOBILE_BLOCKS.includes('-'), '應保留未核配區塊供安全模式使用');
  });

  it('市話局碼筆數與總數一致，每組格式為「碼長+業者:局碼」', () => {
    let count = 0;
    for (const groups of Object.values(LANDLINE_EXCHANGES)) {
      for (const group of groups) {
        assert.match(group, /^[5-8][CTFSANG]:\d{1,4}( \d{1,4})*$/);
        count += group.split(':')[1].split(' ').length;
      }
    }
    assert.equal(count, LANDLINE_EXCHANGE_COUNT);
  });
});

describe('taiwan-phone-generator 驗證', () => {
  it('解析手機號碼並查出原始核配業者', () => {
    const res = validateTaiwanPhone('0912-345-678');
    assert.equal(res.valid, true);
    assert.equal(res.kind, 'mobile');
    assert.equal(res.blockPrefix, '09123');
    assert.equal(res.carrier, 'cht');
    assert.equal(res.allocation, 'partially-recalled');
  });

  it('未核配的手機號段標示為 unallocated', () => {
    const res = validateTaiwanPhone('0904123456');
    assert.equal(res.valid, true);
    assert.equal(res.carrier, null);
    assert.equal(res.allocation, 'unallocated');
  });

  it('各區市話依碼長判斷地區（含 04 台中 8 碼／彰化 7 碼與 5–6 碼離島）', () => {
    const cases = [
      ['(02)2311-1234', '02'],
      ['04-2220-1234', '04-8'],
      ['04-711-1234', '04-7'],
      ['037-322150', '037'],
      ['082-312345', '082'],
      ['0836-22345', '0836'],
      ['089-321234', '089'],
    ];
    for (const [input, regionId] of cases) {
      const res = validateTaiwanPhone(input);
      assert.equal(res.valid, true, input);
      assert.equal(res.kind, 'landline', input);
      assert.equal(res.regionId, regionId, input);
    }
  });

  it('全區統一號碼局碼（如 412）標示 nationwide', () => {
    const res = validateTaiwanPhone('02-412-1234');
    assert.equal(res.valid, true);
    assert.equal(res.nationwide, true);
  });

  it('國碼寫法 +886、00886、886、(0) 與 +886 0 誤寫皆可正規化', () => {
    for (const input of ['+886 912-345-678', '00886912345678', '886912345678', '+886 (0)912 345 678', '+886 0912 345 678', '＋８８６９１２３４５６７８']) {
      const res = validateTaiwanPhone(input);
      assert.equal(res.normalized, '0912345678', input);
      assert.equal(res.hadCountryCode, true, input);
    }
    assert.equal(normalizePhoneInput('(02) 2345.6789').national, '0223456789');
  });

  it('拒絕空白、非台灣國碼、特殊號碼、未知開頭與長度錯誤', () => {
    assert.equal(validateTaiwanPhone('').errorCode, 'EMPTY');
    assert.equal(validateTaiwanPhone('+1 415 555 0100').errorCode, 'FOREIGN_COUNTRY_CODE');
    assert.equal(validateTaiwanPhone('0912-ABC-678').errorCode, 'INVALID_CHARS');
    assert.equal(validateTaiwanPhone('0800-080-123').errorCode, 'SPECIAL_SERVICE');
    assert.equal(validateTaiwanPhone('12345').errorCode, 'UNKNOWN_PREFIX');
    assert.equal(validateTaiwanPhone('091234567').errorCode, 'INVALID_LENGTH');
    assert.equal(validateTaiwanPhone('02-1234-567').errorCode, 'INVALID_LENGTH');
  });
});

describe('taiwan-phone-generator 格式化', () => {
  it('含與不含國碼、三種分隔符號', () => {
    const mobile = validateTaiwanPhone('0912345678');
    assert.equal(formatPhone(mobile, dash), '0912-345-678');
    assert.equal(formatPhone(mobile, { countryCode: false, separator: 'space' }), '0912 345 678');
    assert.equal(formatPhone(mobile, { countryCode: false, separator: 'none' }), '0912345678');
    assert.equal(formatPhone(mobile, { countryCode: true, separator: 'dash' }), '+886-912-345-678');
    assert.equal(formatPhone(mobile, { countryCode: true, separator: 'space' }), '+886 912 345 678');
    assert.equal(formatPhone(mobile, { countryCode: true, separator: 'none' }), '+886912345678');

    const taipei = validateTaiwanPhone('0223111234');
    assert.equal(formatPhone(taipei, dash), '02-2311-1234');
    assert.equal(formatPhone(taipei, { countryCode: true, separator: 'space' }), '+886 2 2311 1234');
    assert.equal(formatPhone(validateTaiwanPhone('037322150'), dash), '037-322150');
    assert.equal(toE164('0223111234'), '+886223111234');
  });
});

describe('taiwan-phone-generator 產生', () => {
  it('真實號段產生的號碼皆可驗證且落在已核配號段', () => {
    for (const kind of ['mobile', 'landline', 'mixed']) {
      const batch = generateBatchTaiwanPhones({ kind, source: 'allocated', count: 50 });
      assert.equal(batch.length, 50);
      for (const r of batch) {
        assert.equal(r.info.valid, true, r.national);
        assert.notEqual(r.info.allocation, 'unallocated', r.national);
        assert.equal(r.info.nationwide, false, r.national);
      }
    }
  });

  it('安全號段產生的號碼皆可驗證且落在未核配號段', () => {
    for (const kind of ['mobile', 'landline']) {
      for (let round = 0; round < 10; round += 1) {
        for (const r of generateBatchTaiwanPhones({ kind, source: 'unallocated', count: 50 })) {
          assert.equal(r.info.valid, true, r.national);
          assert.equal(r.info.allocation, 'unallocated', r.national);
          assert.equal(r.info.carrier, null, r.national);
        }
      }
    }
  });

  it('每個地區兩種來源產生的號碼都解析回同一地區', () => {
    for (const region of REGIONS) {
      for (const source of ['allocated', 'unallocated']) {
        const batch = generateBatchTaiwanPhones({ kind: 'landline', source, regionId: region.id, count: 20 });
        assert.ok(batch.length > 0, `${region.id} ${source} 沒有可用號段`);
        for (const r of batch) assert.equal(r.info.regionId, region.id, `${region.id} ${source} ${r.national}`);
      }
    }
  });

  it('業者篩選與自訂前綴生效', () => {
    for (const carrier of MOBILE_CARRIER_IDS) {
      for (const r of generateBatchTaiwanPhones({ kind: 'mobile', carrier, count: 20 })) {
        assert.equal(r.info.carrier, carrier);
      }
    }
    for (const r of generateBatchTaiwanPhones({ kind: 'mobile', mobilePrefix: '0912', count: 20 })) {
      assert.ok(r.national.startsWith('0912'));
    }
  });

  it('沒有可用號段時回傳空結果', () => {
    // 0904 整段未核配，限定業者後沒有任何號段
    const options = { kind: 'mobile', mobilePrefix: '0904', carrier: 'cht' };
    assert.equal(countAvailableBlocks(options).mobile, 0);
    assert.equal(generateSingleTaiwanPhone(options), null);
    assert.deepEqual(generateBatchTaiwanPhones(options), []);
  });

  it('可注入隨機源得到可重現結果', () => {
    const makeRand = () => {
      let seed = 42;
      return (max) => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed % max;
      };
    };
    const a = generateBatchTaiwanPhones({ kind: 'mixed', count: 10, randomInt: makeRand() });
    const b = generateBatchTaiwanPhones({ kind: 'mixed', count: 10, randomInt: makeRand() });
    assert.deepEqual(a.map((r) => r.national), b.map((r) => r.national));
  });

  it('筆數夾緊於 1..50', () => {
    assert.equal(generateBatchTaiwanPhones({ count: 999 }).length, 50);
    assert.equal(generateBatchTaiwanPhones({ count: 0 }).length, 1);
  });

  it('驗證手機自訂前綴', () => {
    assert.equal(validateMobilePrefix('').valid, true);
    assert.equal(validateMobilePrefix('0').valid, true);
    assert.equal(validateMobilePrefix('0912').valid, true);
    assert.equal(validateMobilePrefix('08').errorCode, 'NOT_MOBILE');
    assert.equal(validateMobilePrefix('09A').errorCode, 'INVALID_CHARS');
    assert.equal(validateMobilePrefix('091234').errorCode, 'TOO_LONG');
  });
});

describe('taiwan-phone-generator 批次解析、匯出與對照表', () => {
  it('批次解析不以空白切分', () => {
    assert.deepEqual(parseBatchPhoneInput('02 2345 6789\n0912-345-678, +886 912 345 678；0800'), [
      '02 2345 6789',
      '0912-345-678',
      '+886 912 345 678',
      '0800',
    ]);
  });

  it('TXT / CSV / JSON 匯出', () => {
    const t = TRANSLATIONS['zh-TW'];
    const labels = {
      csvHeader: t.csvHeader,
      kind: t.kindNames,
      region: t.regionNames,
      carrier: (id) => t.carrierNames[id],
      allocation: t.allocationNames,
      nationwide: t.nationwideLabel,
    };
    const records = ['0912345678', '0223111234'].map((national) => ({ national, info: validateTaiwanPhone(national) }));
    const intl = { countryCode: true, separator: 'none' };
    assert.equal(formatPhoneExport(records, 'txt', intl, labels), '+886912345678\n+886223111234');
    const csv = formatPhoneExport(records, 'csv', dash, labels).split('\n');
    assert.equal(csv[0], t.csvHeader.join(','));
    assert.ok(csv[2].startsWith('="02-2311-1234",="02-2311-1234",="+886223111234",市話,="02",'));
    const json = JSON.parse(formatPhoneExport(records, 'json', dash, labels));
    assert.equal(json[0].e164, '+886912345678');
    assert.equal(json[1].areaCode, '02');
  });

  it('區碼對照表每區都有範例，範例可驗證回同一地區', () => {
    const rows = getRegionSummaries();
    assert.equal(rows.length, REGIONS.length);
    for (const row of rows) {
      assert.ok(row.lengths.length > 0, row.id);
      assert.equal(validateTaiwanPhone(row.exampleNational).regionId, row.id, row.id);
    }
  });

  it('雙語字典涵蓋所有地區、業者與 FAQ 數量一致', () => {
    for (const lang of ['zh-TW', 'en']) {
      const t = TRANSLATIONS[lang];
      for (const region of REGIONS) assert.ok(t.regionNames[region.id], `${lang} ${region.id}`);
      for (const id of CARRIER_IDS) assert.ok(t.carrierNames[id], `${lang} ${id}`);
      assert.equal(t.csvHeader.length, 8);
    }
    assert.equal(TRANSLATIONS['zh-TW'].faqItems.length, TRANSLATIONS.en.faqItems.length);
  });
});
