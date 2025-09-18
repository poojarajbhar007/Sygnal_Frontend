import { Component } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { CustomValidators } from '../../../../shared/services/validators/custom-validators';
import { FormHeaderAnswerAddress } from '../models/form-header-answer-address';
import { FormHeaderViewSectionItemComponent } from '../models/form-header-section-item-component-details';
import { FormHeaderViewSectionComponent } from '../models/form-header-view-section-component';
import { ItemCustomFieldDetailsComponent } from '../models/item-custom-field-details';
import { ItemCustomFieldOptionDetailsComponent } from '../models/item-custom-field-option-details';
import { ItemSecondaryDetailsComponent } from '../models/item-secondary-details';
import { ItemSecondaryTertiaryDetailsComponent } from '../models/item-secondary-tertiary-details';

@Component({ template: '' })

export class FormViewBase {

    constructor(public fb: UntypedFormBuilder) { }

    newSectionComponentFormGroup(component: FormHeaderViewSectionComponent): UntypedFormGroup {
        return this.fb.group({
            [component.formHeaderSectionComponentId]: (component.isMandotory && component.formComponentId !== 13 && component.formComponentId !== 11) ? new UntypedFormControl('', Validators.required) : new UntypedFormControl(''),
            formComponentId: component.formComponentId,
            formHeaderSectionId: component.formHeaderSectionId,
            formHeaderSectionComponentId: component.formHeaderSectionComponentId,
            displayName: component.displayName,
            displayOrder: component.displayOrder,
            isMandotory: component.isMandotory,
            isReferrd: component.isReferrd,
            isBranching: component.isBranching,
            formStaticReferenceAnswer: component.formStaticReferenceAnswer,
            dynamicReferenceHeaderSectionComponentId: component.dynamicReferenceHeaderSectionComponentId,
            formStaticReferenceComponentsId: component.formStaticReferenceComponentsId,
            referenceUserId: component.referenceUserId, //(inputParams !== undefined && inputParams) ? (inputParams['referenceId'] ? inputParams['referenceId'] : 0) : 0,
            formHeaderViewAnswerDetails: new UntypedFormControl(component.formHeaderViewAnswerDetails),
            formHeaderViewSectionComponentOption: new UntypedFormControl(component.formHeaderViewSectionComponentOption),
            formHeaderViewSectionComponentAttachment: new UntypedFormControl(component.formHeaderViewSectionComponentAttachment),
            branchingSectionComponents: new UntypedFormControl(component.branchingSectionComponents),
            parentFormHeaderSectionComponentId: component.parentFormHeaderSectionComponentId,
            parentFormHeaderSectionComponentOptionId: component.parentFormHeaderSectionComponentOptionId,
            formComponentBranchingNodeTypeId: component.formComponentBranchingNodeTypeId,
            parentFormComponentBranchingNodeTypeId: component.parentFormComponentBranchingNodeTypeId,
            formHeaderViewAnswerGridDetails: new UntypedFormControl(component.formHeaderViewAnswerGridDetails),
            formHeaderViewAnswerAttachmentDetails: new UntypedFormControl(component.formHeaderViewAnswerAttachmentDetails),
            isHaveEndForm: component.isHaveEndForm,
            isVisible: true,
            isShowLoader: true,
            isSignatureView: component.isSignatureView,
            isSigned: component.isSigned,
            isEnabled: component.isEnabled,
            formHeaderAnswerAddress: (component.formComponentId === 11) ? this.newSectionComponentAddressFormGroup(component.formHeaderAnswerAddress, component) : null,
            formHeaderAnswerArray: this.fb.array([]),
            formHeaderAnswerItemDetails: (component.referencedItemDetails && component.referencedItemDetails.length > 0) ? this.newSectionComponentItemFormGroup(component.referencedItemDetails[0], component) : null,
            formHeaderAnswerItemCustomFieldDetails: (component.referencedItemDetails && component.referencedItemDetails[0]?.customFieldDetails) ? this.newItemCustomFieldDetails(component.referencedItemDetails[0]?.customFieldDetails, component) : null,
            formHeaderAnswerItemSecondaryDetails: (component.referencedItemDetails && component.referencedItemDetails[0]?.secondaryDetails) ? this.newItemSecondaryDetails(component.referencedItemDetails[0]?.secondaryDetails, component) : null,
        });
    }

    newSectionComponentAddressFormGroup(addressDetails: FormHeaderAnswerAddress, component: FormHeaderViewSectionComponent): UntypedFormArray {
        const address = addressDetails ? (addressDetails[0] ? addressDetails[0] : '') : '';
        const addressFormGroup = this.fb.group({
            address: [{ value: address.address, disabled: true }],
            postalCode: address ? [{ value: address.postalCode, disabled: true }] : [{ value: null, disabled: true }],
            state: address ? [{ value: address.state, disabled: true }] : [{ value: '', disabled: true }],
            vicinity: address ? [{ value: address.vicinity, disabled: true }] : [{ value: '', disabled: true }],
            sublocality: '',
            country: '',
            longitude: null,
            latitude: null,
            street: '',
            locality: ''
        });
        if (component.isMandotory)
            addressFormGroup.setValidators([CustomValidators.disabledFieldValidator]);

        return this.fb.array([addressFormGroup])
    }

