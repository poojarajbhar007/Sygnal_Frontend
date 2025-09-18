import { NgModule } from '@angular/core';
import { NgxPermissionsModule } from 'ngx-permissions';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { PayrollDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { PayrollRoutingModule } from './payroll-routing.module';
import { PayrollTimeSheetHistoryComponent } from './payroll-time-sheet-history/payroll-time-sheet-history.component';
import { PayrollTimeSheetTimeZoneDialogComponent } from './payroll-time-sheet/payroll-time-sheet-time-zone-dialog/payroll-time-sheet-time-zone-dialog.component';
import { PayrollTimeSheetComponent } from './payroll-time-sheet/payroll-time-sheet.component';
import { PayrollComponent } from './payroll.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';

@NgModule({
    declarations: [
        PayrollComponent,
        PayrollTimeSheetComponent,
        PayrollTimeSheetHistoryComponent,
        PayrollTimeSheetTimeZoneDialogComponent
    ],
    imports: [
        NgxPermissionsModule.forChild(),
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule,
        PayrollRoutingModule,
        SharedPipeModule
    ],
    providers: [PayrollDataResolver],
    entryComponents: [PayrollTimeSheetTimeZoneDialogComponent]
})

export class PayrollModule { }