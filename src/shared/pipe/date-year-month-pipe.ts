import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Constants } from '../constants/constant';

@Pipe({
    name: 'dateYearMonthFormat'
})
export class DateYearMonthFormatPipe extends DatePipe implements PipeTransform {
    transform(value: any, args?: any): any {
        return super.transform(value, Constants.DATE_FMT_YEAR_MONTH);
    }
}