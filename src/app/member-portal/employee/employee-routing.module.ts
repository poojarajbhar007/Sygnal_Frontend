import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { KendoModule } from 'src/shared/modules/kendo-module';
import { TranslateModule } from '@ngx-translate/core';
import { EmployeeListComponent } from './employee-list/employee-list.component';
import { EmployeeManageComponent } from './employee-manage/employee-manage.component';
import { EmployeeDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { RfiFormManageComponent } from './employee-manage/rfi-forms/rfi-form-manage/rfi-form-manage.component';
import { HrFormManageComponent } from './employee-manage/items/item-manage/hr-forms/hr-form-manage/hr-form-manage.component';
import { EmployeeUploadHistoryComponent } from './employee-upload-history/employee-upload-history.component';
import { EmployeeDownloadHistoryComponent } from './employee-download-history/employee-download-history.component';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { PermissionList } from '../../../shared/models/PermissionList.model';


const loginRouts: Routes =
    [
        {
            path: 'manage',
            component: EmployeeManageComponent,
            resolve: { referenceData: EmployeeDataResolver }
        },
        {
            path: 'hr-form-manage',
            component: HrFormManageComponent
        },
        {
            path: 'rfi-form-manage',
            component: RfiFormManageComponent
        },
        {
            path: 'employee-upload-history',
            component: EmployeeUploadHistoryComponent
        },
        {
            path: 'employee-download-history',
            component: EmployeeDownloadHistoryComponent
        },
        {
            path: 'employee-list',
            component: EmployeeListComponent,
            resolve: { referenceData: EmployeeDataResolver }
        },
    ];

@NgModule({
    imports: [RouterModule.forChild(loginRouts), KendoModule, TranslateModule],
    exports: [RouterModule]
})
export class EmployeeRoutingModule { }
