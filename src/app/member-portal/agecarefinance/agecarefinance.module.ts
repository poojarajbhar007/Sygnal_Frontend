import { NgModule } from '@angular/core';
import { AgecarefinanceRoutingModule } from './agecarefinance-routing.module';
import { AgecarefinanceComponent } from './agecarefinance.component';
import { AgecarefinanceLandingComponent } from './landing/agecarefinance-landing.component';
//import { AgecarefinanceManageComponent } from './manage/agecarefinance-manage.component';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { AgecareUploadFileDialogComponent } from './agecare-upload-file-dialog/agecare-upload-file-dialog.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';

@NgModule({
    declarations: [
        AgecarefinanceLandingComponent,
        AgecarefinanceComponent,
        AgecareUploadFileDialogComponent
    ],
    imports: [
        AgecarefinanceRoutingModule,
        GenericSharedModule,
        CustomComponentsModule,
        SharedPipeModule
    ]
})
export class AgecarefinanceModule { }
