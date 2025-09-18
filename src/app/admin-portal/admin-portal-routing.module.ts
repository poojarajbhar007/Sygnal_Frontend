import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminPortalComponent } from './admin-portal.component';
import { AdminAuthGuard } from 'src/shared/services/gaurds/admin-auth-guard';
import { DashboardComponent } from './dashboard/dashboard.component';

const routes: Routes = [
  {
      path: "",
      component: AdminPortalComponent,
      canActivate: [AdminAuthGuard],
      children: [
          { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
          {
            path: 'dashboard',
            component: DashboardComponent
          }          
      ]
  }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class AdminPortalRoutingModule { }
