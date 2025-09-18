import { NgModule } from '@angular/core';
import { RouterModule, Routes } from "@angular/router";
import { NgxPermissionsGuard, NgxPermissionsModule } from 'ngx-permissions';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { PayrollDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { PayrollTimeSheetHistoryComponent } from './payroll-time-sheet-history/payroll-time-sheet-history.component';
import { PayrollTimeSheetComponent } from './payroll-time-sheet/payroll-time-sheet.component';
import { PayrollComponent } from './payroll.component';

const payrollRoutes: Routes = [
    {
        path: '',
        component: PayrollComponent,
        children: [
            {
                path: '',
                component: PayrollComponent,
                children: [
                    // {
                    //     path: 'timesheet',
                    //     component: PayrollTimeSheetComponent,
                    //     canActivateChild: [NgxPermissionsGuard],
                    //     resolve: { referenceData: PayrollDataResolver },
                    //     data: {
                    //         permissions: {
                    //             only: [PermissionList.PayrollTimeSheetExport],
                    //             redirectTo: 'auth/login'
                    //         }
                    //     }
                    // },
                    // {
                    //     path: 'timesheet-history',
                    //     component: PayrollTimeSheetHistoryComponent,
                    //     canActivateChild: [NgxPermissionsGuard],
                    //     data: {
                    //         permissions: {
                    //             only: [PermissionList.PayrollTimeSheetExport],
                    //             redirectTo: 'auth/login'
                    //         }
                    //     }
                    // }
                ]
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(payrollRoutes), KendoModule, NgxPermissionsModule.forChild()],
    exports: [RouterModule]
})

export class PayrollRoutingModule { }