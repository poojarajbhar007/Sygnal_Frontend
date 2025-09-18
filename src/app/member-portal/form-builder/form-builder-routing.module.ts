import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { FormBuilderLandingComponent } from './landing/form-builder-landing.component';
import { FormBuilderCreateComponent } from './create/form-builder-create.component';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { TranslateModule } from '@ngx-translate/core';
import { FormBuilderComponent } from './form-builder.component';
import { FormBuilderLandingDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';

const routes: Routes = [
    {
        path: '',
        component: FormBuilderComponent,
        children: [
            {
                path: '',
                redirectTo: 'form-builder-landing',
                pathMatch: 'full'
            },
            {
                path: 'form-builder-landing',
                component: FormBuilderLandingComponent,
                resolve: {
                    referenceData: FormBuilderLandingDataResolver
                }
            },
            {
                path: 'form-builder-create',
                component: FormBuilderCreateComponent
            },
            {
                path: 'form-template',
                loadChildren: () => import('../components/form-template/form-template.module').then(m => m.FormTemplateModule)
            }
        ]

    }
];

@NgModule({
    imports: [RouterModule.forChild(routes), KendoModule, TranslateModule],
    exports: [RouterModule]
})

export class FormBuilderRoutingModule { }