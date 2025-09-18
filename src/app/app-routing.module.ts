import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { ResetPasswordComponent } from './auth/reset-password/reset-password.component';

const routes: Routes = [
    {
        path: 'dashboard',
        loadChildren: () => import('./member-portal/dashboard.module').then(m => m.DashboardModule)
    },
    {
        path: 'admin',
        loadChildren: () => import('./admin-portal/admin-portal.module').then(m => m.AdminPortalModule)
    },
    {
        path: 'auth',
        loadChildren: () => import('./auth/auth.module').then(m => m.AuthModule)
    },
    {
        path: '',
        redirectTo: 'public/home',
        pathMatch: 'full'
    },
    {
        path: 'public',
        loadChildren: () => import('./public-portal/public-portal.module').then(m => m.PublicPortalModule)
    }
];

@NgModule({
    imports: [RouterModule.forRoot(routes), TranslateModule],
    exports: [RouterModule]
})
export class AppRoutingModule { }
