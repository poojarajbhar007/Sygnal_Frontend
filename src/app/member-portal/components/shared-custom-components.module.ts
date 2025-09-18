import { NgModule } from '@angular/core';
import {RouterModule} from '@angular/router';
import { CustomComponentsModule } from '../../../shared/components/custom-components.module';
import { GenericSharedModule } from '../../../shared/modules/shared-module';
import { SharedPipeModule } from '../../../shared/pipe/shared-pipes.module';
import { TextComponent } from './1-text/text.component';
import { GridComponent } from './10-grid/grid.component';
import { AddressSearchDialogComponent } from './11-address/address-search-dialog/address-search-dialog.component';
import { AddressComponent } from './11-address/address.component';
import { FormBuilderAttachmentsComponent } from './12-attachments/attachments.component';
import { ItemComponent } from './13-item/item.component';
import { AgreementSummaryTableComponent } from './14-agreement-summary-table/agreement-summary-table.component';
import { ImageComponent } from './15-image/image.component';
import { BirthDatePickerComponent } from './17-birth-date-picker/birth-date-picker.component';
import { TextAreaComponent } from './2-text-area/text-area.component';
import { DatePickerComponent } from './3-date-picker/date-picker.component';
import { SignaturePadComponent } from './4-signature-pad/signature-pad-form.component';
import { ChoiceSingleSelectionComponent } from './5-choice-single-selection/choice-single-selection.component';
import { ChoiceMultipleSelectionComponent } from './6-choice-multiple-selection/choice-multiple-selection.component';
import { AgreementGeneralDialogComponent } from './agreement-general/agreement-general-dialog/agreement-general-dialog.component';
import { AgreementGeneralComponent } from './agreement-general/agreement-general.component';
import { AgreementPriceListDialogComponent } from './agreement-price-list/agreement-price-list-dialog/agreement-price-list-dialog.component';
import { AgreementPriceListComponent } from './agreement-price-list/agreement-price-list.component';
import { EmergencyContactsSharedComponent } from './emergency-contacts/emergency-contacts.component';
import { FormDynamicFilteringComponent } from './form-dynamic-filtering/form-dynamic-filtering.component';
import { FormListViewComponent } from './form-list-view/form-list-view.component';
import { FormSignatureViewComponent } from './form-signature-view/form-signature-view.component';
import { FormSignatureDialogComponent } from './form-view/form-signature-dialog/form-signature-dialog.component';
import { FormTemplateViewDialogComponent } from './form-view/form-template-view-dialog/form-template-view-dialog.component';
import { FormViewActionsComponent } from './form-view/form-view-action/form-view-action.component';
import { FormViewComponent } from './form-view/form-view.component';
import { SignaturePadSharedComponent } from './signature-pad/signature-pad.component';
import { StatementComponent } from './statement/statement.component';
import { ClientBasicHeaderComponent } from './client-basic-header/client-basic-header.component';
import { CustomMultiSelectComponent } from './18-custom-multiselect/custom-multi-select.component';
import { SeeMoreTextComponent } from './see-more-text/see-more-text.component';
import { ImageCropperComponent } from './image-cropper/image-cropper.component';
import { ImageCropperModule } from 'ngx-image-cropper';
import { FormViewTemplateViewerComponent } from './form-view/form-view-template-viewer/form-view-template-viewer.component';
import { FormTemplateViewComponent } from './form-template/view/form-template-view.component';

@NgModule({
    declarations: [
        GridComponent,
        AddressSearchDialogComponent,
        AddressComponent,
        FormBuilderAttachmentsComponent,
        ItemComponent,
        AgreementSummaryTableComponent,
        ImageComponent,
        BirthDatePickerComponent,
        TextComponent,
        TextAreaComponent,
        DatePickerComponent,
        SignaturePadComponent,
        ChoiceSingleSelectionComponent,
        ChoiceMultipleSelectionComponent,
        AgreementGeneralDialogComponent,
        AgreementGeneralComponent,
        AgreementPriceListDialogComponent,
        AgreementPriceListComponent,
        EmergencyContactsSharedComponent,
        FormListViewComponent,
        FormSignatureViewComponent,
        StatementComponent,
        SignaturePadSharedComponent,
        FormViewComponent,
        FormViewActionsComponent,
        FormSignatureDialogComponent,
        FormTemplateViewDialogComponent,
        FormDynamicFilteringComponent,
        ClientBasicHeaderComponent,
        CustomMultiSelectComponent,
        SeeMoreTextComponent,
        ImageCropperComponent,
        FormViewTemplateViewerComponent,
        FormTemplateViewComponent
    ],
    imports: [
        CustomComponentsModule,
        GenericSharedModule,
        ImageCropperModule,
        SharedPipeModule,
        RouterModule
    ],
    providers: [
        
    ],
    exports: [
        GridComponent,
        AddressSearchDialogComponent,
        AddressComponent,
        FormBuilderAttachmentsComponent,
        ItemComponent,
        AgreementSummaryTableComponent,
        ImageComponent,
        BirthDatePickerComponent,
        TextComponent,
        TextAreaComponent,
        DatePickerComponent,
        SignaturePadComponent,
        ChoiceSingleSelectionComponent,
        ChoiceMultipleSelectionComponent,
        AgreementGeneralDialogComponent,
        AgreementGeneralComponent,
        AgreementPriceListDialogComponent,
        AgreementPriceListComponent,
        EmergencyContactsSharedComponent,
        FormListViewComponent,
        FormSignatureViewComponent,
        StatementComponent,
        SignaturePadSharedComponent,
        FormViewComponent,
        FormViewActionsComponent,
        FormSignatureDialogComponent,
        FormTemplateViewDialogComponent,
        FormDynamicFilteringComponent,
        ClientBasicHeaderComponent,
        CustomMultiSelectComponent,
        SeeMoreTextComponent,
        ImageCropperComponent,
        FormViewTemplateViewerComponent,
        FormTemplateViewComponent
    ]
})
export class SharedCustomComponentsModule { }
