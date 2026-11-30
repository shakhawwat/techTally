/// Safe Minor Currency Units (Poisha) & Bengali Numeral Formatter.
///
/// Guaranteed zero floating-point math rounding error.
/// 1 BDT = 100 Poisha.
class MoneyFormatter {
  MoneyFormatter._();

  static const Map<String, String> _bnDigits = {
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

  static const Map<String, String> _enDigits = {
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

  /// Normalizes any Bengali digits to English digits
  static String toEnglishDigits(String input) {
    var out = input;
    _enDigits.forEach((bn, en) {
      out = out.replaceAll(bn, en);
    });
    return out;
  }

  /// Converts English digits to Bengali digits
  static String toBengaliDigits(String input) {
    var out = input;
    _bnDigits.forEach((en, bn) {
      out = out.replaceAll(en, bn);
    });
    return out;
  }

  /// Formats integer minor units (poisha) into standard ৳ string with 2 decimal places.
  /// Example: 100050 -> "৳1,000.50" (English) or "৳১,০০০.৫০" (Bengali)
  static String formatPoisha(int poisha, {bool isBengali = true, bool withSymbol = true}) {
    final isNegative = poisha < 0;
    final absPoisha = poisha.abs();

    final taka = absPoisha ~/ 100;
    final fraction = absPoisha % 100;

    final takaStr = _addIndianCommas(taka.toString());
    final fractionStr = fraction.toString().padLeft(2, '0');

    final enFormatted = '${isNegative ? '-' : ''}${withSymbol ? '৳' : ''}$takaStr.$fractionStr';

    return isBengali ? toBengaliDigits(enFormatted) : enFormatted;
  }

  /// Indian numbering system comma grouping: 12,34,567
  static String _addIndianCommas(String digits) {
    if (digits.length <= 3) return digits;
    final lastThree = digits.substring(digits.length - 3);
    var remaining = digits.substring(0, digits.length - 3);
    final chunks = <String>[];
    while (remaining.length > 2) {
      chunks.insert(0, remaining.substring(remaining.length - 2));
      remaining = remaining.substring(0, remaining.length - 2);
    }
    if (remaining.isNotEmpty) {
      chunks.insert(0, remaining);
    }
    return '${chunks.join(',')},$lastThree';
  }

  /// Parses user input string (either Bengali or English digits) into integer minor units (poisha).
  /// Rejects negative amounts, non-numeric strings, and more than 2 decimal places.
  /// Throws [FormatException] if invalid.
  static int parseToPoisha(String input) {
    var clean = toEnglishDigits(input.trim());
    clean = clean.replaceAll('৳', '').replaceAll(',', '').trim();

    if (clean.isEmpty) {
      throw const FormatException('Amount cannot be empty');
    }

    if (clean.startsWith('-')) {
      throw const FormatException('Amount cannot be negative');
    }

    final parts = clean.split('.');
    if (parts.length > 2) {
      throw const FormatException('Invalid decimal format');
    }

    final integerPart = parts[0].isEmpty ? '0' : parts[0];
    if (!RegExp(r'^\d+$').hasMatch(integerPart)) {
      throw const FormatException('Amount must contain digits only');
    }

    var fractionPart = '00';
    if (parts.length == 2) {
      final f = parts[1];
      if (f.length > 2) {
        throw const FormatException('Maximum 2 decimal places allowed');
      }
      if (!RegExp(r'^\d*$').hasMatch(f)) {
        throw const FormatException('Fraction must contain digits only');
      }
      fractionPart = f.padRight(2, '0');
    }

    final taka = BigInt.parse(integerPart);
    final poisha = BigInt.parse(fractionPart);
    final total = taka * BigInt.from(100) + poisha;

    if (total > BigInt.from(9007199254740991)) {
      throw const FormatException('Amount exceeds maximum permissible limit');
    }

    return total.toInt();
  }
}
