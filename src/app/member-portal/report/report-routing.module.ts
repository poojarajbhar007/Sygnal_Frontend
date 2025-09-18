import { NgModule } from "@angular/core";
import { RouterModule, Routes } from "@angular/router";
import { NgxPermissionsGuard } from "ngx-permissions";
import { PermissionList } from "src/shared/models/PermissionList.model";
import { AuditComponent } from "./audit/audit.component";
import { ClientExpenseExportComponent } from "./client-expense/client-expense-export/client-expense-export.component";
import { ReportComponent } from "./report.component";
import { ShiftScheduledReportHistoryComponent } from "./shift-schedules/shift-scheduled-report-history/shift-scheduled-report-history.component";
import { DebtorBillingHistoryComponent } from "./debtor-agency/debtor-billing-history/debtor-billing-history.component";
import { BillingTotalHoursHistoryComponent } from "./billing/billing-total-hours-history/billing-total-hours-history.component";
import { ShiftDetailsHistoryComponent } from "./shifts/shift-details-history/shift-details-history.component";
// import { CreateBillingTotalHoursComponent } from "./billing/create-billing-total-hours/create-billing-total-hours.component";
import { PayrollTimeSheetComponentView } from "./payroll-export/payroll-time-sheet-view/payroll-time-sheet-view.component";
import { RosterDownloadHistoryViewComponent } from "./roster/roster-download-history-view/roster-download-history-view.component";
import { BillingDataResolver, PayrollDataResolver, DashboardDataResolver } from "src/shared/services/global/reference-data/reference-data-resolver.service";
import { AgedCareClaimHistoryComponent } from "./aged-care-claim/aged-care-claim-history/aged-care-claim-history/aged-care-claim-history.component";
import { ClientShiftNoteHistoryComponent } from "./client-shift-note/client-shift-note-history/client-shift-note-history.component";
import { DeletedShiftsDetailsHistoryComponent } from "./deleted-shifts/deleted-shifts-details-history/deleted-shifts-details-history.component";

const routes: Routes = [
  {
    path: "",
    component: ReportComponent,
    children: [
      {
        path: "audit",
        component: AuditComponent,
        children: [
          {
            path: "",
            component: AuditComponent,
            canActivateChild: [NgxPermissionsGuard],
            data: {
              permissions: {
                only: [PermissionList.AuditLog],
                redirectTo: "auth/login",
              },
            },
          },
        ],
      },
      {
        path: "billing/billing-total-hours-history",
        component: BillingTotalHoursHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        data: {
          permissions: {
            only: [PermissionList.Billing],
            redirectTo: "auth/login",
          }
        }
      },
      {
        path: "shifts/shift-details-history",
        component: ShiftDetailsHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: PayrollDataResolver },
        data: {
          permissions: {
            only: [PermissionList.Shift],
            redirectTo: "auth/login",
          }
        },
      },
      {
        path: "payroll-export/payroll-timesheet-history-view",
        component: PayrollTimeSheetComponentView,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: PayrollDataResolver },
        data: {
          permissions: {
            only: [PermissionList.Payroll],
            redirectTo: "auth/login",
          }
        }
      },
      {
        path: 'roster-download-history-view',
        component: RosterDownloadHistoryViewComponent,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: PayrollDataResolver },
        data: {
          permissions: {
            only: [PermissionList.Roster],
            redirectTo: "auth/login",
          }
        }
      },
      {
        path: 'client-shift-notes',
        component: ClientShiftNoteHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: DashboardDataResolver },
        data: {
          permissions: {
            only: [PermissionList.ClientShiftNotesReport],
            redirectTo: "auth/login",
          }
        }
      },
      {
        path: "shift-scheduled-report-history",
        component: ShiftScheduledReportHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: PayrollDataResolver },
        data: {
          permissions: {
            only: [PermissionList.ShiftScheduled],
            redirectTo: "auth/login",
          }
        },
      },
      {
        path: "debtor-agency/debtor-billing-history",
        component: DebtorBillingHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        resolve: { referenceData: BillingDataResolver },
        data: {
          permissions: {
            only: [PermissionList.DebtorAgency],
            redirectTo: "auth/login",
          }
        },
      },
      {
        path: "aged-care-claim/aged-care-claim-history",
        component: AgedCareClaimHistoryComponent,
        canActivateChild: [NgxPermissionsGuard],
        data: {
          permissions: {
            only: [PermissionList.ManageAgedCareClaim],
            redirectTo: "auth/login",
          }
        },
      },
      {
        path: "client-expense-export",
        component: ClientExpenseExportComponent,
        children: [
          {
            path: "",
            component: ClientExpenseExportComponent,
            canActivateChild: [NgxPermissionsGuard],
            data: {
              permissions: {
                only: [PermissionList.ClientExpenses],
                redirectTo: "auth/login",
              },
            },
          },
        ],
      },
      {
        path: "deleted-shifts",
        component: DeletedShiftsDetailsHistoryComponent,
        children: [
          {
            path: "",
            component: DeletedShiftsDetailsHistoryComponent,
            canActivateChild: [NgxPermissionsGuard],
            data: {
              permissions: {
                only: [PermissionList.ViewDeletedShiftsReport],
                redirectTo: "auth/login",
              },
            },
          },
        ],
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class ReportRoutingModule { }