    newSectionComponentItemFormGroup(referencedItem: FormHeaderViewSectionItemComponent, component: FormHeaderViewSectionComponent): UntypedFormArray {
        return this.fb.array([this.fb.group({
            id: 0,
            itemTypeId: referencedItem.itemTypeId,
            itemTypeName: referencedItem.itemTypeName,
            itemName: referencedItem.itemName,
            issuedDateRequired: referencedItem.issuedDateRequired,
            expirationDateRequired: referencedItem.expirationDateRequired,
            customFieldsNotRequired: referencedItem.customFieldsNotRequired,
            secondariesNotRequired: referencedItem.secondariesNotRequired,
            uploadEvidenceNotRequired: referencedItem.uploadEvidenceNotRequired,
            issuedDate: (component.isMandotory && referencedItem.issuedDateRequired) ? new UntypedFormControl(referencedItem.issuedDate, Validators.required) : new UntypedFormControl(referencedItem.issuedDate),
            expirationDate: (component.isMandotory && referencedItem.expirationDateRequired) ? new UntypedFormControl(referencedItem.expirationDate, Validators.required) : new UntypedFormControl(referencedItem.expirationDate),
            formHeaderAnswerId: 0,
            formHeaderSectionComponentId: component.formHeaderSectionComponentId,
            referencedItemId: referencedItem.id,
            isEvidenceNotRequired: referencedItem.uploadEvidenceNotRequired
        })]);
    }

    newItemCustomFieldDetails(customFields: ItemCustomFieldDetailsComponent[], component: FormHeaderViewSectionComponent): UntypedFormArray {
        const customFieldArray = this.fb.array([]);
        customFields.forEach(customField => {
            customFieldArray.push(
                this.fb.group({
                    id: 0,
                    fieldName: customField.fieldName,
                    customFieldTypeId: customField.customFieldTypeId,
                    customFieldOptions: (customField.customFieldOptions && customField.customFieldOptions.length > 0) ? this.newItemCustomFieldOptionDetails(customField.customFieldOptions) : null,
                    itemCustomFieldOptionId: (component.isMandotory && customField.customFieldTypeId == 2) ? new UntypedFormControl(customField.itemCustomFieldsOptionId, Validators.required) : new UntypedFormControl(customField.itemCustomFieldsOptionId),
                    itemCustomFieldId: customField.id,
                    formHeaderAnswerId: 0,
                    itemCustomFieldTextValue: (component.isMandotory && customField.customFieldTypeId == 1) ? new UntypedFormControl(customField.itemCustomFieldTextValue, Validators.required) : new UntypedFormControl(customField.itemCustomFieldTextValue),
                    formHeaderSectionComponentId: component.formHeaderSectionComponentId
                })
            );
        });

        return customFieldArray;
    }

    newItemCustomFieldOptionDetails(customFieldOptions: ItemCustomFieldOptionDetailsComponent[]): UntypedFormArray {
        const customFieldOptionArray = this.fb.array([]);
        customFieldOptions.forEach(customField => {
            customFieldOptionArray.push(
                this.fb.group({
                    id: customField.id,
                    optionName: customField.optionName
                })
            );
        });

        return customFieldOptionArray;
    }

    newItemSecondaryDetails(secondaryDetails: ItemSecondaryDetailsComponent[], component: FormHeaderViewSectionComponent): UntypedFormArray {
        const secondaryDetailsArray = this.fb.array([]);
        secondaryDetails.forEach(secondary => {
            secondaryDetailsArray.push(
                this.fb.group({
                    id: 0,
                    fieldName: secondary.fieldName,
                    tertiaries: (secondary.tertiaries && secondary.tertiaries.length > 0) ? this.newItemSecondaryTertiaryDetails(secondary.tertiaries) : null,
                    itemSecondaryFieldId: secondary.id,
                    itemSecondaryFieldTertiaryId: null,
                    formHeaderAnswerId: 0,
                    isSelected: secondary.isSelected,
                    formHeaderSectionComponentId: component.formHeaderSectionComponentId
                })
            );
        });

        return secondaryDetailsArray;
    }

    newItemSecondaryTertiaryDetails(tertiaryDetails: ItemSecondaryTertiaryDetailsComponent[]): UntypedFormArray {
        const tertiaryDetailsArray = this.fb.array([]);
        tertiaryDetails.forEach(tertiary => {
            tertiaryDetailsArray.push(
                this.fb.group({
                    id: tertiary.id,
                    fieldName: tertiary.fieldName,
                    isSelected: tertiary.isSelected
                })
            );
        });

        return tertiaryDetailsArray;
    }

    checkDuplicate(sectionFormGroup: UntypedFormGroup, formHeaderSectionComponentId: number) {
        const parent = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        let isDupliate = false;
        parent.controls.some(function (fg) { if (fg.get('isVisible').value === true && Number(fg.get('formHeaderSectionComponentId').value) === formHeaderSectionComponentId) { isDupliate = true; return isDupliate; } });
        return isDupliate;
    }

    getIndex(sectionFormGroup: UntypedFormGroup, displayOrder: number): number {
        const parent = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        let index = 0;
        parent.controls.some(function (fg, i) { if (Number(fg.get('displayOrder').value) > displayOrder) { index = i; return index; } index++; });
        return index;
    }

}