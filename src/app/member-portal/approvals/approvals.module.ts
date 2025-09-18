import { NgModule } from '@angular/core';
import { ApprovalsRoutingModule } from './approvals-routing.module';
import { ExpenseApprovalDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { ApprovalsComponent } from './approvals.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { ExpensesApprovalLandingComponent } from './expenses-approval-landing/expenses-approval-landing.component';
import { ExpensesApprovalDetailComponent } from './expenses-approval-detail/expenses-approval-detail.component';

@NgModule({
    declarations: [
        ApprovalsComponent,
        ExpensesApprovalLandingComponent,
        ExpensesApprovalDetailComponent,
    ],
    imports: [
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule,
        SharedPipeModule,
        ApprovalsRoutingModule
    ],
    providers: [
        ExpenseApprovalDataResolver
    ]
})
export class ApprovalsModule { }
