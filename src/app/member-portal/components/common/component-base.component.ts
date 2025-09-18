import { Component } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import * as _lodash from 'lodash';
import { FormViewBase } from './form-view-base.component';

@Component({ template: '' })

export class ComponentBase extends FormViewBase {

    constructor(public fb: UntypedFormBuilder) { super(fb); }

    addBranchingControllers(component: UntypedFormGroup) {

        if (component.get('isHaveEndForm').value) {
            this.hideEndOfFormControllers(component);
        }
        else {
            this.showEndOfFormRemovedControllers(component);
            const branchingComponents = component.get('branchingSectionComponents').value;
            if (branchingComponents.length > 0) {
                const parent = component.parent as UntypedFormArray;
                branchingComponents.forEach(newComponent => {
                    if (!this.checkDuplicate(component, newComponent.formHeaderSectionComponentId)) {
                        /*
                        const formGroup = this.fb.group({
                            [newComponent.formHeaderSectionComponentId]: (newComponent.isMandotory && newComponent.formComponentId !== 13) ? new FormControl('', Validators.required) : new FormControl(''),
                            formComponentId: newComponent.formComponentId,
                            formHeaderSectionComponentId: newComponent.formHeaderSectionComponentId,
                            displayName: newComponent.displayName,
                            displayOrder: newComponent.displayOrder,
                            isMandotory: newComponent.isMandotory,
                            isReferrd: newComponent.isReferrd,
                            isBranching: newComponent.isBranching,
                            formStaticReferenceAnswer: newComponent.formStaticReferenceAnswer,
                            formHeaderViewAnswerDetails: new FormControl(newComponent.formHeaderViewAnswerDetails),
                            formHeaderViewSectionComponentOption: new FormControl(newComponent.formHeaderViewSectionComponentOption),
                            formHeaderViewSectionComponentAttachment: new FormControl(newComponent.formHeaderViewSectionComponentAttachment),
                            branchingSectionComponents: new FormControl(newComponent.branchingSectionComponents),
                            parentFormHeaderSectionComponentId: newComponent.parentFormHeaderSectionComponentId,
                            parentFormHeaderSectionComponentOptionId: newComponent.parentFormHeaderSectionComponentOptionId,
                            formComponentBranchingNodeTypeId: newComponent.formComponentBranchingNodeTypeId,
                            parentFormComponentBranchingNodeTypeId: newComponent.parentFormComponentBranchingNodeTypeId,
                            formHeaderViewAnswerGridDetails: new FormControl(newComponent.formHeaderViewAnswerGridDetails),
                            isHaveEndForm: newComponent.isHaveEndForm,
                            isVisible: true,
                            isShowLoader: true,
                            formHeaderAnswerAddress: (newComponent.formComponentId == 11) ? this.newSectionComponentAddressFormGroup(newComponent.formHeaderAnswerAddress, newComponent) : null,
                            formHeaderAnswerArray: this.fb.array([]),
                            formHeaderAnswerItemDetails: (newComponent.referencedItemDetails && newComponent.referencedItemDetails.length > 0) ? this.newSectionComponentItemFormGroup(newComponent.referencedItemDetails[0], newComponent) : null,
                            formHeaderAnswerItemCustomFieldDetails: (newComponent.referencedItemDetails && newComponent.referencedItemDetails[0]?.customFieldDetails) ? this.newItemCustomFieldDetails(newComponent.referencedItemDetails[0]?.customFieldDetails, newComponent) : null,
                            formHeaderAnswerItemSecondaryDetails: (newComponent.referencedItemDetails && newComponent.referencedItemDetails[0]?.secondaryDetails) ? this.newItemSecondaryDetails(newComponent.referencedItemDetails[0]?.secondaryDetails, newComponent) : null

                        });
                        */
                        const formGroup = this.newSectionComponentFormGroup(newComponent);
                        const index = this.getIndex(component, newComponent.displayOrder);
                        if (parent.disabled) { formGroup.disable(); }
                        parent.insert(index, formGroup);
                    }
                });
            }
        }
    }


    checkDuplicate(component: UntypedFormGroup, formHeaderSectionComponentId: number) {
        const parent = component.parent as UntypedFormArray;
        let isDupliate = false;
        parent.controls.some(function (fg) { if (fg.get('isVisible').value === true && Number(fg.get('formHeaderSectionComponentId').value) === formHeaderSectionComponentId) { isDupliate = true; return isDupliate; } });
        return isDupliate;
    }

    getIndex(component: UntypedFormGroup, displayOrder: number): number {
        const parent = component.parent as UntypedFormArray;
        let index = 0;
        parent.controls.some(function (fg, i) { if (Number(fg.get('displayOrder').value) > displayOrder) { index = i; return index; } index++; });
        return index;
    }

    hideEndOfFormControllers(component: UntypedFormGroup) {
        const parent = component.parent as UntypedFormArray;
        const displayOrder = component.get('displayOrder').value
        parent.controls.forEach((fg) => {
            if (fg.get('displayOrder').value > displayOrder) {
                fg.get('isVisible').setValue(false);
                if (fg.get('isMandotory').value) {
                    const controllerName = fg.get('formHeaderSectionComponentId').value
                    fg.get([controllerName]).clearValidators();
                }
            }
        });
    }

