import { NgModule } from '@angular/core';
import { SideNavBarPermissionHandlerPipe } from './sidenav-permission-pipe';
import { TimePipe } from './time-pipe';
import { DateTimeFormatPipe, UTCDateTimeFormatPipe } from './date-time-pipe';
import { DateFormatPipe, UTCDateFormatPipe } from './date-pipe';
import { DateYearMonthFormatPipe } from './date-year-month-pipe';
import { SafeHtmlPipe } from './safe-html-pipe.pipe';

@NgModule({
    imports: [],
    declarations: [
        SideNavBarPermissionHandlerPipe,
        TimePipe,
        DateTimeFormatPipe,
        DateFormatPipe,
        DateYearMonthFormatPipe,
        UTCDateFormatPipe,
        UTCDateTimeFormatPipe,
        SafeHtmlPipe
    ],
    exports: [
        SideNavBarPermissionHandlerPipe,
        TimePipe,
        DateTimeFormatPipe,
        DateFormatPipe,
        DateYearMonthFormatPipe,
        UTCDateFormatPipe,
        UTCDateTimeFormatPipe,
        SafeHtmlPipe
    ],
    providers: []
})

export class SharedPipeModule {

}