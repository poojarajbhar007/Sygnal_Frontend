import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';
import * as _lodash from 'lodash';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import * as _ from 'underscore';
import { ItemSecondaryTertiaryDetailsComponent } from '../models/item-secondary-tertiary-details';
import { FormHeaderViewSectionComponent } from '../models/form-header-view-section-component';
import { ItemSecondaryDetailsComponent } from '../models/item-secondary-details';
import { ItemCustomFieldOptionDetailsComponent } from '../models/item-custom-field-option-details';
import { ItemCustomFieldDetailsComponent } from '../models/item-custom-field-details';
import { FormHeaderViewSectionItemComponent } from '../models/form-header-section-item-component-details';
import { FormHeaderAnswerAddress } from '../models/form-header-answer-address';
import { CustomValidators } from '../../../../shared/services/validators/custom-validators';
import { FormViewBase } from '../common/form-view-base.component';

@Component({
    selector: 'choice-single-selection-directive',
    templateUrl: './choice-single-selection.component.html'
})

export class ChoiceSingleSelectionComponent extends FormViewBase implements OnInit {

    @Input() component: UntypedFormGroup;
    @Output() event = new EventEmitter<UntypedFormGroup>();
    @Input() isClientForm: boolean = false;
    @Input() isFormSubmitted: boolean = false;

    private controllerName: string;
    public options: any[];
    public branchingComponents: any[];

    constructor(public fb: UntypedFormBuilder, private blockUIService: UILoaderService) { super(fb)}

    ngOnInit(): void {
        this.load();
    }

    load() {
        this.controllerName = this.component.get('formHeaderSectionComponentId').value;
        this.options = this.component.get('formHeaderViewSectionComponentOption').value;
        this.branchingComponents = this.component.get('branchingSectionComponents').value;
        this.bindModel();
    }

    bindModel() {
        const answers = this.component.get('formHeaderViewAnswerDetails').value;
        const referencedOptionDisplayOrder = this.component.get('formStaticReferenceAnswer')?.value;
        if (answers !== undefined && answers !== null && answers.length > 0) {
            const option = parseInt(answers[0].answerValue);
            this.component.get([this.controllerName]).setValue(option);
            this.onChange(option, true);
        }
        else if (referencedOptionDisplayOrder) {

            const optionDisplayOrder = parseInt(referencedOptionDisplayOrder);
            var filteredOption: any = _.filter(this.options, function (option: any) {
                return option.optionDisplayOrder === optionDisplayOrder;
            }, this);
            if (filteredOption && filteredOption.length > 0) {
                this.component.get([this.controllerName]).patchValue(filteredOption[0].formHeaderSectionComponentOptionId);

                const referencedAnswer = new FormHeaderViewAnswerDetails();
                referencedAnswer.answerValue = filteredOption[0].formHeaderSectionComponentOptionId.toString();
                referencedAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
                referencedAnswer.formHeaderSectionComponentOptionId = filteredOption[0].formHeaderSectionComponentOptionId;
                referencedAnswer.isActive = true;
                this.component.get('formHeaderViewAnswerDetails').patchValue(new Array<FormHeaderViewAnswerDetails>(referencedAnswer));
            }
        }
    }

    onChange(value: number, isFromBind = false) {
        if (value !== undefined || value !== null) {

            this.component.get('isShowLoader').setValue(!isFromBind); 
            const newValue = value.toString();
            const answers = this.component.get('formHeaderViewAnswerDetails').value;
            let prevValue = 0;
            if (answers !== undefined && answers !== null && answers.length > 0) {
                prevValue = answers[0].formHeaderSectionComponentOptionId;
                answers[0].answerValue = newValue;
                answers[0].formHeaderSectionComponentOptionId = value;
            } else {
                const anwerDetails = new Array<FormHeaderViewAnswerDetails>();
                const newAnswer = new FormHeaderViewAnswerDetails();
                newAnswer.answerValue = newValue;
                newAnswer.formHeaderSectionComponentId = parseInt(this.controllerName);
                newAnswer.formHeaderSectionComponentOptionId = value;
                newAnswer.isActive = true;
                anwerDetails.push(newAnswer);
                this.component.get('formHeaderViewAnswerDetails').patchValue(anwerDetails);
            }
            this.branchingComponents = this.component.get('branchingSectionComponents').value;
            const controllers = _lodash.filter(this.branchingComponents, s => s.parentFormHeaderSectionComponentOptionId === value);
            if (controllers !== undefined && controllers.length > 0) {
                this.addBranchingControllers(value, prevValue);
            }
            else {
                this.removeAddedControllers(Number(this.controllerName), prevValue);
                if (this.component.get('isBranching').value) {
                    this.event.emit(this.component);
                }
            }
        }
    }


