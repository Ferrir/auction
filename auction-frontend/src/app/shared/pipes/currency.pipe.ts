import { Pipe, PipeTransform, inject } from '@angular/core';
import { Money } from '../../core/models';
import { MoneyUtils } from '../../core/models/money.model';
import { environment } from '../../../environments/environment';

@Pipe({
  name: 'currency',
  standalone: true,
  pure: true
})
export class CurrencyPipe implements PipeTransform {
  transform(value: Money | number | null | undefined, currency?: string): string {
    if (value == null) return '';

    const money: Money = typeof value === 'number'
      ? MoneyUtils.create(value, currency || environment.pagination.defaultPageSize.toString()) // Will be overridden by DEFAULT_CURRENCY
      : value;

    return MoneyUtils.format(money);
  }
}

@Pipe({
  name: 'currencyCompact',
  standalone: true,
  pure: true
})
export class CurrencyCompactPipe implements PipeTransform {
  transform(value: Money | number | null | undefined, currency?: string): string {
    if (value == null) return '';

    const money: Money = typeof value === 'number'
      ? MoneyUtils.create(value, currency || 'BRL')
      : value;

    return MoneyUtils.formatCompact(money);
  }
}