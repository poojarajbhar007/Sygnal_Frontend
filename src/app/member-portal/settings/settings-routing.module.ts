import { NgModule } from "@angular/core";
import { Routes, RouterModule } from "@angular/router";
import { KendoModule } from "../../../shared/modules/kendo-module";
import {
  CalendarDataResolver,
  CalendarLandingDataResolver,
  CdcDataResolver,
  DynamicStatusCreateDataResolver,
  LineItemCreateDataResolver,
  RegistrationGroupDataResolver,
  DebtorDataResolver,
  SubsidiaryTimeZoneDataResolver,
  CompanyConfigurationDataResolver,
} from "../../../shared/services/global/reference-data/reference-data-resolver.service";
import { SettingsComponent } from "./settings.component";
import { NgxPermissionsGuard } from "ngx-permissions";
import { PermissionList } from "../../../shared/models/PermissionList.model";
import { ItemBuilderCreateComponent } from "./item-builder/item-builder-create/item-builder-create.component";
import { ItemBuilderLandingComponent } from "./item-builder/item-builder-landing/item-builder-landing.component";
import { ItemTypeLandingComponent } from "./item-type/item-type-landing/item-type-landing.component";
import { ItemTypeCreateComponent } from "./item-type/item-type-create/item-type-create.component";
import { ClientTypeLandingComponent } from "./client-type/client-type-landing/client-type-landing.component";
import { ClientTypeCreateComponent } from "./client-type/client-type-create/client-type-create.component";
import { IncidentTypeLandingComponent } from "./incident-type/incident-type-landing/incident-type-landing.component";
import { IncidentTypeCreateComponent } from "./incident-type/incident-type-create/incident-type-create.component";
import { DynamicStatusLandingComponent } from "./dynamic-status/dynamic-status-landing/dynamic-status-landing.component";
import { DynamicStatusCreateComponent } from "./dynamic-status/dynamic-status-create/dynamic-status-create.component";
import { UserGroupLandingComponent } from "./dynamic-status/user-groups/user-groups-landing/user-groups-landing.component";
import { UserGroupCreateComponent } from "./dynamic-status/user-groups/user-groups-create/user-groups-create.component";
import { StatusSequenceSortComponent } from "./dynamic-status/dynamic-status-create/status-sequence-sort/status-sequence-sort.component";
import { CdcPriceListsComponent } from "./cdc-price-lists/cdc-price-lists.component";
import { CompanyConfigurationCreateComponent } from "./company-configuration/company-configuration-create/company-configuration-create.component";
import { RegistrationGroupComponent } from "./registration-group/registration-group.component";
import { RegistrationGroupManageComponent } from "./registration-group/registration-group-manage/registration-group-manage.component";
import { DynamicStatusTypeComponent } from "./dynamic-status/dynamic-status-type/dynamic-status-type.component";
import { CustomLevelsLandingComponent } from "./custom-levels/custom-levels-landing/custom-levels-landing.component";
import { CustomLevelsCreateComponent } from "./custom-levels/custom-levels-create/custom-levels-create.component";
import { CustomFlagsLandingComponent } from "./custom-flags/custom-flags-landing/custom-flags-landing.component";
import { CustomFlagsCreateComponent } from "./custom-flags/custom-flags-manage/custom-flags-manage.component";

