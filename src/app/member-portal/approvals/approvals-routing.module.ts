import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { ClientDataResolver, ExpenseApprovalDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { ApprovalsComponent } from './approvals.component';
import { ExpensesApprovalDetailComponent } from './expenses-approval-detail/expenses-approval-detail.component';
import { ExpensesApprovalLandingComponent } from './expenses-approval-landing/expenses-approval-landing.component';

const routes: Routes = [
    {
        path: '',
        component: ApprovalsComponent,
        children: [
            {
                path: 'expenses-approval-landing',
                component: ExpensesApprovalLandingComponent,
                resolve: { referenceData: ExpenseApprovalDataResolver },
                canActivateChild: [NgxPermissionsGuard]
            },
            {
                path: 'expenses-approval-detail',
                component: ExpensesApprovalDetailComponent,
                canActivateChild: [NgxPermissionsGuard]
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})

export class ApprovalsRoutingModule { }