    addBranchingControllers(value: number, prevValue: number) {
        let isEndOfForm = false;
        this.removeAddedControllers(Number(this.controllerName), prevValue);
        if (this.component.get('isHaveEndForm').value) {
            const option = _lodash.filter(this.options, s => s.formHeaderSectionComponentOptionId === value && s.isEndForm);
            if (option !== undefined && option !== null && option.length > 0) {
                isEndOfForm = true;
            }
            else { this.showEndOfFormRemovedControllers(); }
        }

        if (!isEndOfForm) {
            if (this.branchingComponents.length > 0) {
                this.blockUIService.startBlockUILoader();
                const controllers = _lodash.filter(this.branchingComponents, s => s.parentFormHeaderSectionComponentOptionId === value);
                if (controllers !== undefined) {
                    const parent = this.component.parent as UntypedFormArray;
                    controllers.forEach(component => {
                        if (!this.checkComponentDuplicate(component.formHeaderSectionComponentId)) {
                            /*
                            const formGroup = this.fb.group({
                                [component.formHeaderSectionComponentId]: (component.isMandotory && component.formComponentId !== 13) ? new FormControl('', Validators.required) : new FormControl(''),
                                formComponentId: component.formComponentId,
                                formHeaderSectionComponentId: component.formHeaderSectionComponentId,
                                displayName: component.displayName,
                                displayOrder: component.displayOrder,
                                isMandotory: component.isMandotory,
                                isReferrd: component.isReferrd,
                                isBranching: component.isBranching,
                                formStaticReferenceAnswer: component.formStaticReferenceAnswer,
                                formHeaderViewAnswerDetails: new FormControl(component.formHeaderViewAnswerDetails),
                                formHeaderViewSectionComponentOption: new FormControl(component.formHeaderViewSectionComponentOption),
                                formHeaderViewSectionComponentAttachment: new FormControl(component.formHeaderViewSectionComponentAttachment),
                                branchingSectionComponents: new FormControl(component.branchingSectionComponents),
                                parentFormHeaderSectionComponentId: component.parentFormHeaderSectionComponentId,
                                parentFormHeaderSectionComponentOptionId: component.parentFormHeaderSectionComponentOptionId,
                                formComponentBranchingNodeTypeId: component.formComponentBranchingNodeTypeId,
                                parentFormComponentBranchingNodeTypeId: component.parentFormComponentBranchingNodeTypeId,
                                formHeaderViewAnswerGridDetails: new FormControl(component.formHeaderViewAnswerGridDetails),
                                isHaveEndForm: component.isHaveEndForm,
                                isVisible: true,
                                isShowLoader: true,
                                formHeaderAnswerAddress: (component.formComponentId == 11) ? this.newSectionComponentAddressFormGroup(component.formHeaderAnswerAddress, component) : null,
                                formHeaderAnswerArray: this.fb.array([]),
                                formHeaderAnswerItemDetails: (component.referencedItemDetails && component.referencedItemDetails.length > 0) ? this.newSectionComponentItemFormGroup(component.referencedItemDetails[0], component) : null,
                                formHeaderAnswerItemCustomFieldDetails: (component.referencedItemDetails && component.referencedItemDetails[0]?.customFieldDetails) ? this.newItemCustomFieldDetails(component.referencedItemDetails[0]?.customFieldDetails, component) : null,
                                formHeaderAnswerItemSecondaryDetails: (component.referencedItemDetails && component.referencedItemDetails[0]?.secondaryDetails) ? this.newItemSecondaryDetails(component.referencedItemDetails[0]?.secondaryDetails, component) : null
                            });
                            */

                            const formGroup = this.newSectionComponentFormGroup(component);
                            const index = this.getComponentIndex(component.displayOrder);
                            if (parent.disabled) { formGroup.disable(); }
                            parent.insert(index, formGroup);
                        }
                    });
                }
                this.blockUIService.stopBlockUILoader();
            }
        }
        else { this.hideEndOfFormControllers(this.component.get('displayOrder').value); }

    }

