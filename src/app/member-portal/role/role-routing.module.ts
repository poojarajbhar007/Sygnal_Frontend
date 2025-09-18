import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { RoleLandingComponent } from './landing/role-landing.component';
import { RoleManageComponent } from './manage/role-manage.component';
import { RoleComponent } from './role.component';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { NgxPermissionsGuard } from 'ngx-permissions';

const routes: Routes = [
    { 
        path:'',
        component: RoleComponent,
        children:[
            {
                path: '', component: RoleLandingComponent,
                canActivateChild: [NgxPermissionsGuard],
                data: {
                    permissions: {
                        only: [PermissionList.RlView, PermissionList.RlEdit, PermissionList.RLAdd],
                        redirectTo: 'auth/login'
                    }
                }
            },
            {
                path: 'add', component: RoleManageComponent,
                canActivateChild: [NgxPermissionsGuard],
                data: {
                    permissions: {
                        only: [PermissionList.RLAdd, PermissionList.RlEdit],
                        redirectTo: 'auth/login'
                    }
                }
            }
        ]   
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
  })

  export class RoleRoutingModule { }