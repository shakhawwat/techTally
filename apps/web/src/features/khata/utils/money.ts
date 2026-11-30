const BN_DIGITS: Record<string, string> = {
  '0': '০',
  '1': '১',
  '2': '২',
  '3': '৩',
  '4': '৪',
  '5': '৫',
  '6': '৬',
  '7': '৭',
  '8': '৮',
  '9': '৯',
};

const EN_DIGITS: Record<string, string> = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

export function toEnglishDigits(str: string): string {
  let out = str;
  for (const [bn, en] of Object.entries(EN_DIGITS)) {
    out = out.split(bn).join(en);
  }
  return out;
}

export function toBengaliDigits(str: string): string {
  let out = str;
  for (const [en, bn] of Object.entries(BN_DIGITS)) {
    out = out.split(en).join(bn);
  }
  return out;
}

function addIndianCommas(digits: string): string {
  if (digits.length <= 3) return digits;
  const lastThree = digits.slice(-3);
  let remaining = digits.slice(0, -3);
  const chunks: string[] = [];
  while (remaining.length > 2) {
    chunks.unshift(remaining.slice(-2));
    remaining = remaining.slice(0, -2);
  }
  if (remaining.length > 0) {
    chunks.unshift(remaining);
  }
  return `${chunks.join(',')},${lastThree}`;
}

export function formatPoisha(
  poisha: number,
  options: { isBengali?: boolean; withSymbol?: boolean } = {}
): string {
  const { isBengali = true, withSymbol = true } = options;
  const isNegative = poisha < 0;
  const abs = Math.abs(poisha);

  const taka = Math.floor(abs / 100);
  const fraction = abs % 100;

  const takaStr = addIndianCommas(taka.toString());
  const fractionStr = fraction.toString().padStart(2, '0');

  const en = `${isNegative ? '-' : ''}${withSymbol ? '৳' : ''}${takaStr}.${fractionStr}`;
  return isBengali ? toBengaliDigits(en) : en;
}

export function parseToPoisha(input: string): number {
  let clean = toEnglishDigits(input.trim());
  clean = clean.replace(/[৳,\s]/g, '');

  if (!clean) {
    throw new Error('টাকার পরিমাণ খালি হতে পারে না');
  }

  if (clean.startsWith('-')) {
    throw new Error('টাকার পরিমাণ ঋণাত্মক হতে পারে না');
  }

  const parts = clean.split('.');
  if (parts.length > 2) {
    throw new Error('দশমিক ফরম্যাট সঠিক নয়');
  }

  const integerPart = parts[0] || '0';
  if (!/^\d+$/.test(integerPart)) {
    throw new Error('শুধুমাত্র সংখ্যা ব্যবহার করুন');
  }

  let fractionPart = '00';
  if (parts.length === 2) {
    const f = parts[1];
    if (f.length > 2) {
      throw new Error('দশমিকের পর সর্বোচ্চ ২ ঘর হতে পারে');
    }
    if (!/^\d*$/.test(f)) {
      throw new Error('দশমিকের পরে শুধুমাত্র সংখ্যা হতে পারে');
    }
    fractionPart = f.padEnd(2, '0');
  }

  const taka = BigInt(integerPart);
  const poisha = BigInt(fractionPart);
  const total = taka * 100n + poisha;

  if (total > 9007199254740991n) {
    throw new Error('অনুমোদিত সর্বোচ্চ সীমা অতিক্রম করেছে');
  }

  return Number(total);
}
