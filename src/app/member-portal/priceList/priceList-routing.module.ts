import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { PriceListComponent } from './priceList.component';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { LineItemLandingComponent } from './line-items/line-item-landing/line-item-landing.component';
import { AgedCareCreateDataResolver, LineItemCreateDataResolver, IcareCreateDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { AgedCareLandingComponent } from './age-care/age-care-landing/age-care-landing.component';
import { NDISPriceListUploadHistoryComponent } from './ndis-price-list-upload-history/ndis-price-list-upload-history.component';
import { IcareLandingComponent } from './icare/icare-landing/icare-landing.component';
import { SubsdyManagementLandingComponent } from './subsidy-management/subsdy-management-landing/subsdy-management-landing.component'
import { PrivateLandingComponent } from './private/private-landing/private-landing.component';

const priceListroutes: Routes = [
    {
        path: '',
        component: PriceListComponent,
        children: [
            {
                path: 'line-items/:type',
                component: PriceListComponent,
                children: [
                    {
                        path: '',
                        resolve: { referenceData: LineItemCreateDataResolver },
                        component: LineItemLandingComponent,
                        canActivateChild: [NgxPermissionsGuard],
                        data: {
                            permissions: {
                                only: [PermissionList.LineItemView, PermissionList.LineItemCreate],
                                redirectTo: 'auth/login'
                            }
                        }
                    }
                ]
            },
            {
                path: 'aged-care/:type',
                component: PriceListComponent,
                children: [
                    {
                        path: '',
                        resolve: { referenceData: AgedCareCreateDataResolver },
                        component: AgedCareLandingComponent,
                        canActivateChild: [NgxPermissionsGuard],
                        data: {
                            permissions: {
                                only: [PermissionList.ItemView, PermissionList.ItemCreate],
                                redirectTo: 'auth/login'
                            }
                        }
                    }
                ]
            },
            {
                path: 'private/:type',
                component: PriceListComponent,
                children: [
                    {
                        path: '',
                        resolve: { referenceData: AgedCareCreateDataResolver },
                        component: PrivateLandingComponent,
                        canActivateChild: [NgxPermissionsGuard],
                        data: {
                            permissions: {
                                only: [PermissionList.ItemView, PermissionList.ItemCreate],
                                redirectTo: 'auth/login'
                            }
                        }
                    }
                ]
            },
            {
                path: 'ndis-price-list-upload-history',
                component: NDISPriceListUploadHistoryComponent,
                //canActivateChild: [NgxPermissionsGuard],
                //data: {
                //    permissions: {
                //        only: [PermissionList.ItemView, PermissionList.ItemCreate],
                //        redirectTo: 'auth/login'
                //    }
                //}
            },
            {
                path: 'subsidy-management',
                component:SubsdyManagementLandingComponent,
                canActivateChild: [NgxPermissionsGuard],
                data: {
                    permissions: {
                        only: [PermissionList.ViewSubsidyManagement],
                        redirectTo: 'auth/login'
                    }
                }
            },
            {
                path: 'icare/:type',
                component: PriceListComponent,
                children: [
                    {
                        path: '',
                        resolve: { referenceData: IcareCreateDataResolver },
                        component: IcareLandingComponent,
                        canActivateChild: [NgxPermissionsGuard],
                        data: {
                            permissions: {
                                only: [PermissionList.ItemView, PermissionList.ItemCreate],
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
    imports: [RouterModule.forChild(priceListroutes), KendoModule],
    exports: [RouterModule]
})

export class PriceListRoutingModule { }