    checkComponentDuplicate(formHeaderSectionComponentId: number) {
        const parent = this.component.parent as UntypedFormArray;
        let isDupliate = false;
        parent.controls.some(function (fg) { if (fg.get('isVisible').value === true && Number(fg.get('formHeaderSectionComponentId').value) === formHeaderSectionComponentId) { isDupliate = true; return isDupliate; } });
        return isDupliate;
    }

    getComponentIndex(displayOrder: number): number {
        const parent = this.component.parent as UntypedFormArray;
        let index = 0;
        parent.controls.some(function (fg, i) { if (Number(fg.get('displayOrder').value) > displayOrder) { index = i; return index; } index++; });
        return index;
    }

    hideEndOfFormControllers(displayOrder: number) {
        const parent = this.component.parent as UntypedFormArray;
        parent.controls.forEach((fg) => {
            if (fg.get('displayOrder').value > displayOrder) {
                fg.get('isVisible').setValue(false);
                if (fg.get('isMandotory').value) {
                    const controllerName = fg.get('formHeaderSectionComponentId').value
                    fg.get([controllerName]).clearValidators();
                    fg.get([controllerName]).updateValueAndValidity();
                }
            }
        });
        this.hideOtherSections(parent.parent as UntypedFormGroup);
    }

    hideOtherSections(sectionFormGroup: UntypedFormGroup) {
        const formHeaderSection = sectionFormGroup.parent as UntypedFormArray;
        if (sectionFormGroup.get('sectionDisplayOrder').value !== undefined && sectionFormGroup.get('sectionDisplayOrder').value !== null) {
            const displayOrder = Number(sectionFormGroup.get('sectionDisplayOrder').value);
            formHeaderSection.controls.forEach(sectionFG => {
                if (Number(sectionFG.get('sectionDisplayOrder').value) > displayOrder) {
                    sectionFG.get('isVisible').setValue(false);
                    this.hideControllers(sectionFG as UntypedFormGroup);
                }
            });
        }
        else {
            const formHeaderSectionId = sectionFormGroup.get('formHeaderSectionId').value;
            formHeaderSection.controls.forEach(sectionFG => {
                if (sectionFG.get('formHeaderSectionId').value > formHeaderSectionId) {
                    sectionFG.get('isVisible').setValue(false);
                    this.hideControllers(sectionFG as UntypedFormGroup);
                }
            });
        }
    }

    hideControllers(sectionFormGroup: UntypedFormGroup) {
        const formHeaderViewSectionComponent = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        formHeaderViewSectionComponent.controls.forEach((fg) => {
            fg.get('isVisible').setValue(false);
            if (fg.get('isMandotory').value) {
                const controllerName = fg.get('formHeaderSectionComponentId').value
                fg.get([controllerName]).clearValidators();
                fg.get([controllerName]).updateValueAndValidity();
            }
        });

    }

    showEndOfFormRemovedControllers() {
        const parent = this.component.parent as UntypedFormArray;
        const hiddenFormGroups = _lodash.filter(parent.controls, s => s.get('isVisible').value === false);
        hiddenFormGroups.forEach(fg => {
            fg.get('isVisible').setValue(true);
            if (fg.get('isMandotory').value) {
                const controllerName = fg.get('formHeaderSectionComponentId').value
                fg.get([controllerName]).setValidators(Validators.required);
                fg.get([controllerName]).updateValueAndValidity();
                if (fg.get('formComponentId').value === 5) {
                    const value = fg.get([this.controllerName]).value
                    fg.get([this.controllerName]).patchValue(value);
                }
            }
        });
        this.showOtherSection(parent.parent as UntypedFormGroup);
    }

    showOtherSection(sectionFormGroup: UntypedFormGroup) {
        let controls: any = sectionFormGroup.parent.controls;
        const formHeaderSection: any = _lodash.filter(controls, s => s.get('isVisible').value === false);
        formHeaderSection.forEach(sectionFG => {
            sectionFG.get('isVisible').setValue(true);
            this.showControllers(sectionFG as UntypedFormGroup);
        });
    }

