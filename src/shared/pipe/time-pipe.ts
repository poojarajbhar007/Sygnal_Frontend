import { Pipe, PipeTransform } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Constants } from '../constants/constant';
import { convertTimeToDateObj } from '../utilities/helpers/date-helper';

@Pipe({
    name: 'time'
})
export class TimePipe extends
    DatePipe implements PipeTransform {
    transform(value: any, args?: any): any {
        return super.transform(convertTimeToDateObj(value), Constants.TIME_FMT);
    }
}