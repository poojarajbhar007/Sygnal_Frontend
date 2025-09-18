import { NgModule } from '@angular/core';
import { DashboardRoutingModule } from './dashboard-routing.module';
import { NgxPermissionsModule } from 'ngx-permissions';
import { CustomComponentsModule } from '../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../shared/modules/shared-module';
import { DashboardComponent } from './dashboard.component';
import { DashBoardLandingComponent } from './landing/landing.component';
import { SharedPipeModule } from '../../shared/pipe/shared-pipes.module';
import { EmployeeItemStatusWiseComponent } from './widgets/employee-item-status-wise/employee-item-status-wise.component';
import { DefaultDashboardComponent } from './landing/DashboardType/default-dashboard/default-dashboard.component';
import { FranchiseeDashboardComponent } from './landing/DashboardType/franchisee-dashboard/franchisee-dashboard.component';
import { FranchiseeRevenueComponent } from './widgets/franchisee-revenue/franchisee-revenue.component';
import { DashboardDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { ExecutiveDashboardComponent } from './landing/DashboardType/executive-dashboard/executive-dashboard.component';
import { StaffReallocationComponent } from './widgets/staff-reallocation/staff-reallocation.component';
import { AdministratorComponent } from './administrator/administrator.component';
import { SharedCustomComponentsModule } from './components/shared-custom-components.module';

@NgModule({
    declarations: [
        DashboardComponent,
        DashBoardLandingComponent,
        EmployeeItemStatusWiseComponent,
        DefaultDashboardComponent,
        FranchiseeDashboardComponent,
        FranchiseeRevenueComponent,
        ExecutiveDashboardComponent,
        StaffReallocationComponent,
        AdministratorComponent
    ],
    imports: [
        DashboardRoutingModule,
        NgxPermissionsModule.forChild(),
        CustomComponentsModule,
        GenericSharedModule,
        SharedPipeModule,
        SharedCustomComponentsModule
    ],
    providers: [
        DashboardDataResolver
    ]
})
export class DashboardModule { }
