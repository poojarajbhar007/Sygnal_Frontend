import { NgModule } from '@angular/core';
import { AdminPortalRoutingModule } from './admin-portal-routing.module';
import { DashboardComponent } from './dashboard/dashboard.component';
import { AdminPortalComponent } from './admin-portal.component';
import { GenericSharedModule } from '../../shared/modules/shared-module';
import { SharedPipeModule } from '../../shared/pipe/shared-pipes.module';



@NgModule({
    declarations: [
        DashboardComponent,
        AdminPortalComponent
    ],
    imports: [
        AdminPortalRoutingModule,
        GenericSharedModule,
        SharedPipeModule
    ]
})
export class AdminPortalModule { }
