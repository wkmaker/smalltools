import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  UBN_WEIGHTS,
  normalizeUbnInput,
  validateUbnPrefix,
  validateTaiwanUbn,
  generateSingleTaiwanUbn,
  generateBatchTaiwanUbns,
  parseBatchUbnInput,
  formatUbnExport,
} from '../../app/taiwan-ubn-generator/engine.ts';

describe('taiwan-ubn-generator engine', () => {
  it('使用正確的官方 8 碼邏輯乘數 [1,2,1,2,1,2,4,1]', () => {
    assert.deepEqual([...UBN_WEIGHTS], [1, 2, 1, 2, 1, 2, 4, 1]);
  });

  it('正確驗證新舊制皆合法（mod 10）之統一編號', () => {
    const res = validateTaiwanUbn('04595257');
    assert.equal(res.valid, true);
    assert.equal(res.validNewRule, true);
    assert.equal(res.validLegacyRule, true);
    assert.equal(res.compatibility, 'both');
    assert.equal(res.sumPrimary, 40);
    assert.equal(res.sumAlt, null);
    assert.equal(res.breakdown.length, 8);
  });

  it('正確驗證「僅 2023 新制合法（mod 5 但非 mod 10）」之統一編號', () => {
    const res = validateTaiwanUbn('04595252');
    assert.equal(res.valid, true);
    assert.equal(res.validNewRule, true);
    assert.equal(res.validLegacyRule, false);
    assert.equal(res.compatibility, 'new-only');
    assert.equal(res.sumPrimary, 35);
    assert.equal(res.errorCode, null);
  });

  it('正確處理第 7 碼為 7 之舊制例外規則（sumPrimary=29, sumAlt=20）', () => {
    const res = validateTaiwanUbn('10458574');
    assert.equal(res.valid, true);
    assert.equal(res.validLegacyRule, true);
    assert.equal(res.compatibility, 'both');
    assert.equal(res.hasSeventhSeven, true);
    assert.equal(res.sumPrimary, 29);
    assert.equal(res.sumAlt, 20);
    assert.equal(res.usedSeventhSevenException, true);
    assert.equal(res.breakdown[6].isSeventhSeven, true);
    assert.equal(res.breakdown[6].product, 28);
    assert.equal(res.breakdown[6].digitSum, 10);
  });

  it('正確處理第 7 碼為 7 且僅 2023 新制例外過關（sumPrimary=34, sumAlt=25）', () => {
    const res = validateTaiwanUbn('10458579');
    assert.equal(res.valid, true);
    assert.equal(res.validNewRule, true);
    assert.equal(res.validLegacyRule, false);
    assert.equal(res.compatibility, 'new-only');
    assert.equal(res.hasSeventhSeven, true);
    assert.equal(res.sumPrimary, 34);
    assert.equal(res.sumAlt, 25);
    assert.equal(res.usedSeventhSevenException, true);
  });

  it('正確拒絕格式錯誤、長度錯誤、全形轉半形與檢查碼不符', () => {
    assert.equal(validateTaiwanUbn('').errorCode, 'EMPTY');
    assert.equal(validateTaiwanUbn('1234567').errorCode, 'INVALID_LENGTH');
    assert.equal(validateTaiwanUbn('123456789').errorCode, 'INVALID_LENGTH');
    assert.equal(validateTaiwanUbn('0459525A').errorCode, 'INVALID_CHARS');
    assert.equal(validateTaiwanUbn('04595251').errorCode, 'CHECKSUM_MISMATCH');

    // 支援全形數字與空白/連字號自動正規化
    const fullWidth = validateTaiwanUbn('０４５９-５２５７');
    assert.equal(fullWidth.normalized, '04595257');
    assert.equal(fullWidth.valid, true);
    assert.equal(normalizeUbnInput(' ０１２３ - ４５６７ '), '01234567');
  });

  it('驗證自訂前綴長度與字元限制', () => {
    assert.deepEqual(validateUbnPrefix(''), { valid: true, normalized: '', errorCode: null });
    assert.deepEqual(validateUbnPrefix('2458'), { valid: true, normalized: '2458', errorCode: null });
    assert.equal(validateUbnPrefix('1234567').errorCode, 'TOO_LONG');
    assert.equal(validateUbnPrefix('12A4').errorCode, 'INVALID_CHARS');
  });

  it('三種產生模式 (any / legacy / new-only) 皆 100% 產出符合規則之統編', () => {
    const batchAny = generateBatchTaiwanUbns({ mode: 'any', count: 30 });
    assert.equal(batchAny.length, 30);
    for (const r of batchAny) {
      assert.equal(r.validation.validNewRule, true);
    }

    const batchLegacy = generateBatchTaiwanUbns({ mode: 'legacy', count: 30 });
    assert.equal(batchLegacy.length, 30);
    for (const r of batchLegacy) {
      assert.equal(r.validation.validLegacyRule, true);
      assert.equal(r.validation.compatibility, 'both');
    }

    const batchNewOnly = generateBatchTaiwanUbns({ mode: 'new-only', count: 30 });
    assert.equal(batchNewOnly.length, 30);
    for (const r of batchNewOnly) {
      assert.equal(r.validation.validNewRule, true);
      assert.equal(r.validation.validLegacyRule, false);
      assert.equal(r.validation.compatibility, 'new-only');
    }
  });

  it('支援自訂前綴與強制第 7 碼為 7', () => {
    const rec = generateSingleTaiwanUbn({
      mode: 'new-only',
      prefix: '8012',
      forceSeventhSeven: true,
    });
    assert.equal(rec.ubn.startsWith('8012'), true);
    assert.equal(rec.ubn[6], '7');
    assert.equal(rec.validation.compatibility, 'new-only');
  });

  it('批次解析與 TXT / CSV / JSON 匯出格式正確', () => {
    const tokens = parseBatchUbnInput('04595257, 04595252\n10458574; 12345678');
    assert.deepEqual(tokens, ['04595257', '04595252', '10458574', '12345678']);

    const records = [
      { ubn: '04595257', validation: validateTaiwanUbn('04595257') },
      { ubn: '04595252', validation: validateTaiwanUbn('04595252') },
    ];
    assert.equal(formatUbnExport(records, 'txt'), '04595257\n04595252');
    const csvZh = formatUbnExport(records, 'csv', 'zh-TW');
    assert.equal(csvZh.includes('="04595257"'), true);
    assert.equal(csvZh.includes('僅 2023 新制合法'), true);

    const parsedJson = JSON.parse(formatUbnExport(records, 'json', 'en'));
    assert.equal(parsedJson.length, 2);
    assert.equal(parsedJson[1].compatibility, 'new-only');
  });
});
