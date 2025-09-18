import { NgModule } from '@angular/core';
import { ReportRoutingModule } from './report-routing.module';
import { AuditComponent } from './audit/audit.component';
import { FlexLayoutModule } from '@angular/flex-layout';
import { NgxPermissionsModule } from 'ngx-permissions';
import { CustomComponentsModule } from 'src/shared/components/custom-components.module';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { ReportComponent } from './report.component';
import { ClientExpenseExportComponent } from './client-expense/client-expense-export/client-expense-export.component';
import { CreateDebtorBillingComponent } from './debtor-agency/create-debtor-billing/create-debtor-billing.component';
import { DebtorBillingHistoryComponent } from './debtor-agency/debtor-billing-history/debtor-billing-history.component';
import { BillingTotalHoursHistoryComponent } from './billing/billing-total-hours-history/billing-total-hours-history.component';
import { CreateBillingTotalHoursComponent } from './billing/create-billing-total-hours/create-billing-total-hours.component';
import { CreateShiftSchedulesComponent } from './shift-schedules/create-shift-scheduled-report/create-shift-scheduled-report.component';
import { ShiftScheduledReportHistoryComponent } from './shift-schedules/shift-scheduled-report-history/shift-scheduled-report-history.component';
import { CreateShiftDetailsComponent } from './shifts/create-shift-details/create-shift-details.component';
import { ShiftDetailsHistoryComponent } from './shifts/shift-details-history/shift-details-history.component';
import { BillingDataResolver, PayrollDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { ClientExpenseCreateComponent } from './client-expense/client-expense-create/client-expense-create.component';
import { PayrollTimeSheetComponentView } from "./payroll-export/payroll-time-sheet-view/payroll-time-sheet-view.component";
import { CreatePayrollTimeSheetComponent } from './payroll-export/create-payroll-time-sheet/create-payroll-time-sheet.component';
import { RosterDownloadHistoryViewComponent } from './roster/roster-download-history-view/roster-download-history-view.component';
import { RosterViewDownloadDialogComponent } from './roster/roster-view-download-dialog/roster-view-download-dialog.component';
import { ReportsFilterComponent } from './shared/reports-filter/reports-filter.component';
import { DebtorBillingInvoiceGenerationComponent } from './debtor-agency/debtor-billing-invoice-generation/debtor-billing-invoice-generation.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { AgedCareClaimHistoryComponent } from './aged-care-claim/aged-care-claim-history/aged-care-claim-history/aged-care-claim-history.component';
import { CreateAgedCareClaimComponent } from './aged-care-claim/create-aged-care-claim/create-aged-care-claim/create-aged-care-claim.component';
import { ClientShiftNoteHistoryComponent } from './client-shift-note/client-shift-note-history/client-shift-note-history.component';
import { ClientShiftNoteCreateComponent } from './client-shift-note/client-shift-note-create/client-shift-note-create.component';


@NgModule({
  declarations: [
    AuditComponent,
    ReportComponent,
    ClientExpenseExportComponent,
    CreateShiftSchedulesComponent,
    CreateShiftDetailsComponent,
    ShiftDetailsHistoryComponent,
    CreateDebtorBillingComponent,
    DebtorBillingInvoiceGenerationComponent,
    DebtorBillingHistoryComponent,
    BillingTotalHoursHistoryComponent,
    BillingTotalHoursHistoryComponent,
    CreateBillingTotalHoursComponent,
    ShiftScheduledReportHistoryComponent,
    ClientExpenseCreateComponent,
    PayrollTimeSheetComponentView,
    CreatePayrollTimeSheetComponent,
    RosterDownloadHistoryViewComponent,
    RosterViewDownloadDialogComponent,
    ReportsFilterComponent,
    AgedCareClaimHistoryComponent,
    CreateAgedCareClaimComponent,
    ClientShiftNoteHistoryComponent,
    ClientShiftNoteCreateComponent
  ],
  imports: [
    ReportRoutingModule,
    GenericSharedModule,
    FlexLayoutModule,
    CustomComponentsModule,
    SharedPipeModule,
    SharedCustomComponentsModule,
    NgxPermissionsModule.forChild()
  ],
  providers: [
    BillingDataResolver,
    PayrollDataResolver
  ]
})
export class ReportModule { }
