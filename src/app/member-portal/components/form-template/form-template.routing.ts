import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { KendoModule } from '../../../../shared/modules/kendo-module';
import { FormTemplateDataResolver } from '../../../../shared/services/global/reference-data/reference-data-resolver.service';
import { FormViewTemplateViewerComponent } from '../form-view/form-view-template-viewer/form-view-template-viewer.component';
import { FormTemplateCreateComponent } from './create/form-template-create.component';
import { FormTemplateComponent } from './form-template.component';
import { FormTemplateLandingComponent } from './landing/form-template-landing.component';


const routes: Routes = [
    {
        path: '',
        component: FormTemplateComponent,
        children: [
            { path: '', redirectTo: 'form-template-landing', pathMatch: 'full' },
            {
                path: 'form-template-create', component: FormTemplateCreateComponent, resolve: { referenceData: FormTemplateDataResolver },
            },
            {
                path: 'form-template-landing', component: FormTemplateLandingComponent
            },
            {
                path: 'form-template-view', component: FormViewTemplateViewerComponent
            }
        ]

    }
];

@NgModule({
    imports: [RouterModule.forChild(routes), KendoModule, TranslateModule],
    exports: [RouterModule]
})

export class FormTemplateRoutingModule { }