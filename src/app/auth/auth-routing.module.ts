import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { AuthComponent } from './auth.component';
import { LoginOTPComponent } from './login-otp/login-otp.component';
import { MultiTenantLoginComponent } from './multi-tenant-login/multi-tenant-login.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { UserNamePasswordFlowComponent } from './unpw-flow/login-unpw.component';
import { AuthGuard } from 'src/shared/services/gaurds/auth-guard';
import { PasswordComponent } from './password/password.component';
import { MfaSetUpComponent } from './mfa/mfa-set-up/mfa-set-up.component';
import { MfaSetUpCompleteComponent } from './mfa/mfa-set-up-complete/mfa-set-up-complete.component';
import { MfaValidateComponent } from './mfa/mfa-validate/mfa-validate.component';

const routes: Routes = [
    {
        path: "",
        component: AuthComponent,
        children: [
            {
                path: 'company-login',
                component: MultiTenantLoginComponent,
                canActivate: [AuthGuard]
            },
            {
                path: '',
                component: UserNamePasswordFlowComponent
            },
            {
                path: 'login',
                component: UserNamePasswordFlowComponent
            },
            {
                path: 'resetPassword',
                component: ResetPasswordComponent
            },
            {
                path: 'password/:uniqueId',
                component: PasswordComponent
            },
            {
                path: 'login-otp',
                component: LoginOTPComponent,
                canActivate: [AuthGuard]
            },
            {
                path: 'mfa-setup',
                component : MfaSetUpComponent,
                canActivate: [AuthGuard]
            },
            {
                path: 'mfa-validation',
                component : MfaValidateComponent,
                canActivate: [AuthGuard]
            },
            {
                path: 'mfa-complete',
                component : MfaSetUpCompleteComponent,
                canActivate: [AuthGuard]
            }

        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})
export class AuthRoutingModule { }
