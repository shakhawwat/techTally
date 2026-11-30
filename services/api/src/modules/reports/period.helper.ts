import { ReportPeriodPreset } from '@techytally/contracts';

export interface ResolvedPeriod {
  preset?: ReportPeriodPreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  startUtc: Date;
  endUtc: Date;
  timezone: string;
}

export class PeriodHelper {
  private static readonly DEFAULT_TIMEZONE = 'Asia/Dhaka';
  // Timezone offset for Asia/Dhaka is +6 hours (no DST)
  private static readonly DHAKA_OFFSET_MS = 6 * 60 * 60 * 1000;

  /**
   * Returns current date parts in the given timezone (defaults to Asia/Dhaka)
   */
  public static getNowInTimezone(timezone: string = this.DEFAULT_TIMEZONE): {
    year: number;
    month: number; // 1-12
    day: number;
    hours: number;
    minutes: number;
    seconds: number;
  } {
    const now = new Date();
    // Use Intl to format in target timezone
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });

    const parts = formatter.formatToParts(now);
    const getPart = (type: string) => {
      const p = parts.find((pt) => pt.type === type);
      return p ? parseInt(p.value, 10) : 0;
    };

    return {
      year: getPart('year'),
      month: getPart('month'),
      day: getPart('day'),
      hours: getPart('hour'),
      minutes: getPart('minute'),
      seconds: getPart('second')
    };
  }

  /**
   * Converts a YYYY-MM-DD string at 00:00:00 in given timezone to a UTC Date
   */
  public static parseStartOfDayUtc(dateStr: string, timezone: string = this.DEFAULT_TIMEZONE): Date {
    const [yStr, mStr, dStr] = dateStr.split('-');
    const year = parseInt(yStr || '2026', 10);
    const month = parseInt(mStr || '1', 10);
    const day = parseInt(dStr || '1', 10);

    if (timezone === 'Asia/Dhaka') {
      // 00:00:00 in UTC+6 is 18:00:00 previous day UTC
      const utcMs = Date.UTC(year, month - 1, day, 0, 0, 0, 0) - this.DHAKA_OFFSET_MS;
      return new Date(utcMs);
    }

    // Generic fallback for other timezones
    const isoString = `${yStr}-${mStr?.padStart(2, '0')}-${dStr?.padStart(2, '0')}T00:00:00.000`;
    return new Date(isoString);
  }

  /**
   * Converts a YYYY-MM-DD string at 23:59:59.999 in given timezone to a UTC Date
   */
  public static parseEndOfDayUtc(dateStr: string, timezone: string = this.DEFAULT_TIMEZONE): Date {
    const [yStr, mStr, dStr] = dateStr.split('-');
    const year = parseInt(yStr || '2026', 10);
    const month = parseInt(mStr || '1', 10);
    const day = parseInt(dStr || '1', 10);

    if (timezone === 'Asia/Dhaka') {
      // 23:59:59.999 in UTC+6 is 17:59:59.999 UTC same day
      const utcMs = Date.UTC(year, month - 1, day, 23, 59, 59, 999) - this.DHAKA_OFFSET_MS;
      return new Date(utcMs);
    }

    const isoString = `${yStr}-${mStr?.padStart(2, '0')}-${dStr?.padStart(2, '0')}T23:59:59.999`;
    return new Date(isoString);
  }

  /**
   * Resolves a period request into exact start and end UTC timestamps
   */
  public static resolvePeriod(
    options?: {
      preset?: ReportPeriodPreset | string;
      startDate?: string;
      endDate?: string;
      timezone?: string;
    }
  ): ResolvedPeriod {
    const tz = options?.timezone || this.DEFAULT_TIMEZONE;
    const nowParts = this.getNowInTimezone(tz);
    const pad = (n: number) => n.toString().padStart(2, '0');

    const todayDateStr = `${nowParts.year}-${pad(nowParts.month)}-${pad(nowParts.day)}`;

    if (options?.startDate && options?.endDate) {
      return {
        preset: ReportPeriodPreset.CUSTOM,
        startDate: options.startDate,
        endDate: options.endDate,
        startUtc: this.parseStartOfDayUtc(options.startDate, tz),
        endUtc: this.parseEndOfDayUtc(options.endDate, tz),
        timezone: tz
      };
    }

    const preset = (options?.preset?.toUpperCase() as ReportPeriodPreset) || ReportPeriodPreset.THIS_MONTH;

    switch (preset) {
      case ReportPeriodPreset.TODAY: {
        return {
          preset: ReportPeriodPreset.TODAY,
          startDate: todayDateStr,
          endDate: todayDateStr,
          startUtc: this.parseStartOfDayUtc(todayDateStr, tz),
          endUtc: this.parseEndOfDayUtc(todayDateStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.YESTERDAY: {
        const todayUtc = Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day);
        const yest = new Date(todayUtc - 24 * 60 * 60 * 1000);
        const yestStr = `${yest.getUTCFullYear()}-${pad(yest.getUTCMonth() + 1)}-${pad(yest.getUTCDate())}`;
        return {
          preset: ReportPeriodPreset.YESTERDAY,
          startDate: yestStr,
          endDate: yestStr,
          startUtc: this.parseStartOfDayUtc(yestStr, tz),
          endUtc: this.parseEndOfDayUtc(yestStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.THIS_WEEK: {
        // Find Monday of current week
        const d = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day));
        const dayOfWeek = d.getUTCDay(); // 0 is Sun, 1 is Mon...
        const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const monday = new Date(d.getTime() + diffToMonday * 24 * 60 * 60 * 1000);
        const mondayStr = `${monday.getUTCFullYear()}-${pad(monday.getUTCMonth() + 1)}-${pad(monday.getUTCDate())}`;

        return {
          preset: ReportPeriodPreset.THIS_WEEK,
          startDate: mondayStr,
          endDate: todayDateStr,
          startUtc: this.parseStartOfDayUtc(mondayStr, tz),
          endUtc: this.parseEndOfDayUtc(todayDateStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.LAST_WEEK: {
        const d = new Date(Date.UTC(nowParts.year, nowParts.month - 1, nowParts.day));
        const dayOfWeek = d.getUTCDay();
        const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
        const lastMonday = new Date(d.getTime() + (diffToMonday - 7) * 24 * 60 * 60 * 1000);
        const lastSunday = new Date(d.getTime() + (diffToMonday - 1) * 24 * 60 * 60 * 1000);

        const lastMondayStr = `${lastMonday.getUTCFullYear()}-${pad(lastMonday.getUTCMonth() + 1)}-${pad(lastMonday.getUTCDate())}`;
        const lastSundayStr = `${lastSunday.getUTCFullYear()}-${pad(lastSunday.getUTCMonth() + 1)}-${pad(lastSunday.getUTCDate())}`;

        return {
          preset: ReportPeriodPreset.LAST_WEEK,
          startDate: lastMondayStr,
          endDate: lastSundayStr,
          startUtc: this.parseStartOfDayUtc(lastMondayStr, tz),
          endUtc: this.parseEndOfDayUtc(lastSundayStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.LAST_MONTH: {
        const lastMonth = nowParts.month === 1 ? 12 : nowParts.month - 1;
        const lastMonthYear = nowParts.month === 1 ? nowParts.year - 1 : nowParts.year;
        // Last day of last month
        const daysInLastMonth = new Date(lastMonthYear, lastMonth, 0).getDate();

        const startStr = `${lastMonthYear}-${pad(lastMonth)}-01`;
        const endStr = `${lastMonthYear}-${pad(lastMonth)}-${pad(daysInLastMonth)}`;

        return {
          preset: ReportPeriodPreset.LAST_MONTH,
          startDate: startStr,
          endDate: endStr,
          startUtc: this.parseStartOfDayUtc(startStr, tz),
          endUtc: this.parseEndOfDayUtc(endStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.THIS_YEAR: {
        const startStr = `${nowParts.year}-01-01`;
        return {
          preset: ReportPeriodPreset.THIS_YEAR,
          startDate: startStr,
          endDate: todayDateStr,
          startUtc: this.parseStartOfDayUtc(startStr, tz),
          endUtc: this.parseEndOfDayUtc(todayDateStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.ALL_TIME: {
        const startStr = '1970-01-01';
        return {
          preset: ReportPeriodPreset.ALL_TIME,
          startDate: startStr,
          endDate: todayDateStr,
          startUtc: new Date(0),
          endUtc: this.parseEndOfDayUtc(todayDateStr, tz),
          timezone: tz
        };
      }

      case ReportPeriodPreset.THIS_MONTH:
      default: {
        const startStr = `${nowParts.year}-${pad(nowParts.month)}-01`;
        return {
          preset: ReportPeriodPreset.THIS_MONTH,
          startDate: startStr,
          endDate: todayDateStr,
          startUtc: this.parseStartOfDayUtc(startStr, tz),
          endUtc: this.parseEndOfDayUtc(todayDateStr, tz),
          timezone: tz
        };
      }
    }
  }

  /**
   * Resolves an As-Of Date string into exact cutoff timestamp (inclusive up to 23:59:59.999 in target timezone)
   */
  public static resolveAsOfDate(asOfDate?: string, timezone: string = this.DEFAULT_TIMEZONE): {
    asOfDateStr: string;
    cutoffUtc: Date;
    timezone: string;
  } {
    if (asOfDate && /^\d{4}-\d{2}-\d{2}$/.test(asOfDate.trim())) {
      const cleanStr = asOfDate.trim();
      return {
        asOfDateStr: cleanStr,
        cutoffUtc: this.parseEndOfDayUtc(cleanStr, timezone),
        timezone
      };
    }

    const nowParts = this.getNowInTimezone(timezone);
    const pad = (n: number) => n.toString().padStart(2, '0');
    const todayStr = `${nowParts.year}-${pad(nowParts.month)}-${pad(nowParts.day)}`;

    return {
      asOfDateStr: todayStr,
      cutoffUtc: this.parseEndOfDayUtc(todayStr, timezone),
      timezone
    };
  }
}
