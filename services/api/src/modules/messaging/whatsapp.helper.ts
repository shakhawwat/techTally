export class WhatsAppHelper {
  /**
   * Normalizes a phone number for international WhatsApp link format.
   * If a Bangladeshi number is provided as 01XXXXXXXXX, converts to 8801XXXXXXXXX.
   */
  public static normalizePhoneForWhatsApp(phone: string): string {
    const digitsOnly = phone.replace(/\D/g, '');

    if (digitsOnly.startsWith('880')) {
      return digitsOnly;
    }
    if (digitsOnly.startsWith('01') && digitsOnly.length === 11) {
      return `88${digitsOnly}`;
    }
    if (digitsOnly.startsWith('1') && digitsOnly.length === 10) {
      return `880${digitsOnly}`;
    }
    return digitsOnly;
  }

  /**
   * Generates a standard, URI-encoded user-initiated WhatsApp link.
   * Mode A: User-initiated sharing.
   */
  public static generateShareUrl(phone: string, text: string): string {
    const normalizedPhone = this.normalizePhoneForWhatsApp(phone);
    const encodedText = encodeURIComponent(text);
    return `https://wa.me/${normalizedPhone}?text=${encodedText}`;
  }

  /**
   * Masks a phone number for safe audit logs and display (e.g. 01712345678 -> 017****5678).
   */
  public static maskPhoneNumber(phone?: string | null): string {
    if (!phone) return 'N/A';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 8) return digits;
    const prefix = digits.slice(0, 3);
    const suffix = digits.slice(-4);
    return `${prefix}****${suffix}`;
  }
}
