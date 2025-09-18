import { NgModule } from '@angular/core';
import { RouterModule, Routes } from "@angular/router";
import { NgxPermissionsGuard } from 'ngx-permissions';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { PlacementDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { PlacementCreateComponent } from './placement-create/placement-create.component';
import { PlacementLandingComponent } from './placement-landing/placement-landing.component';
import { PlacementComponent } from './placement.component';

const placementRoutes: Routes = [
    {
        path: '',
        component: PlacementComponent,
        children: [
            {
                path: '',
                component: PlacementComponent,
                children: [
                    {
                        path: '',
                        component: PlacementLandingComponent,
                        canActivateChild: [NgxPermissionsGuard],
                        resolve: { referenceData: PlacementDataResolver },
                        data: {
                            permissions: {
                                only: [PermissionList.PlacementCopy, PermissionList.PlacementView, PermissionList.PlacementCreate],
                                redirectTo: 'auth/login'
                            }
                        }
                    },
                    {
                        path: 'create',
                        component: PlacementCreateComponent,
                        canActivateChild: [NgxPermissionsGuard],   
                        resolve: { referenceData: PlacementDataResolver },
                        data: {
                            permissions: {
                                only: [PermissionList.PlacementCopy, PermissionList.PlacementView, PermissionList.PlacementCreate],
                                redirectTo: 'auth/login'
                            }
                        }
                    }
                ]
            }
        ]
    }
];

@NgModule({
    imports: [RouterModule.forChild(placementRoutes), KendoModule],
    exports: [RouterModule]
})

export class PlacementRoutingModule { }