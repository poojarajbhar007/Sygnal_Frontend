import { NgModule } from '@angular/core';
import { AgreementRoutingModule } from './agreement-routing.module';
import { AgreementFormsRegisterDataResolver, AgreementManageDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { AccountInformationResolver } from 'src/shared/services/global/reference-data/reference-data-resolver.service';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { AgreementFormComponent } from './agreement-form/agreement-form.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { AgreementFormsSelectionDialogComponent } from './agreement-forms-register/agreeement-forms-selection-dialog/agreeement-forms-selection-dialog.component';
import { AgreementFormRegisterComponent } from './agreement-forms-register/agreement-forms-register-list.component';
import { AgreementListComponent } from './agreement-list/agreement-list.component';
import { CdcServicesDialogComponent } from './agreement-manage/cdc/cdc-services-dialog/cdc-services-dialog.component';
import { CdcComponent } from './agreement-manage/cdc/cdc.component';
import { AgreementManageComponent } from './agreement-manage/agreement-manage.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';


@NgModule({
    declarations: [
        AgreementFormComponent,
        AgreementFormsSelectionDialogComponent,
        AgreementFormRegisterComponent,
        AgreementListComponent,
        CdcServicesDialogComponent,
        CdcComponent,
        AgreementManageComponent
    ],
    imports: [
        AgreementRoutingModule,
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule,
        SharedPipeModule
    ],
    providers: [
        AccountInformationResolver,
        AgreementFormsRegisterDataResolver,
        AgreementManageDataResolver
    ]
})
export class AgreementModule { }
