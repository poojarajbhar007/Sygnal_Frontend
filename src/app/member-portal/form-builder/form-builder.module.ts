import { NgModule } from '@angular/core';
import { FormBuilderRoutingModule } from './form-builder-routing.module';
import { FormBuilderLandingDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { FormBuilderComponent } from './form-builder.component';
import { FormBuilderCreateComponent } from './create/form-builder-create.component';
import { FormBuilderLandingComponent } from './landing/form-builder-landing.component';
import { FormCreateComponent } from './form-create/form-create.component';
import { FormAddSectionRolesDialogComponent } from './form-create/form-add-section-roles-dialog/form-add-section-roles-dialog.component';
import { FormItemSearchDialogComponent } from './form-create/form-item-search-dialog/form-item-search-dialog.component';
import { FormReferenceFieldsDialogComponent } from './form-create/form-refernce-fields-dialog/form-refernce-fields-dialog.component';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';

@NgModule({
    declarations: [
        FormBuilderComponent,
        FormBuilderCreateComponent,
        FormBuilderLandingComponent,
        FormAddSectionRolesDialogComponent,
        FormItemSearchDialogComponent,
        FormReferenceFieldsDialogComponent,
        FormCreateComponent
    ],
    imports: [
        GenericSharedModule,
        FormBuilderRoutingModule,
        CustomComponentsModule,
        SharedPipeModule,
        SharedCustomComponentsModule
    ],
    providers: [
        FormBuilderLandingDataResolver
    ],
    exports: [FormCreateComponent]
})
export class FormBuilderModule { }