    showControllers(sectionFormGroup: UntypedFormGroup) {
        const formHeaderViewSectionComponent = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        formHeaderViewSectionComponent.controls.forEach((fg) => {
            fg.get('isVisible').setValue(true);
            if (fg.get('isMandotory').value) {
                const controllerName = fg.get('formHeaderSectionComponentId').value
                fg.get([controllerName]).setValidators(Validators.required);
                fg.get([controllerName]).updateValueAndValidity();
                if (fg.get('formComponentId').value === 5) {
                    const value = fg.get([this.controllerName]).value
                    fg.get([this.controllerName]).patchValue(value);
                }
            }
        });
    }

    //#region Controller Remove

    removeEndOfFormControllers(displayOrder: number) {
        const parent = this.component.parent as UntypedFormArray;
        const parentFormGroup = this.component.parent.parent as UntypedFormGroup;
        const removedFormGroups = [];
        parent.controls.forEach((fg, i) => {
            if (fg.get('displayOrder').value > displayOrder) {
                removedFormGroups.push(fg);
                parent.removeAt(i);
            }
        });
        if (removedFormGroups.length > 0) {
            const removedFormGroupController = parentFormGroup.get('removedFormGroups');
            if (removedFormGroupController !== undefined && removedFormGroupController !== null) {
                removedFormGroupController.setValue(removedFormGroups);
            }
            else { parentFormGroup.addControl('removedFormGroups', new UntypedFormControl(removedFormGroups)); }
        }
    }

    addEndOfFormRemovedControllers() {
        const parent = this.component.parent as UntypedFormArray;
        const parentFormGroup = this.component.parent.parent as UntypedFormGroup;
        const removedFormGroupController = parentFormGroup.get('removedFormGroups');
        if (removedFormGroupController !== undefined && removedFormGroupController !== null) {
            const removedFormGroups = parentFormGroup.get('removedFormGroups').value;
            removedFormGroups.forEach(fg => {
                const index = this.getComponentIndex(fg.get('displayOrder').value);
                parent.insert(index, fg);
            });
            parentFormGroup.removeControl('removedFormGroups');
        }
    }

    removeAddedControllers(parentComponentName: number, prevValue: number) {
        if (prevValue !== 0) {
            const parent = this.component.parent as UntypedFormArray;
            const removeComponents = [];
            parent.controls.forEach((fg, i) => {
                if (fg.get('isReferrd').value === true && fg.get('parentFormHeaderSectionComponentId').value === parentComponentName) {
                    const sectionComponentId = fg.get('formHeaderSectionComponentId').value;
                    const answersDetails = fg.get('formHeaderViewAnswerDetails').value;
                    let previosValue = 1;
                    if (answersDetails !== undefined && answersDetails !== null && answersDetails.length > 0) {
                        const parentControllers = _lodash.filter(parent.controls, s => s.get('formHeaderSectionComponentId').value === fg.get('parentFormHeaderSectionComponentId').value);
                        if (parentControllers !== undefined && parentControllers !== null && parentControllers.length > 0) {
                            const parentController = parentControllers[0];
                            const branchingSectionComponents = parentController.get('branchingSectionComponents').value;
                            if (branchingSectionComponents !== undefined && branchingSectionComponents !== null && branchingSectionComponents.length > 0) {
                                if (branchingSectionComponents.length === 1) {
                                    branchingSectionComponents[0].formHeaderViewAnswerDetails = answersDetails;
                                }
                                else {
                                    const branchingSectionComponent = _lodash.filter(branchingSectionComponents, s => s.parentFormHeaderSectionComponentOptionId === prevValue);
                                    if (branchingSectionComponent !== undefined && branchingSectionComponent !== null && branchingSectionComponent.length > 0) {
                                        branchingSectionComponent[0].formHeaderViewAnswerDetails = answersDetails;
                                    }
                                }

                            }
                        }
                        previosValue = answersDetails[0].formHeaderSectionComponentOptionId !== null ? answersDetails[0].formHeaderSectionComponentOptionId : 1;
                    }
                    removeComponents.push(i);
                    this.removeAddedControllers(Number(sectionComponentId), previosValue);
                }
            });

            removeComponents.forEach(i => { parent.removeAt(i); });

        }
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

    //#endregion
    ngOnChanges(changes: SimpleChanges): void {
        if (changes['isFormSubmitted']['currentValue']) {
            this.component.get([this.component.value.formHeaderSectionComponentId]).markAllAsTouched();
        }
    }
}