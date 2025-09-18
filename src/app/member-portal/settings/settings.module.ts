import { NgModule } from '@angular/core';
import { SettingsRoutingModule } from './settings-routing.module';
import { AgreementPricingListDataResolver, CdcDataResolver, CompanyConfigurationDataResolver, DynamicStatusCreateDataResolver, LineItemCreateDataResolver, RegistrationGroupDataResolver} from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { SettingsComponent } from './settings.component';
import { ItemBuilderCreateComponent } from './item-builder/item-builder-create/item-builder-create.component';
import { GetItemBuilderGridDisplayValuePipe } from './item-builder/item-builder-create/services/item-builder-grid-display-value.pipe';
import { ItemBuilderLandingComponent } from './item-builder/item-builder-landing/item-builder-landing.component';
import { ItemTypeLandingComponent } from './item-type/item-type-landing/item-type-landing.component';
import { ItemTypeCreateComponent } from './item-type/item-type-create/item-type-create.component';
import { CustomFieldDetailsDialogComponent } from './item-builder/item-builder-create/components/custom-field-details-dialog/custom-field-details-dialog.component';
import { SecondaryDetailsDialogComponent } from './item-builder/item-builder-create/components/secondary-details-dialog/secondary-details-dialog.component';
import { DeletedItemFilterPipe } from './item-builder/item-builder-create/services/delete-item-filter.pipe';
import { ClientTypeLandingComponent } from './client-type/client-type-landing/client-type-landing.component';
import { ClientTypeCreateComponent } from './client-type/client-type-create/client-type-create.component';
import { IncidentTypeLandingComponent } from './incident-type/incident-type-landing/incident-type-landing.component';
import { IncidentTypeCreateComponent } from './incident-type/incident-type-create/incident-type-create.component';
import { DynamicStatusCreateComponent } from './dynamic-status/dynamic-status-create/dynamic-status-create.component';
import { DynamicStatusLandingComponent } from './dynamic-status/dynamic-status-landing/dynamic-status-landing.component';
import { UserGroupCreateComponent } from './dynamic-status/user-groups/user-groups-create/user-groups-create.component';
import { UserGroupLandingComponent } from './dynamic-status/user-groups/user-groups-landing/user-groups-landing.component';
import { UserSearchDialogComponent } from './dynamic-status/user-groups/user-groups-create/user-dialog/user-search-dialog.component';
import { UserGroupSearchDialogComponent } from './dynamic-status/dynamic-status-create/user-group-search-dialog/user-group-search-dialog.component';
import { StatusSequenceSortComponent } from './dynamic-status/dynamic-status-create/status-sequence-sort/status-sequence-sort.component';
import { CdcPriceListsComponent } from './cdc-price-lists/cdc-price-lists.component';
import { SupplierListComponent } from './cdc-price-lists/supplier-list/supplier-list.component';
import { HcpPriceListComponent } from './cdc-price-lists/hcp-price-list/hcp-price-list.component';
import { HcpManageComponent } from './cdc-price-lists/hcp-price-list/hcp-manage/hcp-manage.component';
import { HcpFeeListComponent } from './cdc-price-lists/hcp-price-list/hcp-fee-list/hcp-fee-list.component';
import { HcpFeeManageComponent } from './cdc-price-lists/hcp-price-list/hcp-fee-list/hcp-fee-manage/hcp-fee-manage.component';
import { SupplierManageComponent } from './cdc-price-lists/supplier-list/supplier-manage/supplier-manage.component';
import { ServiceListComponent } from './cdc-price-lists/supplier-list/service-list/service-list.component';
import { ServiceManageComponent } from './cdc-price-lists/supplier-list/service-list/service-manage/service-manage.component';
import { CompanyConfigurationCreateComponent } from './company-configuration/company-configuration-create/company-configuration-create.component';
import { RegistrationGroupComponent } from './registration-group/registration-group.component';
import { RegistrationGroupManageComponent } from './registration-group/registration-group-manage/registration-group-manage.component';
import { DynamicStatusDialogComponent } from './dynamic-status-dialog/dynamic-status-dialog.component';
import { DynamicStatusTypeComponent } from './dynamic-status/dynamic-status-type/dynamic-status-type.component';
import { StatusDeleteDialogComponent } from './dynamic-status/dynamic-status-landing/status-delete-dialog/status-delete-dialog.component';
import { CustomLevelsCreateComponent } from './custom-levels/custom-levels-create/custom-levels-create.component';
import { CustomLevelsLandingComponent } from './custom-levels/custom-levels-landing/custom-levels-landing.component';
import { StatusCommonSearchDialogComponent } from './dynamic-status/dynamic-status-create/status-common-search-dialog/status-common-search-dialog.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { CustomFlagsLandingComponent} from './custom-flags/custom-flags-landing/custom-flags-landing.component';
import { CustomFlagsCreateComponent} from './custom-flags/custom-flags-manage/custom-flags-manage.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { CustomBillingTemplateComponent } from './company-configuration/custom-billing-template/custom-billing-template.component';
import { SetDefaultTemplateComponent } from './company-configuration/custom-billing-template/set-default-template/set-default-template.component';
import { CreateCustomBillingTemplateComponent } from './company-configuration/custom-billing-template/create-custom-billing-template/create-custom-billing-template.component';
import { CompanyConfigurationHeaderComponent } from './company-configuration/company-configuration-header/company-configuration-header.component';


@NgModule({
    declarations: [
        SettingsComponent,
        ItemBuilderCreateComponent,
        GetItemBuilderGridDisplayValuePipe,
        ItemBuilderLandingComponent,
        ItemTypeLandingComponent,
        ItemTypeCreateComponent,
        CustomFieldDetailsDialogComponent,
        SecondaryDetailsDialogComponent,
        DeletedItemFilterPipe,
        ClientTypeLandingComponent,
        ClientTypeCreateComponent,
        IncidentTypeLandingComponent,
        IncidentTypeCreateComponent,
        DynamicStatusCreateComponent,
        DynamicStatusLandingComponent,
        UserGroupCreateComponent,
        UserGroupLandingComponent,
        UserSearchDialogComponent,
        UserGroupSearchDialogComponent,
        StatusSequenceSortComponent,
        HcpPriceListComponent,
        HcpManageComponent,
        SupplierListComponent,
        CdcPriceListsComponent,
        HcpFeeListComponent,
        HcpFeeManageComponent,
        SupplierManageComponent,
        ServiceListComponent,
        ServiceManageComponent,
        CompanyConfigurationCreateComponent,
        RegistrationGroupComponent,
        RegistrationGroupManageComponent,
        DynamicStatusDialogComponent,
        DynamicStatusTypeComponent,
        StatusDeleteDialogComponent,
        CustomLevelsCreateComponent,
        CustomLevelsLandingComponent,
        StatusCommonSearchDialogComponent,
        CustomFlagsLandingComponent,
        CustomFlagsCreateComponent,
        CustomBillingTemplateComponent,
        SetDefaultTemplateComponent,
        CreateCustomBillingTemplateComponent,
        CompanyConfigurationHeaderComponent,
    ],
    imports: [
        GenericSharedModule,
        SettingsRoutingModule,
        CustomComponentsModule,
        SharedPipeModule,
        SharedCustomComponentsModule
    ],
    providers: [
        AgreementPricingListDataResolver,
        CdcDataResolver,
        RegistrationGroupDataResolver,
        LineItemCreateDataResolver,
        DynamicStatusCreateDataResolver,
        CompanyConfigurationDataResolver
    ]
})
export class SettingsModule { }