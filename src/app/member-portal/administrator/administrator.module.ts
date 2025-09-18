import { NgModule } from '@angular/core';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { CalendarDataResolver, CalendarLandingDataResolver, DebtorDataResolver, SubsidiaryTimeZoneDataResolver, SupplierDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { AdministratorRoutingModule } from './administrator-routing.module';
import { CalendarEventManageComponent } from './calendar-event/calendar-event-manage/calendar-event-manage.component';
import { CalendarEventComponent } from './calendar-event/calendar-event.component';
import { DebtorCreateComponent } from './debtor/create/debtor-create.component';
import { DebtorLandingComponent } from './debtor/debtor-landing.component';
import { EmployeeProfilePictureApprovalDialogComponent } from './employee-profile-picture/employee-profile-picture-approval-dialog/employee-profile-picture-approval-dialog.component';
import { EmployeeProfilePictureHistoryComponent } from './employee-profile-picture/employee-profile-picture-history.component';
import { CreateSubsidiaryComponent } from './subsidiary/create-subsidiary/create-subsidiary.component';
import { EmailSMSAlertLandingComponent } from './subsidiary/email-sms-alert/email-sms-alert-landing/email-sms-alert-landing.component';
import { EmailSMSUsersDialogComponent } from './subsidiary/email-sms-alert/email-sms-users-dialog/email-sms-users-dialog.component';
import { SubsidiaryManageComponent } from './subsidiary/subsidiary-manage.component';
import { SupplierListComponent } from './supplier/supplier-list/supplier-list.component';
import { SupplierManageComponent } from './supplier/supplier-manage/supplier-manage.component';
import { VendorCreateComponent } from './vendor/create/vendor-create.component';
import { VendorLandingComponent } from './vendor/vendor-landing.component';

@NgModule({
    declarations: [
        CreateSubsidiaryComponent,
        EmailSMSUsersDialogComponent,
        DebtorCreateComponent,
        EmployeeProfilePictureHistoryComponent,
        EmployeeProfilePictureApprovalDialogComponent,
        CalendarEventComponent,
        CalendarEventManageComponent,
        DebtorLandingComponent,
        SubsidiaryManageComponent,
        EmailSMSAlertLandingComponent,
        SupplierListComponent,
        SupplierManageComponent,
        VendorLandingComponent,
        VendorCreateComponent
    ],
    imports: [
        AdministratorRoutingModule,
        GenericSharedModule,
        SharedPipeModule,
        SharedCustomComponentsModule,
        CustomComponentsModule,
    ],
    providers: [
        CalendarDataResolver,
        CalendarLandingDataResolver,
        DebtorDataResolver,
        SubsidiaryTimeZoneDataResolver,
        SupplierDataResolver
    ],
    // entryComponents: [ConfirmationDialogComponent]
})
export class AdministratorModule { }
