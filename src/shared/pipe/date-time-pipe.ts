import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Constants } from '../constants/constant';

@Pipe({
    name: 'dateTimeFormat'
})
export class DateTimeFormatPipe extends DatePipe implements PipeTransform {
    transform(value: any, args?: any): any {
        return super.transform(value, args || Constants.DATE_TIME_FMT);
    }
}

@Pipe({
    name: 'utcDateTimeFormat'
})
export class UTCDateTimeFormatPipe implements PipeTransform {
    constructor(private datePipe: DatePipe) { }

    transform(date: string): string {
        const hasZOrOffset = /Z|[+-]\d{2}:\d{2}/.test(date);
        const newDate = hasZOrOffset ? date : date + 'Z';
        return this.datePipe.transform(newDate, Constants.DATE_TIME_FMT, 'local');
    }
}