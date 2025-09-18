import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { DashboardComponent } from './dashboard.component';
import { DashBoardLandingComponent } from './landing/landing.component';
import { AuthGuard } from '../../shared/services/gaurds/auth-guard';
import { NgxPermissionsModule } from 'ngx-permissions';
import { DashboardDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';

const routes: Routes = [
    {
        path: '',
        component: DashboardComponent,
        canActivate: [AuthGuard],
        children: [
            { path: '', redirectTo: 'landing', pathMatch: 'full' },
            {
                path: 'role',
                loadChildren: () => import('./role/role.module').then(m => m.RoleModule)
            },
            {
                path: 'user',
                loadChildren: () => import('./user/user.module').then(m => m.UserModule)
            },
            {
                path: 'client',
                loadChildren: () => import('./client/client.module').then(m => m.ClientModule)
            },
            {
                path: 'agreement',
                loadChildren: () => import('./agreement/agreement.module').then(m => m.AgreementModule)
            },
            {
                path: 'landing',
                component: DashBoardLandingComponent,
                resolve: { referenceData: DashboardDataResolver }
            },
            {
                path: 'settings',
                loadChildren: () => import('./settings/settings.module').then(m => m.SettingsModule)
            },
            {
                path: 'administrator',
                loadChildren: () => import('./administrator/administrator.module').then(m => m.AdministratorModule)
            },
            {
                path: 'employee',
                loadChildren: () => import('./employee/employee.module').then(m => m.EmployeeModule)
            },
            {
                path: 'form-builder',
                loadChildren: () => import('./form-builder/form-builder.module').then(m => m.FormBuilderModule)
            },
            {
                path: 'incidents',
                loadChildren: () => import('./incidents/incidents.module').then(m => m.IncidentsModule)
            },
            {
                path: 'placement',
                loadChildren: () => import('./placement/placement.module').then(m => m.PlacementModule)
            },
            {
                path: 'roster',
                loadChildren: () => import('./roster/roster.module').then(m => m.RosterModule)
            },
            {
                path: 'form-builder-signature',
                loadChildren: () => import('./form-builder-signature/form-builder-signature.module').then(m => m.FormBuilderSignatureModule)
            },
            // {
            //     path: 'payroll',
            //     loadChildren: () => import('./payroll/payroll.module').then(m => m.PayrollModule)
            // },
            {
                path: 'priceList',
                loadChildren: () => import('./priceList/priceList.module').then(m => m.PriceListModule)
            },
            {
                path: 'agecarefinance',
                loadChildren: () => import('./agecarefinance/agecarefinance.module').then(m => m.AgecarefinanceModule)
            },
            {
                path: 'report',
                loadChildren: () => import('./report/report.module').then(m => m.ReportModule)
            },
            {
                path: 'approvals',
                loadChildren: () => import('./approvals/approvals.module').then(m => m.ApprovalsModule)
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes), NgxPermissionsModule.forChild()],
    exports: [RouterModule]
})
export class DashboardRoutingModule { }
