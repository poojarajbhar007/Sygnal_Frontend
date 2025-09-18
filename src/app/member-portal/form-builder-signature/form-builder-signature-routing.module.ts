import { Routes, RouterModule } from '@angular/router';
import { NgModule } from '@angular/core';
import { KendoModule } from '../../../shared/modules/kendo-module';
import { TranslateModule } from '@ngx-translate/core';
import { FormBuilderSignatureViewComponent } from './view/form-builder-signature-view.component';
import { FormBuilderSignatureComponent } from './form-builder-signature.component';
import { FormBuilderSignatureLandingComponent } from './landing/form-builder-signature-landing.component';
import { FormBuilderSignatureLandingDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';

const routes: Routes = [
    {
        path: '',
        component: FormBuilderSignatureComponent,
        children: [
            { path: '', redirectTo: 'form-builder-signature-landing', pathMatch: 'full' },
            {
                path: 'form-builder-signature-landing', component: FormBuilderSignatureLandingComponent , resolve: { referenceData: FormBuilderSignatureLandingDataResolver }
            },
            {
                path: 'form-builder-signature-view/:formHeaderAnswerId/:formHeaderId/:userId', component: FormBuilderSignatureViewComponent
            }
        ]

    }
];

@NgModule({
    imports: [RouterModule.forChild(routes), KendoModule, TranslateModule],
    exports: [RouterModule]
})

export class FormBuilderSignatureRoutingModule { }