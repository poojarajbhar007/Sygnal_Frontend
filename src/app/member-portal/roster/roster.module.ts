import { NgModule } from '@angular/core';
import { MatBadgeModule } from "@angular/material/badge";
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { ClientAmendmentRequestComponent } from './client-amendment-request/client-amendment-request.component';
import { DebtorAddDialogComponent } from './components/debtor-add-dialog/debtor-add-dialog.component';
import { LineItemAddDialogComponent } from './components/line-item-add-dialog/line-item-add-dialog.component';
import { ResourceExpenseAttachmentAddDialogComponent } from './resource-amendment-request/resource-amendment-request-dialog/resource-amendment-request-attachement-dialog.component';
import { ResourceAmendmentRequestComponent } from './resource-amendment-request/resource-amendment-request.component';
import { ResourceAmendmentDestinationDialogComponent } from './resource-amendment-request/resourse-amendment-requet-destination-dialog/resourse-amendment-requet-destination-dialog.component';
import { ReviewApprovalComponent } from './review-approval/review-approval.component';
import { ShiftInformationDialogComponent } from './review-approval/shift-information-dialog/shift-information-dialog.component';
import { RsoterRoutingModule } from './roster-routing.module';
import { ItemSelectionLabellingPipe } from './roster-view/base-components/scheduler/item-selection-labelling.pipe';
import { RosterDragEventDialogComponent } from './roster-view/base-components/scheduler/roster-drag-event-dialog/roster-drag-event-dialog.component';
import { RosterUserAssignmentDialogComponent } from './roster-view/base-components/scheduler/roster-user-assignment-dialog/roster-user-assignment-dialog.component';
import { EditRosterviewClientService } from './roster-view/base-components/scheduler/roster-view-edit.service';
import { SchedulerBaseComponent } from './roster-view/base-components/scheduler/scheduler-base.component';
import { ShiftClientLocationDialogComponent } from './roster-view/base-components/scheduler/shift-client-location-dialog/shift-client-location-dialog.component';
import { ShiftPublishConfirmationDialogComponent } from './roster-view/base-components/scheduler/shift-publish-confirmation-dialog/shift-publish-confirmation-dialog.component';
import { ShiftRecurrenceDialogComponent } from './roster-view/base-components/scheduler/shift-recurrence-dialog/shift-recurrence-dialog.component';
import { ShiftRecurrenceEditConfirmationDialogComponent } from './roster-view/base-components/scheduler/shift-recurrence-edit-confirmation-dailog/shift-recurrence-edit-confirmation-dailog.component';
import { ShiftRecurrenceRemoveConfirmationDialogComponent } from './roster-view/base-components/scheduler/shift-recurrence-remove-confirmation-dialog/shift-recurrence-remove-confirmation-dialog.component';
import { ShiftSplitDialogComponent } from './roster-view/base-components/scheduler/shift-split-dialog/shift-split-dialog.component';
import { RosterViewBusinessPartnerComponent } from './roster-view/roster-view-by-business-partner/roster-view-business-partner.component';
import { RosterViewClientComponent } from './roster-view/roster-view-by-client/roster-view-client.component';
import { RosterViewByResourceComponent } from './roster-view/roster-view-by-resource/roster-view-resource.component';
import { RosterComponent } from './roster.component';
import { ShifHtmlFormDialogComponent } from './roster-view/base-components/scheduler/shift-htmlform-dialog/shift-htmlform-dialog.component';
import { ClientAdjustmentDialogComponent } from './shift-adjustment/components/client-adjustment-dialog/client-adjustment-dialog.component';
import { ResourceAdjustmentDialogComponent } from './shift-adjustment/components/resource-adjustment-dialog/resource-adjustment-dialog.component';
import { ShiftAdjustmentBreakdownViewComponent } from './shift-adjustment/components/shift-breakdown-view/shift-breakdown-view.component';
import { ShiftAdjustmentComponent } from './shift-adjustment/shift-adjustment-creation/shift-adjustment.component';
import { ShiftAdjustmentLatestViewComponent } from './shift-adjustment/shift-adjustment-latest-view/shift-adjustment-latest-view.component';
import { ShiftAdjustmentLogComponent } from './shift-adjustment/shift-adjustment-log/shift-adjustment-log.component';
import { ShiftAdjustmentOriginalViewComponent } from './shift-adjustment/shift-adjustment-original-view/shift-adjustment-original-view.component';
import { BillingDataResolver, RosterViewDataResolver } from '../../../shared/services/global/reference-data/reference-data-resolver.service';
import { ShiftDuplicationConfirmationDialogComponent } from './components/shift-duplication-confirmation-dialog/shift-duplication-confirmation-dialog.component';
import { RosterAddAddressComponent } from './roster-view/base-components/scheduler/roster-add-address/roster-add-address.component';
import { RosterAddLineItemComponent } from './roster-view/base-components/scheduler/roster-add-line-item/roster-add-line-item.component';
import { RosterCreateShiftComponent } from './roster-view/base-components/scheduler/roster-create-shift/roster-create-shift.component';
import { ReviewApprovalDetailComponent } from './review-approval/review-approval-detail/review-approval-detail.component';
import { RosterShiftNotesComponent } from './roster-view/base-components/scheduler/roster-shift-notes/roster-shift-notes.component';
import { SharedCustomComponentsModule } from '../components/shared-custom-components.module';
import { CancelShiftDialogComponent } from './review-approval/review-approval-detail/cancel-shift-dialog/cancel-shift-dialog.component';
import { EventTimelineComponent } from './roster-view/base-components/scheduler/event-timeline/event-timeline.component';

