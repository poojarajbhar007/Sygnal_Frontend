import { NgModule } from '@angular/core';
import { AuthRoutingModule } from './auth-routing.module';
import { UserNamePasswordFlowComponent } from './unpw-flow/login-unpw.component';
import { GenericSharedModule } from '../../shared/modules/shared-module';
import { MultiTenantLoginComponent } from './multi-tenant-login/multi-tenant-login.component';
import { ResetPasswordComponent } from './reset-password/reset-password.component';
import { AuthComponent } from './auth.component';
import { LoginOTPComponent } from './login-otp/login-otp.component';
import { PasswordComponent } from '../auth/password/password.component';
import { CommonAuthComponent } from './common-auth/common-auth.component';
import { MfaSetUpComponent } from './mfa/mfa-set-up/mfa-set-up.component';
import { MfaIntroComponent } from './mfa/mfa-intro/mfa-intro.component';
import { MfaAuthAppSetUpComponent } from './mfa/mfa-auth-app-set-up/mfa-auth-app-set-up.component';
import { MfaBackupComponent } from './mfa/mfa-backup/mfa-backup.component';
import { MfaSetUpCompleteComponent } from './mfa/mfa-set-up-complete/mfa-set-up-complete.component';
import { MfaAuthComponent } from './mfa/mfa-auth/mfa-auth.component';
import { QRCodeModule } from 'angularx-qrcode';
import { MfaValidateComponent } from './mfa/mfa-validate/mfa-validate.component';
import { MfaBackupVerifyComponent } from './mfa/mfa-backup-verify/mfa-backup-verify.component';
@NgModule({
    declarations: [
        UserNamePasswordFlowComponent,
        MultiTenantLoginComponent,
        ResetPasswordComponent,
        AuthComponent,
        LoginOTPComponent,
        PasswordComponent,
        CommonAuthComponent,
        MfaSetUpComponent,
        MfaIntroComponent,
        MfaAuthAppSetUpComponent,
        MfaBackupComponent,
        MfaSetUpCompleteComponent,
        MfaAuthComponent,
        MfaValidateComponent,
        MfaBackupVerifyComponent,
    ],
  imports: [
      GenericSharedModule,
      AuthRoutingModule,
      QRCodeModule
    ],
    exports: [
        MfaSetUpComponent,
        MfaIntroComponent,
        MfaAuthAppSetUpComponent,
        MfaBackupComponent,
        MfaSetUpCompleteComponent,
        MfaAuthComponent,
        MfaValidateComponent,
        MfaBackupVerifyComponent]
})
export class AuthModule { 
}
