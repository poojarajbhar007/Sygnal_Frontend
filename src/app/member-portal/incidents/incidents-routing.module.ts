import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { IncidentDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { IncidentSecondaryFormCreateComponent } from './incident-forms-create/incidents-secondary-form-create.component';
import { IncidentSecondaryFormLandingComponent } from './incident-forms-landing/incidents-secondary-form-landing.component';
import { IncidentsCreateComponent } from './incidents-create/incidents-create.component';
import { IncidentsLandingComponent } from './incidents-landing/incidents-landing.component';
import { IncidentsComponent } from './incidents.component';

const incidentsRoutes: Routes =
    [
        {
            path: '',
            component: IncidentsComponent,
            children: [
                {
                    path: '',
                    component: IncidentsComponent,
                    children: [
                        {
                            path: '',
                            component: IncidentsLandingComponent,
                            canActivateChild: [NgxPermissionsGuard],
                            data: {
                                permissions: {
                                    only: [PermissionList.IncidentList, PermissionList.IncidentAdd],
                                    redirectTo: 'auth/login'
                                }
                            }
                        },
                        {
                            path: 'add',
                            component: IncidentsCreateComponent,
                            canActivateChild: [NgxPermissionsGuard],
                            resolve: { referenceData: IncidentDataResolver },
                            data: {
                                permissions: {
                                    only: [PermissionList.IncidentAdd],
                                    redirectTo: 'auth/login'
                                }
                            }
                        },
                        {
                            path: 'secondary-forms',
                            component: IncidentSecondaryFormLandingComponent,
                            canActivateChild: [NgxPermissionsGuard],
                            data: {
                                permissions: {
                                    only: [PermissionList.IncidentAdd],
                                    redirectTo: 'auth/login'
                                }
                            }
                        },
                        {
                            path: 'secondary-forms/add',
                            component: IncidentSecondaryFormCreateComponent,
                            canActivateChild: [NgxPermissionsGuard],
                            data: {
                                permissions: {
                                    only: [PermissionList.IncidentAdd],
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
    imports: [RouterModule.forChild(incidentsRoutes), KendoModule],
    exports: [RouterModule]
})
export class IncidentsRoutingModule { }