@NgModule({

    declarations: [
        RosterViewBusinessPartnerComponent,
        RosterViewClientComponent,
        RosterViewByResourceComponent,
        RosterComponent,
        SchedulerBaseComponent,
        ItemSelectionLabellingPipe,
        RosterUserAssignmentDialogComponent,
        RosterDragEventDialogComponent,
        ReviewApprovalComponent,
        ShiftPublishConfirmationDialogComponent,
        ResourceAmendmentRequestComponent,
        ClientAmendmentRequestComponent,
        LineItemAddDialogComponent,
        ShiftSplitDialogComponent,
        DebtorAddDialogComponent,
        ResourceExpenseAttachmentAddDialogComponent,
        ShiftRecurrenceDialogComponent,
        ShiftRecurrenceEditConfirmationDialogComponent,
        ShiftRecurrenceRemoveConfirmationDialogComponent,
        ShiftInformationDialogComponent,
        ShiftRecurrenceEditConfirmationDialogComponent,
        ShiftClientLocationDialogComponent,
        ShifHtmlFormDialogComponent,
        ShiftClientLocationDialogComponent,
        ShiftAdjustmentComponent,
        ShiftAdjustmentLogComponent,
        ClientAdjustmentDialogComponent,
        ResourceAdjustmentDialogComponent,
        ShiftAdjustmentLatestViewComponent,
        ShiftAdjustmentOriginalViewComponent,
        ShiftAdjustmentBreakdownViewComponent,
        ResourceAmendmentDestinationDialogComponent,
        ShiftDuplicationConfirmationDialogComponent,
        RosterAddAddressComponent,
        RosterAddLineItemComponent,
        RosterCreateShiftComponent,
        ReviewApprovalDetailComponent,
        RosterShiftNotesComponent,
        CancelShiftDialogComponent
    ],
    imports: [
        GenericSharedModule,
        CustomComponentsModule,
        RsoterRoutingModule,
        SharedPipeModule,
        SharedCustomComponentsModule,
        MatBadgeModule,
        EventTimelineComponent
    ],
    providers: [
        EditRosterviewClientService,
        BillingDataResolver,
        RosterViewDataResolver
    ]
})
export class RosterModule { }