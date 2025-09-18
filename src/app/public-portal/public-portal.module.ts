import { NgModule } from '@angular/core';
import { PublicPortalRoutingModule } from './public-portal-routing.module';
import { AccountInformationResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';import { TermsOfUseComponent } from './terms-of-use/terms-of-use.component';
import { IntegrationServicesComponent } from './solutions/integrations-services/integration-services.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { LandingComponent } from './landing/landing.component';
import { HomeComponent } from './home/home.component';
import { GenericSharedModule } from '../../shared/modules/shared-module';
import { EmployeeComponent } from './employee/employee.component';
import { ContactUsComponent } from './contactus/contactus.component';
import { SuccessContactUsComponent } from './contactus/successpage/successcontactus.component';
import { PublicPortalComponent } from './public-portal.component';;
import { ClientManagementComponent } from './client-management/client-management.component';
import { QualityAndComplianceComponent } from './quality-and-compliance/quality-and-compliance.component';
import { RosteringTimeSheetingComponent } from './rostering-time-sheeting/rostering-time-sheeting.component';
import { BillingInvoicingComponent } from './billing-invoicing/billing-invoicing.component';
import { PayrollComponent } from './payroll/payroll.component';

@NgModule({
    declarations: [
        TermsOfUseComponent,
        IntegrationServicesComponent,
        PrivacyPolicyComponent,
        LandingComponent,
        HomeComponent,
        EmployeeComponent,
        SuccessContactUsComponent,
        ContactUsComponent,
        PublicPortalComponent,
        ClientManagementComponent,
        QualityAndComplianceComponent ,
        RosteringTimeSheetingComponent ,
        BillingInvoicingComponent ,
        PayrollComponent
    ],
    imports: [
        GenericSharedModule,
        PublicPortalRoutingModule
    ],
    providers:[
        AccountInformationResolver
    ]
})
export class PublicPortalModule { }
