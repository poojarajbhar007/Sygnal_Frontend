import { NgModule } from '@angular/core';
import { TranslateModule } from '@ngx-translate/core';
import { FormTemplateRoutingModule } from './form-template.routing';
import { FormTemplateDataResolver } from '../../../../shared/services/global/reference-data/reference-data-resolver.service';
import { FormTemplateViewLandingComponent } from './view-landing/form-template-view-landing';
import { FormTemplateCreateComponent } from './create/form-template-create.component';
import { FormTemplateLandingComponent } from './landing/form-template-landing.component';
import { FormTemplateComponent } from './form-template.component';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedCustomComponentsModule } from '../shared-custom-components.module';
import { EditorDropDownDirective } from './editor-components/editor-drop-down.component';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';

@NgModule({
    declarations: [
        FormTemplateViewLandingComponent,
        FormTemplateCreateComponent,
        FormTemplateLandingComponent,
        FormTemplateComponent,
        EditorDropDownDirective
    ],
    imports: [
        GenericSharedModule,
        SharedCustomComponentsModule,
        TranslateModule,
        FormTemplateRoutingModule,
        SharedPipeModule
    ],
    exports: [],
    providers: [FormTemplateDataResolver]
})
export class FormTemplateModule { }

