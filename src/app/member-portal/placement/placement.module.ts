import { NgModule } from '@angular/core';
import { PlacementRoutingModule } from './palcement-routing.module';
import { PlacementDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { AddCandidatesDialogComponent } from './add-candidates-dialog/add-candidates-dialog.component';
import { AddItemsDialogComponent } from './add-items-dialog/add-items-dialog.component';
import { AddDocumentTypeDialogComponent } from './add-documenttype-dialog/add-documenttype-dialog.component';
import { PlacementCreateComponent } from './placement-create/placement-create.component';
import { PlacementLandingComponent } from './placement-landing/placement-landing.component';
import { PlacementComponent } from './placement.component';

@NgModule({
    declarations: [
        AddCandidatesDialogComponent,
        AddItemsDialogComponent,
        AddDocumentTypeDialogComponent,
        PlacementCreateComponent,
        PlacementLandingComponent,
        PlacementComponent
    ],
    imports: [
        PlacementRoutingModule,
        GenericSharedModule,
        CustomComponentsModule,
        SharedCustomComponentsModule

    ],
    providers: [
        PlacementDataResolver
    ]
})
export class PlacementModule { }
