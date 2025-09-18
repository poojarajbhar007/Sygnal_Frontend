import { NgModule } from "@angular/core";
import { UserLandingComponent } from "./landing/user-landing.component";
import { LocalUserDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { UserChangePasswordComponent } from "./changepassword/user-changepassword.component";
import { UserManageComponent } from "./manage/user-manage.component";
import { UserComponent } from "./user.component";
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from "../../../shared/modules/shared-module";
import { UserRoutingModule } from "./user-routing.module";
import { UserProfileComponent } from './user-profile/user-profile.component';
import { SharedPipeModule } from "src/shared/pipe/shared-pipes.module";
import { UserProfileManageComponent } from './user-profile-manage/user-profile-manage.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { AuthModule } from "src/app/auth/auth.module";

@NgModule({
    declarations: [
        UserComponent,
        UserManageComponent,
        UserChangePasswordComponent,
        UserLandingComponent,
        UserProfileComponent,
        UserProfileManageComponent
    ],
    imports: [
        CustomComponentsModule,
        GenericSharedModule,
        UserRoutingModule,
        SharedPipeModule,
        SharedCustomComponentsModule,
        AuthModule
    ],
    providers: [
        LocalUserDataResolver
    ]

})
export class UserModule { }
