import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Constants } from '../constants/constant';

@Pipe({
    name: 'dateFormat'
})
export class DateFormatPipe extends DatePipe implements PipeTransform {
    transform(value: any, args?: any): any {
        return super.transform(value, Constants.DATE_FMT);
    }
}

@Pipe({
    name: 'utcDateFormat'
})
export class UTCDateFormatPipe implements PipeTransform {
    constructor(private datePipe: DatePipe) { }

    transform(date: string): string {
        const hasZOrOffset = /Z|[+-]\d{2}:\d{2}/.test(date);
        const newDate = hasZOrOffset ? date : date + 'Z';
        return this.datePipe.transform(newDate, Constants.DATE_FMT, 'local');
    }
}