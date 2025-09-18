import { NgModule } from '@angular/core';
import { RoleRoutingModule } from './role-routing.module';
import { RoleComponent } from './role.component';
import { RoleLandingComponent } from './landing/role-landing.component';
import { RoleManageComponent } from './manage/role-manage.component';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from "../../../shared/pipe/shared-pipes.module";

@NgModule({
    declarations: [
        RoleLandingComponent,
        RoleManageComponent,
        RoleComponent
    ],
    imports: [
        RoleRoutingModule,
        GenericSharedModule,
        CustomComponentsModule,
        SharedPipeModule
    ]
})
export class RoleModule { }
