import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { NgxPermissionsGuard } from 'ngx-permissions';
import { BillingDataResolver, RosterViewDataResolver, ShiftScheduledResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { PermissionList } from '../../../shared/models/PermissionList.model';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { ClientAmendmentRequestComponent } from './client-amendment-request/client-amendment-request.component';
import { ResourceAmendmentRequestComponent } from './resource-amendment-request/resource-amendment-request.component';
import { ReviewApprovalComponent } from './review-approval/review-approval.component';
import { RosterViewBusinessPartnerComponent } from './roster-view/roster-view-by-business-partner/roster-view-business-partner.component';
import { RosterViewClientComponent } from './roster-view/roster-view-by-client/roster-view-client.component';
import { RosterViewByResourceComponent } from './roster-view/roster-view-by-resource/roster-view-resource.component';
import { RosterComponent } from './roster.component';
import { ShiftAdjustmentComponent } from './shift-adjustment/shift-adjustment-creation/shift-adjustment.component';
import { ShiftAdjustmentLatestViewComponent } from './shift-adjustment/shift-adjustment-latest-view/shift-adjustment-latest-view.component';
import { ShiftAdjustmentLogComponent } from './shift-adjustment/shift-adjustment-log/shift-adjustment-log.component';
import { ShiftAdjustmentOriginalViewComponent } from './shift-adjustment/shift-adjustment-original-view/shift-adjustment-original-view.component';
import { ReviewApprovalDetailComponent } from './review-approval/review-approval-detail/review-approval-detail.component';
const rosterRoutes: Routes =
    [
        {
            path: '',
            component: RosterComponent,
            children: [
                {
                    path: 'roster-view-by-resource',
                    component: RosterViewByResourceComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    resolve: { referenceData: RosterViewDataResolver },
                    data: {
                        permissions: {
                            only: [PermissionList.ViewShiftsAsMemberOfSubsidiaries, PermissionList.ViewShiftsAsShiftManager, PermissionList.ViewAllShifts, PermissionList.ShiftCreateEdit, PermissionList.RosterViewByResourceView],
                            redirectTo: 'auth/login'
                        }
                    }
                },
                // {
                //     path: 'roster-download-history',
                //     component: RosterDownloadHistoryComponent,
                //     canActivateChild: [NgxPermissionsGuard],
                //     data: {
            
                //     }
                // },
                {
                    path: 'roster-view-by-client',
                    component: RosterViewClientComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {
                        permissions: {
                            only: [PermissionList.RosterViewByClientView],
                            redirectTo: 'auth/login'
                        }
                    }
                },
                {
                    path: 'roster-view-by-business-partner',
                    component: RosterViewBusinessPartnerComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {
                        permissions: {
                            only: [PermissionList.RosterViewByBusinessPartnerView],
                            redirectTo: 'auth/login'
                        }
                    }
                },
                {
                    path: 'roster-review-approval',
                    component: ReviewApprovalComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {

                    }
                },
                {
                    path: 'roster-review-detail/:id',
                    component: ReviewApprovalDetailComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    resolve: { referenceData: RosterViewDataResolver },
                    data: {

                    }
                },
                {
                    path: 'resource-amendment-request/:amendmentRequestId/:eventScheduleResourceId/:clientTypeId',
                    component: ResourceAmendmentRequestComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {

                    }
                },
                {
                    path: 'client-amendment-request/:amendmentRequestId/:eventScheduleClientId/:clientTypeId',
                    component: ClientAmendmentRequestComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {

                    }
                },
                {
                    path: 'shift-adjustment-log/:shiftId',
                    component: ShiftAdjustmentLogComponent,
                    canActivateChild: [NgxPermissionsGuard]
                },
                {
                    path: 'shift-adjustment/:shiftId/:shiftAdjustmentId',
                    component: ShiftAdjustmentComponent,
                    canActivateChild: [NgxPermissionsGuard],
                    data: {
                        permissions: {
                            only: [PermissionList.CreateAdjustments],
                            redirectTo: 'auth/login'
                        }
                    }
                },
                {
                    path: 'shift-adjustment-original-view/:shiftId/:shiftAdjustmentId',
                    component: ShiftAdjustmentOriginalViewComponent,
                    canActivateChild: [NgxPermissionsGuard]
                },
                {
                    path: 'shift-adjustment-latest-view/:shiftId/:shiftAdjustmentId',
                    component: ShiftAdjustmentLatestViewComponent,
                    canActivateChild: [NgxPermissionsGuard]
                }
            ]
        }
    ];


@NgModule({
    imports: [RouterModule.forChild(rosterRoutes), KendoModule],
    exports: [RouterModule]
})
export class RsoterRoutingModule { }
