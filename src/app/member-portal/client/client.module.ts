import { NgModule } from '@angular/core';
import { DynamicMaxDatePickerDirective } from 'src/shared/services/directives/DynamicMaxDatePickerDirective';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { AgreementInformationResolver, ClientDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { FormBuilderModule } from '../form-builder/form-builder.module';
import { SettingsModule } from '../settings/settings.module';
import { ClientRoutingModule } from './client-routing.module';
import { ClientComponent } from './client.component';
import { ClientLandingComponent } from './landing/client-landing.component';
import { AssignEmployeeDialogComponent } from './manage/assign-employee-dialog/assign-employee-dialog.component';
import { ClientAdressAddDialogComponent } from './manage/client-address/add-dialog/client-address-add-dialog.component';
import { ClientAdressLandingComponent } from './manage/client-address/landing/client-address-landing.component';
import { ClientAdjustmentsCreateDialogComponent } from './manage/client-adjustments/client-adjustments-create-dialog/client-adjustments-create-dialog.component';
import { ClientAdjustmentsLandingComponent } from './manage/client-adjustments/client-adjustments-landing/client-adjustments-landing.component';
import { ClientAgreementLandingComponent } from './manage/client-agreements/client-agreement-landing/client-agreement-landing.component';
import { CreateAgreementComponent } from './manage/client-agreements/create-agreement/create-agreement.component';
import { CreateDigitalAgreementComponent } from './manage/client-agreements/create-digital-agreement/create-digital-agreement.component';
import { ClientAgedCareFormComponent } from './manage/client-create-and-edit/client-aged-care-form/client-aged-care-form.component';
import { ClientCreateAndEditComponent } from './manage/client-create-and-edit/client-create-and-edit.component';
import { ClientIcareFormComponent } from './manage/client-create-and-edit/client-icare-form/client-icare-form.component';
import { ClientNdisFormComponent } from './manage/client-create-and-edit/client-ndis-form/client-ndis-form.component';
import { ClientPrivateFormComponent } from './manage/client-create-and-edit/client-private-form/client-private-form.component';
import { ClientSearchDialogComponent } from './manage/client-debtor/client-search-dialog/client-search-dialog.component';
import { ClientDebtorLandingComponent } from './manage/client-debtor/landing/client-debtor-landing.component';
import { ClientExpenseLandingComponent } from './manage/client-expenses/client-expense-landing/client-expense-landing.component';
import { ClientExpenseManageDialogComponent } from './manage/client-expenses/models/client-expense-manage-dialog/client-expense-manage-dialog.component';
import { ClientFilesAddDialogComponent } from './manage/client-files/add-dialog/client-files-add-dialog.component';
import { ClientFilesLandingComponent } from './manage/client-files/landing/client-files-landing.component';
import { ClientHeaderComponent } from './manage/client-header/client-header.component';
import { ClientManageComponent } from './manage/client-manage.component';
import { ClientNotesComponent } from './manage/client-notes/client-notes.component';
import { ClientOverviewComponent } from './manage/client-overview/client-overview.component';
import { AddClientAlertDialogComponent } from './manage/client-settings/add-client-alert-dialog/add-client-alert-dialog.component';
import { AddDialogComponent } from './manage/client-settings/add-dialog/add-dialog.component';
import { AddStaffDialogComponent } from './manage/client-settings/add-staff-dialog/add-staff-dialog.component';
import { ClientAlertDetailDialogComponent } from './manage/client-settings/client-alert-detail-dialog/client-alert-detail-dialog.component';
import { ClientAlertsLandingComponent } from './manage/client-settings/client-alerts-landing/client-alerts-landing.component';
import { ClientSettingsComponent } from './manage/client-settings/landing/client-settings.component';
import { RestrictedStaffLandingComponent } from './manage/client-settings/restricted-staff-landing/restricted-staff-landing.component';
import { ClientStatementsCreateComponent } from './manage/client-statements/client-statements-create/client-statements-create.component';
import { ClientStatementsLandingComponent } from './manage/client-statements/client-statements-landing/client-statements-landing.component';
import { ClientOffBoardingDialogComponent } from './manage/client-off-boarding-dialog/client-off-boarding-dialog.component';
import { ClientDocumentsComponent } from './manage/client-documents/client-documents.component';
import { ClientDocumentsCreateComponent } from './manage/client-documents-create/client-documents-create.component';
import { ClientShiftsComponent } from './manage/client-shifts/client-shifts.component';

@NgModule({
    declarations: [
        ClientLandingComponent,
        AssignEmployeeDialogComponent,
        ClientManageComponent,
        ClientComponent,
        ClientNotesComponent,
        ClientShiftsComponent,
        ClientComponent,
        ClientSearchDialogComponent,
        ClientAdressLandingComponent,
        ClientAdressAddDialogComponent,
        ClientFilesLandingComponent,
        ClientFilesAddDialogComponent,
        ClientExpenseManageDialogComponent,
        ClientExpenseLandingComponent,
        ClientAdjustmentsLandingComponent,
        ClientStatementsLandingComponent,
        ClientStatementsCreateComponent,
        ClientCreateAndEditComponent,
        ClientAgedCareFormComponent,
        ClientNdisFormComponent,
        ClientIcareFormComponent,
        ClientPrivateFormComponent,
        ClientHeaderComponent,
        ClientAdjustmentsCreateDialogComponent,
        ClientOverviewComponent,
        ClientDebtorLandingComponent,
        CreateAgreementComponent,
        ClientAgreementLandingComponent,
        CreateDigitalAgreementComponent,
        ClientSettingsComponent,
        AddDialogComponent,
        AddStaffDialogComponent,
        DynamicMaxDatePickerDirective,
        RestrictedStaffLandingComponent,
        ClientAlertsLandingComponent,
        AddClientAlertDialogComponent,
        ClientAlertDetailDialogComponent
    ],
    imports: [
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule,
        SharedPipeModule,
        ClientRoutingModule,
        FormBuilderModule,
        SettingsModule,
        ClientOffBoardingDialogComponent,
        ClientDocumentsComponent,
        ClientDocumentsCreateComponent
    ],
    exports: [ClientDebtorLandingComponent],
    providers: [
        ClientDataResolver,
        AgreementInformationResolver
    ]
})
export class ClientModule { }
