import { NgModule } from '@angular/core';
import { QRCodeModule } from 'angularx-qrcode';
import { EmployeeDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { CreateEmployeeComponent } from './create-employee/create-employee.component';
import { EmployeeAddressPopupComponent } from './create-employee/employee-address-popup/employee-address-popup.component';
import { EmployeeDownloadHistoryComponent } from './employee-download-history/employee-download-history.component';
import { EmployeeListComponent } from './employee-list/employee-list.component';
import { GetFieldClassificationLabelPipe } from './employee-list/form-fields-dialog/field-classification.pipe';
import { FormFieldsDialogComponent } from './employee-list/form-fields-dialog/form-fields-dialog.component';
import { AvailabilityComponent } from './employee-manage/availability/availability.component';
import { EmployeeHeaderComponent } from './employee-manage/employee-header/employee-header.component';
import { EmployeeManageComponent } from './employee-manage/employee-manage.component';
import { EmployeeNotesComponent } from './employee-manage/employee-notes/employee-notes.component';
import { EmploymentMappingComponent } from './employee-manage/employment-mapping/employment-mapping.component';
import { HrFormManageComponent } from './employee-manage/items/item-manage/hr-forms/hr-form-manage/hr-form-manage.component';
import { HrFormsSelectionDialogComponent } from './employee-manage/items/item-manage/hr-forms/hr-forms-selection-dialog/hr-forms-selection-dialog.component';
import { HrFormsComponent } from './employee-manage/items/item-manage/hr-forms/hr-forms.component';
import { ItemManageComponent } from './employee-manage/items/item-manage/item-manage.component';
import { UploadApprovalDialogComponent } from './employee-manage/items/item-manage/upload-approval-dialog/upload-approval-dialog.component';
import { UploadHistoryDialogComponent } from './employee-manage/items/item-manage/upload-history-dialog/upload-history-dialog.component';
import { ItemsComponent } from './employee-manage/items/items.component';
import { EditEmployeeComponent } from './employee-manage/overview/edit-employee/edit-employee.component';
import { EmployeeDynamicStatusChangeDialogComponent } from './employee-manage/overview/employee-dynamic-status-change-dialog/employee-dynamic-status-change-dialog.component';
import { EmployeeQrCodeDialogComponent } from './employee-manage/overview/employee-qr-code-dialog/employee-qr-code-dialog.component';
import { EmployeeReviewDialogComponent } from './employee-manage/overview/employee-review-dialog/employee-review-dialog.component';
import { OverviewComponent } from './employee-manage/overview/overview.component';
import { RfiFormManageComponent } from './employee-manage/rfi-forms/rfi-form-manage/rfi-form-manage.component';
import { RFIFormsSelectionDialogComponent } from './employee-manage/rfi-forms/rfi-forms-selection-dialog/rfi-forms-selection-dialog.component';
import { RfiFormsComponent } from './employee-manage/rfi-forms/rfi-forms.component';
import { StatusSummaryComponent } from './employee-manage/status-summary/status-summary.component';
import { CreateTimeOffDialogComponent } from './employee-manage/time-off-request/create-time-off-dialog/create-time-off-dialog.component';
import { TimeOffRequestComponent } from './employee-manage/time-off-request/time-off-request.component';
import { EmployeeRoutingModule } from './employee-routing.module';
import { EmployeeUploadHistoryComponent } from './employee-upload-history/employee-upload-history.component';
import { EmployeeComponent } from './employee.component';
@NgModule({
    declarations: [
        GetFieldClassificationLabelPipe,
        FormFieldsDialogComponent,
        EmployeeListComponent,
        EmployeeUploadHistoryComponent,
        EmployeeComponent,
        HrFormManageComponent,
        HrFormsSelectionDialogComponent,
        UploadApprovalDialogComponent,
        UploadHistoryDialogComponent,
        EmployeeDynamicStatusChangeDialogComponent,
        EmployeeQrCodeDialogComponent,
        EmployeeReviewDialogComponent,
        RfiFormManageComponent,
        RFIFormsSelectionDialogComponent,
        EmployeeManageComponent,
        StatusSummaryComponent,
        HrFormsComponent,
        ItemManageComponent,
        OverviewComponent,
        RfiFormsComponent,
        ItemsComponent,
        EmployeeDownloadHistoryComponent,
        TimeOffRequestComponent,
        AvailabilityComponent,
        CreateEmployeeComponent,
        EditEmployeeComponent,
        EmployeeHeaderComponent,
        EmploymentMappingComponent,
        EmployeeAddressPopupComponent,
        EmployeeNotesComponent,
        CreateTimeOffDialogComponent
    ],
    imports: [
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule,
        EmployeeRoutingModule,
        QRCodeModule,
        SharedPipeModule
    ],
    providers: [
        EmployeeDataResolver
    ]
})
export class EmployeeModule { }
