import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { AgecarefinanceLandingComponent } from './landing/agecarefinance-landing.component';
//import { AgecarefinanceManageComponent } from './manage/agecarefinance-manage.component';
import { AgecarefinanceComponent } from './agecarefinance.component';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { NgxPermissionsGuard } from 'ngx-permissions';

const routes: Routes = [
    { 
        path:'',
        component: AgecarefinanceComponent,
        children:[
            {
                path: '', component: AgecarefinanceLandingComponent,
                canActivateChild: [NgxPermissionsGuard],
                data: {
                    permissions: {
                        only: [PermissionList.RlView, PermissionList.RlEdit, PermissionList.RLAdd],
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

  export class AgecarefinanceRoutingModule { }