const settingsRouts: Routes = [
{
   path: 'registration-group',
   resolve: { referenceData: RegistrationGroupDataResolver },
   component: RegistrationGroupComponent,
},
{
  path: 'item-builder',
  component: ItemBuilderLandingComponent,
},
{
  path: 'item-type',
  component: ItemTypeLandingComponent,
},
{
  path: 'client-type',
  component: ClientTypeLandingComponent,
 
},
{
  path: 'dynamic-status',
  component: DynamicStatusTypeComponent,
},
{
  path: 'company-configuration',
  component: CompanyConfigurationCreateComponent,
  resolve: { referenceData: CompanyConfigurationDataResolver },
},
{
  path: 'custom-levels',
  component: CustomLevelsLandingComponent,
},
{
  path: 'custom-flags',
  component: CustomFlagsLandingComponent,
}
  // {
  //   path: '',
  //   component: SettingsComponent,
  //   children: [
  //     {
  //       path: 'item-builder',
  //       component: ItemBuilderLandingComponent,
  //       children: [
  //         {
  //           path: '',
  //           component: ItemBuilderLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ItemView, PermissionList.ItemCreate],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: 'add',
  //           component: ItemBuilderCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ItemCreate],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: 'item-type',
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: '',
  //           component: ItemTypeLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.ItemTypeView,
  //                 PermissionList.ItemTypeCreate,
  //               ],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: 'add',
  //           component: ItemTypeCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ItemTypeCreate],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: 'client-type',
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: '',
  //           component: ClientTypeLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.ClientTypeView,
  //                 PermissionList.ClientTypeCreate,
  //               ],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: 'add',
  //           component: ClientTypeCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ClientTypeCreate],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //       ],
  //     },

  //     {
  //       path: 'incident-type',
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: '',
  //           component: IncidentTypeLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.ItemTypeView,
  //                 PermissionList.ItemTypeCreate,
  //               ],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: 'add',
  //           component: IncidentTypeCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ItemTypeCreate],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: 'dynamic-status',
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: '',
  //           component: DynamicStatusTypeComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.DynamicStatusView,
  //                 PermissionList.DynamicStatusCreate,
  //                 PermissionList.DynamicStatusEdit,
  //               ],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: 'status',
  //           component: DynamicStatusLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.DynamicStatusView,
  //                 PermissionList.DynamicStatusCreate,
  //                 PermissionList.DynamicStatusEdit,
  //               ],
  //               redirectTo: 'auth/login',
  //             },
  //           },
  //         },
  //         {
  //           path: "add",
  //           component: DynamicStatusCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           resolve: { referenceData: DynamicStatusCreateDataResolver },
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.DynamicStatusCreate,
  //                 PermissionList.DynamicStatusEdit,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //         {
  //           path: "update-sequence",
  //           component: StatusSequenceSortComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.DynamicStatusCreate,
  //                 PermissionList.DynamicStatusEdit,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: "user-groups",
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: "",
  //           component: UserGroupLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.UserGroupView,
  //                 PermissionList.UserGroupCreate,
  //                 PermissionList.UserGroupEdit,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //         {
  //           path: "add",
  //           component: UserGroupCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.UserGroupCreate,
  //                 PermissionList.UserGroupEdit,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: "company-configuration",
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: "",
  //           component: CompanyConfigurationCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.CompanyConfiguration],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: "cdc-price-lists",
  //       component: CdcPriceListsComponent,
  //       resolve: { referenceData: CdcDataResolver },
  //     },
  //     {
  //       path: "registration-group",
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: "",
  //           component: RegistrationGroupComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.RegistrationGroupView],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //         {
  //           path: "manage",
  //           component: RegistrationGroupManageComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           resolve: { referenceData: RegistrationGroupDataResolver },
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.RegistrationGroupCreate,
  //                 PermissionList.RegistrationGroupEdit,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },
  //     {
  //       path: "custom-levels",
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: "",
  //           component: CustomLevelsLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ViewCustomLevels],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //         {
  //           path: "manage",
  //           component: CustomLevelsCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.CreateCustomLevels],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },

  //     {
  //       path: "custom-flags",
  //       component: SettingsComponent,
  //       children: [
  //         {
  //           path: "",
  //           component: CustomFlagsLandingComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [
  //                 PermissionList.ClientTypeView,
  //                 PermissionList.ClientTypeCreate,
  //               ],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //         {
  //           path: "add",
  //           component: CustomFlagsCreateComponent,
  //           canActivateChild: [NgxPermissionsGuard],
  //           data: {
  //             permissions: {
  //               only: [PermissionList.ClientTypeCreate],
  //               redirectTo: "auth/login",
  //             },
  //           },
  //         },
  //       ],
  //     },
  //   ],
  // },
];

@NgModule({
  imports: [RouterModule.forChild(settingsRouts), KendoModule],
  exports: [RouterModule],
})
export class SettingsRoutingModule {}
