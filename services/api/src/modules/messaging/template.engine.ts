export const KNOWN_PLACEHOLDERS = [
  'business_name',
  'customer_name',
  'amount_due',
  'due_date',
  'invoice_number',
  'payment_date'
] as const;

export type KnownPlaceholder = (typeof KNOWN_PLACEHOLDERS)[number];

export interface TemplateContext {
  business_name?: string;
  customer_name?: string;
  amount_due?: string;
  due_date?: string;
  invoice_number?: string;
  payment_date?: string;
}

export class TemplateEngine {
  private static readonly PLACEHOLDER_REGEX = /\{([a-zA-Z0-9_]+)\}/g;

  /**
   * Extracts all unique placeholders found in a template string.
   */
  public static extractPlaceholders(content: string): string[] {
    const matches = content.matchAll(this.PLACEHOLDER_REGEX);
    const placeholders = new Set<string>();
    for (const match of matches) {
      if (match[1]) {
        placeholders.add(match[1]);
      }
    }
    return Array.from(placeholders);
  }

  /**
   * Validates that all placeholders in a template belong to the authorized list.
   * Throws an error if any unknown placeholder is detected.
   */
  public static validateContent(content: string): string[] {
    const placeholders = this.extractPlaceholders(content);
    const invalidPlaceholders = placeholders.filter(
      (p) => !KNOWN_PLACEHOLDERS.includes(p as KnownPlaceholder)
    );

    if (invalidPlaceholders.length > 0) {
      throw new Error(
        `UNKNOWN_PLACEHOLDERS_DETECTED: Invalid placeholder(s) {${invalidPlaceholders.join(
          '}, {'
        )}}. Allowed placeholders are: {${KNOWN_PLACEHOLDERS.join('}, {')}}`
      );
    }

    return placeholders;
  }

  /**
   * Renders a template safely by substituting known context variables.
   * If an optional value like due_date is absent, handles it gracefully.
   */
  public static render(content: string, context: TemplateContext): string {
    this.validateContent(content);

    return content.replace(this.PLACEHOLDER_REGEX, (_match, key) => {
      const val = (context as any)[key];
      if (val !== undefined && val !== null) {
        return String(val);
      }
      // If optional placeholder not provided, leave blank or fallback
      return '';
    }).replace(/\s+/g, ' ').trim();
  }
}