    showEndOfFormRemovedControllers(component: UntypedFormGroup) {
        const parent = component.parent as UntypedFormArray;
        const hiddenFormGroups = _lodash.filter(parent.controls, s => s.get('isVisible').value === false);
        hiddenFormGroups.forEach(fg => {
            fg.get('isVisible').setValue(true);
            if (fg.get('isMandotory').value) {
                const controllerName = fg.get('formHeaderSectionComponentId').value
                fg.get([controllerName]).setValidators(Validators.required);
            }
        })
    }

    removeEndOfFormControllers(component: UntypedFormGroup) {
        const parent = component.parent as UntypedFormArray;
        const displayOrder = component.get('displayOrder').value
        const parentFormGroup = component.parent.parent as UntypedFormGroup;
        const removedFormGroups = [];
        parent.controls.forEach((fg, i) => { if (fg.get('displayOrder').value > displayOrder) { removedFormGroups.push(fg); parent.removeAt(i); } });
        if (removedFormGroups.length > 0) {
            const removedFormGroupController = parentFormGroup.get('removedFormGroups');
            if (removedFormGroupController !== undefined && removedFormGroupController !== null) {
                removedFormGroupController.setValue(removedFormGroups);
            }
            else { parentFormGroup.addControl('removedFormGroups', new UntypedFormControl(removedFormGroups)); }
        }
    }

    addEndOfFormRemovedControllers(component: UntypedFormGroup) {
        const parent = component.parent as UntypedFormArray;
        const parentFormGroup = component.parent.parent as UntypedFormGroup;
        const removedFormGroupController = parentFormGroup.get('removedFormGroups');
        if (removedFormGroupController !== undefined && removedFormGroupController !== null) {
            const removedFormGroups = parentFormGroup.get('removedFormGroups').value;
            removedFormGroups.forEach(fg => {
                const index = this.getIndex(component, fg.get('displayOrder').value);
                parent.insert(index, fg);
            });
            parentFormGroup.removeControl('removedFormGroups');
        }
    }

    reomoveControllers(component: UntypedFormGroup, displayOrder: number) {
        const parent = component.parent as UntypedFormArray;
        parent.controls.forEach((fg, i) => { if (fg.get('displayOrder').value > displayOrder) { parent.removeAt(i); } });
    }
    /*

    newSectionComponentItemFormGroup(referencedItem: FormHeaderViewSectionItemComponent, component: FormHeaderViewSectionComponent): FormArray {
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
            issuedDate: (component.isMandotory && referencedItem.issuedDateRequired) ? new FormControl(referencedItem.issuedDate, Validators.required) : new FormControl(referencedItem.issuedDate),
            expirationDate: (component.isMandotory && referencedItem.expirationDateRequired) ? new FormControl(referencedItem.expirationDate, Validators.required) : new FormControl(referencedItem.expirationDate),
            formHeaderAnswerId: 0,
            formHeaderSectionComponentId: component.formHeaderSectionComponentId,
            referencedItemId: referencedItem.id,
            isEvidenceNotRequired: referencedItem.uploadEvidenceNotRequired
        })]);
    }

    newItemCustomFieldDetails(customFields: ItemCustomFieldDetailsComponent[], component: FormHeaderViewSectionComponent): FormArray {
        const customFieldArray = this.fb.array([]);
        customFields.forEach(customField => {
            customFieldArray.push(
                this.fb.group({
                    id: 0,
                    fieldName: customField.fieldName,
                    customFieldTypeId: customField.customFieldTypeId,
                    customFieldOptions: (customField.customFieldOptions && customField.customFieldOptions.length > 0) ? this.newItemCustomFieldOptionDetails(customField.customFieldOptions) : null,
                    itemCustomFieldOptionId: (component.isMandotory && customField.customFieldTypeId == 2) ? new FormControl(customField.itemCustomFieldsOptionId, Validators.required) : new FormControl(customField.itemCustomFieldsOptionId),
                    itemCustomFieldId: customField.id,
                    formHeaderAnswerId: 0,
                    itemCustomFieldTextValue: (component.isMandotory && customField.customFieldTypeId == 1) ? new FormControl(customField.itemCustomFieldTextValue, Validators.required) : new FormControl(customField.itemCustomFieldTextValue),
                    formHeaderSectionComponentId: component.formHeaderSectionComponentId
                })
            );
        });

        return customFieldArray;
    }

    newItemCustomFieldOptionDetails(customFieldOptions: ItemCustomFieldOptionDetailsComponent[]): FormArray {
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

    newItemSecondaryDetails(secondaryDetails: ItemSecondaryDetailsComponent[], component: FormHeaderViewSectionComponent): FormArray {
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

    newItemSecondaryTertiaryDetails(tertiaryDetails: ItemSecondaryTertiaryDetailsComponent[]): FormArray {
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

    newSectionComponentAddressFormGroup(addressDetails: FormHeaderAnswerAddress, component: FormHeaderViewSectionComponent): FormArray {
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

*/

}