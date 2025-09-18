import { Routes, RouterModule } from "@angular/router";
import { NgModule } from "@angular/core";
import { UserLandingComponent } from "./landing/user-landing.component";
import { UserManageComponent } from './manage/user-manage.component';
import { UserComponent } from './user.component';
import { LocalUserDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { UserChangePasswordComponent } from './changepassword/user-changepassword.component';
import { UserProfileComponent } from "./user-profile/user-profile.component";

const routes: Routes = [
    {
        path: '',
        component: UserComponent,
        children: [
            { path: '', redirectTo: 'user-landing', pathMatch: 'full' },
            {
                path: "user-landing",
                resolve: { referenceData: LocalUserDataResolver },
                component: UserLandingComponent
            },
            {
                path: "user-changepassword",
                component: UserChangePasswordComponent
            },
            {
                path: "user-profile",
                component: UserProfileComponent,
                resolve: { referenceData: LocalUserDataResolver },
            },
            {
                path: "user-manage",
                component: UserManageComponent
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(routes)],
    exports: [RouterModule]
})

export class UserRoutingModule { }
