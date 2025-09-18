import { NgModule } from '@angular/core';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { AgedCareCreateDataResolver, LineItemCreateDataResolver, IcareCreateDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { AgedCareCreateComponent } from './age-care/age-care-create/age-care-create.component';
import { AgedCareLandingComponent } from './age-care/age-care-landing/age-care-landing.component';
import { LineItemCreateComponent } from './line-items/line-item-create/line-item-create.component';
import { LineItemLandingComponent } from './line-items/line-item-landing/line-item-landing.component';
import { PriceListRoutingModule } from './priceList-routing.module';
import { PriceListComponent } from './priceList.component';
import { NDISPriceListUploadHistoryComponent } from './ndis-price-list-upload-history/ndis-price-list-upload-history.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { IcareManageComponent } from './icare/icare-manage/icare-manage.component'
import { IcareLandingComponent } from './icare/icare-landing/icare-landing.component';
import { SubsdyManagementLandingComponent } from './subsidy-management/subsdy-management-landing/subsdy-management-landing.component'
import { SubsidyRatesEditComponent } from './subsidy-management/subsdy-management-landing/subsidy-rates-edit/subsidy-rates-edit.component';
import { SubsidyFormUpdateComponent } from './subsidy-management/subsdy-management-landing/subsidy-form-update/subsidy-form-update.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { PrivateLandingComponent } from './private/private-landing/private-landing.component';
import { PrivateCreateComponent } from './private/private-create/private-create.component';

@NgModule({
    declarations: [
        LineItemLandingComponent,
        LineItemCreateComponent,
        PriceListComponent,
        AgedCareCreateComponent,
        AgedCareLandingComponent,
        NDISPriceListUploadHistoryComponent,
        IcareManageComponent,
        IcareLandingComponent,
        SubsdyManagementLandingComponent,
        SubsidyRatesEditComponent,
        SubsidyFormUpdateComponent,
        PrivateLandingComponent,
        PrivateCreateComponent
    ],
    imports: [
        GenericSharedModule,
        PriceListRoutingModule,
        CustomComponentsModule,
        SharedPipeModule,
        SharedCustomComponentsModule
    ],
    providers: [
        LineItemCreateDataResolver,
        AgedCareCreateDataResolver,
        IcareCreateDataResolver
    ]
})
export class PriceListModule { }