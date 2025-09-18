import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { LandingComponent } from './landing/landing.component';
import { HomeComponent } from './home/home.component';
import { TermsOfUseComponent } from './terms-of-use/terms-of-use.component';
import { PrivacyPolicyComponent } from './privacy-policy/privacy-policy.component';
import { IntegrationServicesComponent } from './solutions/integrations-services/integration-services.component';
import { ContactUsComponent } from './contactus/contactus.component';
import { SuccessContactUsComponent } from './contactus/successpage/successcontactus.component';
import { EmployeeComponent } from './employee/employee.component';
import { ClientManagementComponent } from './client-management/client-management.component';
import { QualityAndComplianceComponent } from './quality-and-compliance/quality-and-compliance.component';
import { RosteringTimeSheetingComponent } from './rostering-time-sheeting/rostering-time-sheeting.component';
import { BillingInvoicingComponent } from './billing-invoicing/billing-invoicing.component';
import { PayrollComponent } from './payroll/payroll.component'

const loginRouts: Routes =
    [
        {
            path: '',
            component: LandingComponent,
            children: [
                {
                    path: 'home',
                    component: HomeComponent
                },
                {
                    path: 'contactus',
                    component: ContactUsComponent
                },
                {
                    path: 'successcontactus',
                    component: SuccessContactUsComponent
                },
                {
                    path: 'terms-of-use',
                    component: TermsOfUseComponent
                },
                {
                    path: 'privacy-policy',
                    component: PrivacyPolicyComponent
                },
                {
                    path: 'billing-invoicing', 
                    component: BillingInvoicingComponent
                },
                {
                    path: 'client-management', 
                    component: ClientManagementComponent
                },
                {
                    path: 'payroll', 
                    component: PayrollComponent
                },
                {
                    path: 'quality-and-compliance', 
                    component: QualityAndComplianceComponent
                },
                {
                    path: 'rostering-time-sheeting', 
                    component: RosteringTimeSheetingComponent
                },
                {
                    path: 'solutions',
                    children: [
                        {
                            path: 'integration-services',
                            component: IntegrationServicesComponent
                        }
                    ]
                },
                {
                    path: 'employee/:eid/:tid',
                    component: EmployeeComponent,

                },
            ]
        }
    ];

@NgModule({
    imports: [RouterModule.forChild(loginRouts)],
    exports: [RouterModule]
})
export class PublicPortalRoutingModule { }

