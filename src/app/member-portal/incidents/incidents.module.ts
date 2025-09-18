import { NgModule } from '@angular/core';
import { IncidentsRoutingModule } from './incidents-routing.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { IncidentDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { IncidentSecondaryFormCreateComponent } from './incident-forms-create/incidents-secondary-form-create.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { IncidentSecondaryFormLandingComponent } from './incident-forms-landing/incidents-secondary-form-landing.component';
import { ChangeStatusDialogComponent } from './incidents-create/change-status-dialog/change-status-dialog.component';
import { IncidentsCreateComponent } from './incidents-create/incidents-create.component';
import { PrimaryFormAddDialogComponent } from './incidents-landing/primary-form-add-dialog/primary-form-add-dialog.component';
import { IncidentsLandingComponent } from './incidents-landing/incidents-landing.component';
import { IncidentsComponent } from './incidents.component';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module'

@NgModule({
    declarations: [
        IncidentSecondaryFormCreateComponent,
        IncidentSecondaryFormLandingComponent,
        ChangeStatusDialogComponent,
        IncidentsCreateComponent,
        PrimaryFormAddDialogComponent,
        IncidentsLandingComponent,
        IncidentsComponent
    ],
    imports: [
        IncidentsRoutingModule,
        GenericSharedModule,
        CustomComponentsModule,
        SharedPipeModule,
        SharedCustomComponentsModule        
    ],
    providers: [
        IncidentDataResolver
    ]
})
export class IncidentsModule { }