import { NgModule } from '@angular/core';
import { Routes, RouterModule } from '@angular/router';
import { KendoModule } from 'src/shared/modules/kendo-module';
import { AgreementManageDataResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { AgreementListComponent } from './agreement-list/agreement-list.component';
import { AgreementManageComponent } from './agreement-manage/agreement-manage.component';

import { AgreementFormRegisterComponent } from './agreement-forms-register/agreement-forms-register-list.component';
import { TranslateModule } from '@ngx-translate/core';
import { AgreementFormComponent } from './agreement-form/agreement-form.component';

const loginRouts: Routes =
    [
        {
            path: 'manage',
            component: AgreementManageComponent,
            resolve: { referenceData: AgreementManageDataResolver }
        },
        {
            path: '',
            component: AgreementListComponent,
        },
        {
            path: 'agreement-forms-register',
            component: AgreementFormRegisterComponent
        },
        {
            path: 'agreement-form/:agreementId/:userId/:formId/:agreementFormId/:formAnswerId/:originalAgreementFormId',
            component: AgreementFormComponent
        }
    ];

@NgModule({
    imports: [RouterModule.forChild(loginRouts), KendoModule, TranslateModule],
    exports: [RouterModule]
})
export class AgreementRoutingModule { }
