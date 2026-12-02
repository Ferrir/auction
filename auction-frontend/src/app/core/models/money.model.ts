export interface Money {
  amount: number;
  currency: string;
}

export interface MoneyInput {
  amount: number;
  currency?: string;
}

export const DEFAULT_CURRENCY = 'BRL';

export class MoneyUtils {
  static create(amount: number, currency: string = DEFAULT_CURRENCY): Money {
    return {
      amount: Math.round(amount * 10000) / 10000, // 4 decimal places
      currency: currency.toUpperCase()
    };
  }

  static zero(currency: string = DEFAULT_CURRENCY): Money {
    return { amount: 0, currency: currency.toUpperCase() };
  }

  static add(m1: Money, m2: Money): Money {
    if (m1.currency !== m2.currency) {
      throw new Error(`Cannot add ${m1.currency} and ${m2.currency}`);
    }
    return MoneyUtils.create(m1.amount + m2.amount, m1.currency);
  }

  static subtract(m1: Money, m2: Money): Money {
    if (m1.currency !== m2.currency) {
      throw new Error(`Cannot subtract ${m2.currency} from ${m1.currency}`);
    }
    return MoneyUtils.create(m1.amount - m2.amount, m1.currency);
  }

  static multiply(money: Money, factor: number): Money {
    return MoneyUtils.create(money.amount * factor, money.currency);
  }

  static compare(m1: Money, m2: Money): number {
    if (m1.currency !== m2.currency) {
      throw new Error(`Cannot compare ${m1.currency} and ${m2.currency}`);
    }
    if (m1.amount > m2.amount) return 1;
    if (m1.amount < m2.amount) return -1;
    return 0;
  }

  static isGreaterThan(m1: Money, m2: Money): boolean {
    return MoneyUtils.compare(m1, m2) > 0;
  }

  static isLessThan(m1: Money, m2: Money): boolean {
    return MoneyUtils.compare(m1, m2) < 0;
  }

  static isGreaterOrEqual(m1: Money, m2: Money): boolean {
    return MoneyUtils.compare(m1, m2) >= 0;
  }

  static isLessOrEqual(m1: Money, m2: Money): boolean {
    return MoneyUtils.compare(m1, m2) <= 0;
  }

  static equals(m1: Money, m2: Money): boolean {
    return MoneyUtils.compare(m1, m2) === 0;
  }

  static format(money: Money, locale: string = 'pt-BR'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(money.amount);
  }

  static formatCompact(money: Money, locale: string = 'pt-BR'): string {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currency,
      notation: 'compact',
      maximumFractionDigits: 1
    }).format(money.amount);
  }

  static parse(value: string, currency: string = DEFAULT_CURRENCY): Money {
    // Remove currency symbol and parse
    const cleaned = value.replace(/[^\d.,-]/g, '').replace(',', '.');
    const amount = parseFloat(cleaned);
    return MoneyUtils.create(isNaN(amount) ? 0 : amount, currency);
  }

  static toInput(money: Money): MoneyInput {
    return { amount: money.amount, currency: money.currency };
  }

  static fromInput(input: MoneyInput): Money {
    return MoneyUtils.create(input.amount, input.currency || DEFAULT_CURRENCY);
  }
}