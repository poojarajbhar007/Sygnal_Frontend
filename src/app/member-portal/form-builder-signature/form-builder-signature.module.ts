import { NgModule } from '@angular/core';
import { FormBuilderSignatureRoutingModule } from './form-builder-signature-routing.module';
import { FormBuilderSignatureLandingDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { FormBuilderSignatureComponent } from './form-builder-signature.component';
import { FormBuilderSignatureLandingComponent } from './landing/form-builder-signature-landing.component';
import { FormBuilderSignatureViewComponent } from './view/form-builder-signature-view.component';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { CustomComponentsModule } from 'src/shared/components/custom-components.module';

@NgModule({
    declarations: [
        FormBuilderSignatureLandingComponent, 
        FormBuilderSignatureComponent,
        FormBuilderSignatureViewComponent
    ],
    imports: [
        GenericSharedModule,
        SharedCustomComponentsModule,
        CustomComponentsModule,
        FormBuilderSignatureRoutingModule
    ],
    providers: [FormBuilderSignatureLandingDataResolver ]
})
export class FormBuilderSignatureModule { }

