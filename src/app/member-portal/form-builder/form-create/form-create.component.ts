import { Component, Input, OnInit } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { Location } from '@angular/common';
import * as _lodash from 'lodash';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { ActivatedRoute, Router } from '@angular/router';
import * as _ from 'underscore';
import { FormReferenceFieldsDialogComponent } from './form-refernce-fields-dialog/form-refernce-fields-dialog.component';
import { FormAddSectionRolesDialogComponent } from './form-add-section-roles-dialog/form-add-section-roles-dialog.component';
import { FormItemSearchDialogComponent } from './form-item-search-dialog/form-item-search-dialog.component';
import { FileRestrictions, RemoveEvent, UploadEvent } from '@progress/kendo-angular-upload';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { FormHeader } from '../../components/models/form-header';
import { FormHeaderSectionRoles } from '../../components/models/form-header-section-roles';
import { FormHeaderSection } from '../../components/models/form-header-section';
import { FormHeaderSectionComponent } from '../../components/models/form-header-section-component';
import { FormHeaderSectionComponentOption } from '../../components/models/form-header-section-component-option';
import { FormHeaderSectionItemComponent } from '../../components/models/form-header-section-item-component';
import { FormHeaderSectionComponentAttachment } from '../../components/models/form-header-section-component-attachment';

@Component({
    selector: 'form-create-directive',
    templateUrl: './form-create.component.html',
    styleUrls: ['./form-create.component.scss']
})

export class FormCreateComponent implements OnInit {

    @Input() id: number;
    @Input() formCategoryId: number;
    @Input() isCopy: boolean;

    public componentList: any[];
    public showComponent = false;
    public formBuilderForm: UntypedFormGroup;
    public model: FormHeader;

    public formCategoryName: string;
    public isFormPublished: boolean;
    public isFormCreationAllowed = true;
    public isNameChangeAllowed = false;
    public isEditabled = true;
    public formStatus;
    public isSectionsAvailble = false;
    public currentFormGroup = -1;
    public optionList: any[] = [{ name: 'Add branching', value: 1 }];
    public isBranchingOptionSelected = false;
    public branchingOptions: any[] = [];
    public backBtnHeading: string;
    public formName: string;

    public isParentFormAvailable: boolean;
    public parentFormHeaderList: any[] = [];
    public filteredRoleList: any;
    public formConfigRolesList: Array<FormHeaderSectionRoles> = [];

    private languageFileObject: any;
    private isSaved = false;
    private isRetired = false;

    constructor(public paginationService: PaginationConfigService
        , private route: ActivatedRoute
        , private router: Router
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private fb: UntypedFormBuilder
        , private location: Location
        , private confirmationDialog: MatDialog
        , private dataReferenceDialog: MatDialog
        , private formsHandlerService: FormHandlerService
    ) {
        this.languageFileObject = this.configService.languageFileObject;
        this.formStatus = this.languageFileObject.default.App.Dashboard.FormBuilder.PublishStatus.NotPublished;
        this.backBtnHeading = this.languageFileObject.default.Shared.FormButtons.Back;
        this.optionList = [{ name: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Create.AddBranchingOption, value: 1 }];
    }

    ngOnInit() { this.load(); }

    load() {
        this.id = this.id === undefined ? 0 : this.id;
        this.formCategoryId = this.formCategoryId === undefined ? 0 : Number(this.formCategoryId);

        this.createForm()
        this.loadInitialData();
    }

    createForm() {
        this.formBuilderForm = new UntypedFormGroup({
            id: new UntypedFormControl(this.id),
            name: new UntypedFormControl('', Validators.required),
            formCategoryId: new UntypedFormControl(this.formCategoryId),
            parentFormCategroyId: new UntypedFormControl(),
            assingedRoles: new UntypedFormControl(),
            formHeaderSection: this.fb.array([])
        });

    }

    panelOpenState = false;

    expandPanel(matExpansionPanel, event): void {
        event.stopPropagation();

        if (!this._isExpansionIndicator(event.target)) {
            matExpansionPanel.close();
        }
    }

    private _isExpansionIndicator(target: EventTarget): boolean {
        const expansionIndicatorClass = 'mat-expansion-indicator';

        return (target['classList'] && target['classList'].contains(expansionIndicatorClass));
    }

    // #region  Branching 

    optionOnChange(option: any, sectionIndex: number) {
        if (option?.value === 1) {
            this.isBranchingOptionSelected = true;
            this.backBtnHeading = this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Create.BranchingBackBtnLabel;
            this.formBranchingTransitionView();
        }
        else {
            this.isBranchingOptionSelected = false;
            this.backBtnHeading = this.languageFileObject.default.Shared.FormButtons.Back;
        }
    }

    changeStatusOnBranching(control: any) {
        (this.isBranchingOptionSelected || !this.isEditabled) ? control.controls.controlName.disable() : control.controls.controlName.enable();
        if (!this.isEditabled) {
            control.controls.referencedBranchingOption.disable();
            control.controls.isMandotory.disable();
        }
        control.controls.displayOrder.enable();
        control.controls.answer.disable();
    }

    formBranchingTransitionView() {
        this.formBuilderForm.enable();
        (this.isBranchingOptionSelected || !this.isEditabled) ? this.formBuilderForm.get('name').disable() : this.formBuilderForm.get('name').enable();
        this.formBuilderForm.controls.formHeaderSection['controls'].forEach(section => {

            (this.isBranchingOptionSelected || !this.isEditabled) ? section.get('name').disable() : section.get('name').enable();

            const branchingOptions = this.sortBranchingOptions(section.controls.formHeaderSectionComponent.controls);
            //checks the published status
            const defaultValue = this.isEditabled ? _.filter(this.branchingOptions, function (o) { return Number(o.value) === 1; }) : null;

            section.controls.formHeaderSectionComponent.controls.forEach(control => {
                this.changeStatusOnBranching(control);
                if (this.isBranchingOptionSelected) {
                    var filteredBranchingOptions = _.filter(branchingOptions, function (o) { return o.name !== control.controls.controlName.value; });

                    let configuredBranchingOption = null;
                    if (control['controls'].referencedBranchingOption.value?.isPreDefinedType === false)
                        configuredBranchingOption = _.filter(filteredBranchingOptions, function (o) { return Number(o.value) === Number(control['controls'].referencedBranchingOption.value?.value); });
                    else
                        configuredBranchingOption = _.filter(this.branchingOptions, function (o) { return Number(o.value) === Number(control['controls'].referencedBranchingOption.value?.value); });

                    filteredBranchingOptions.push.apply(filteredBranchingOptions, this.branchingOptions);
                    if (!control.get('branchingOptions'))
                        control.addControl('branchingOptions', new UntypedFormControl(filteredBranchingOptions));
                    else
                        control.get('branchingOptions').patchValue(filteredBranchingOptions);

                    if (configuredBranchingOption && configuredBranchingOption.length > 0)
                        control['controls'].referencedBranchingOption.patchValue(configuredBranchingOption[0]);
                    else {
                        if (defaultValue && defaultValue.length > 0) {
                            if (!((control.controls.formHeaderSectionComponentOption && control.controls.formHeaderSectionComponentOption.controls.length > 0) && control.controls.formComponentId.value != 6 && control.controls.formComponentId.value != 10))
                                control['controls'].referencedBranchingOption.patchValue(defaultValue[0]);
                        }

                    }
                }
                var isComponentReferenced = control.get('dynamicReferenceHeaderSectionComponentId').value || control.get('formStaticReferenceComponentsId').value;
                if (control.controls.formHeaderSectionComponentOption && control.controls.formHeaderSectionComponentOption.controls.length > 0) {
                    control.controls.formHeaderSectionComponentOption.controls.forEach(option => {
                        //checks if in branching mode or published mode or if component is referenced from configured forms
                        ((this.isBranchingOptionSelected || !this.isEditabled) || isComponentReferenced) ? option.controls.name.disable() : option.controls.name.enable();
                        if (!this.isEditabled)
                            option.controls.referencedBranchingOption.disable();

                        let configuredBranchingOption = null;
                        if (option['controls'].referencedBranchingOption.value?.isPreDefinedType === false)
                            configuredBranchingOption = _.filter(filteredBranchingOptions, function (o) { return Number(o.value) === Number(option['controls'].referencedBranchingOption.value?.value); });
                        else
                            configuredBranchingOption = _.filter(this.branchingOptions, function (o) { return Number(o.value) === Number(option['controls'].referencedBranchingOption.value?.value); });

                        if (configuredBranchingOption && configuredBranchingOption.length > 0)
                            option['controls'].referencedBranchingOption.patchValue(configuredBranchingOption[0]);
                        else {
                            if (defaultValue && defaultValue.length > 0) {
                                if (!(control.controls.formComponentId.value == 6 || control.controls.formComponentId.value == 10)) {
                                    option['controls'].referencedBranchingOption.patchValue(defaultValue[0]);
                                }
                            }
                        }
                    })
                }
            })
        })
    }

    exitBranchingStatus() {
        this.formBuilderForm.enable();
        (this.isBranchingOptionSelected || !this.isEditabled) ? this.formBuilderForm.get('name').disable() : this.formBuilderForm.get('name').enable();
        this.formBuilderForm.controls.formHeaderSection['controls'].forEach(section => {

            (this.isBranchingOptionSelected || !this.isEditabled) ? section.get('name').disable() : section.get('name').enable();

            section.controls.formHeaderSectionComponent.controls.forEach(control => {
                this.changeStatusOnBranching(control);

                var isComponentReferenced = control.get('dynamicReferenceHeaderSectionComponentId').value || control.get('formStaticReferenceComponentsId').value;
                if (control.controls.formHeaderSectionComponentOption && control.controls.formHeaderSectionComponentOption.controls.length > 0) {
                    control.controls.formHeaderSectionComponentOption.controls.forEach(option => {
                        //checks if in branching mode or published mode or if component is referenced from configured forms
                        ((this.isBranchingOptionSelected || !this.isEditabled) || isComponentReferenced) ? option.controls.name.disable() : option.controls.name.enable();
                        if (!this.isEditabled)
                            option.controls.referencedBranchingOption.disable();
                    })
                }
            })
        })
    }

    sortBranchingOptions(controls: any[]): any[] {
        const branchingOptionList: any[] = [];
        controls.forEach(component => {
            if (component.controls.isActive.value === true) {
                const option = { 'name': component.controls.controlName.value, 'value': component.controls.displayOrder.value, 'index': component.controls.displayOrder.value, 'isPreDefinedType': false };
                branchingOptionList.push(option);
            }
        })

        return branchingOptionList;
    }

    // #endregion

    createDynamicForm(model: FormHeader = null) {
        if (model === null) { model = new FormHeader(); }
        else {
            if (this.id === 0 && model.id > 0) {
                this.isFormPublished = model['isPublished'];
                this.isEditabled = true;
                if (this.isFormPublished && this.isFormCreationAllowed) { this.isEditabled = false; }

            }
            if (this.isCopy) {
                this.isFormPublished = false;
                this.isEditabled = true;
                this.formName = model.name;
                model.name = model.formCategory.isNameChangeAllowed ? '' : model.name;
            }
            this.id = model.id;
            this.formCategoryId = model.formCategoryId;
            this.formBuilderForm.get('id').patchValue(Number(model.id));
            this.formBuilderForm.get('name').patchValue(model.name);
            this.formBuilderForm.get('formCategoryId').patchValue(Number(model.formCategoryId));
            this.formBuilderForm.get('parentFormCategroyId').patchValue(Number(model.parentFormCategroyId));
            this.assignSavedRoles(model.assingedRoles);

            const formSectionArray = this.formTypeComponentHeaderSectionArray();
            formSectionArray.clear();
        }
        this.model = model;
        this.initFormTypeComponentHeaderSection();
    }

    assignSavedRoles(assingedRoles) {

        if (this.filteredRoleList !== undefined) {
            const savedRoles = [];
            _.each(assingedRoles, function (roleObj) {
                const filteredRole = this.filteredRoleList.filter(f => f.value === roleObj.toString());
                if (filteredRole !== null && filteredRole.length > 0) {
                    const obj = { value: String(filteredRole[0].value), name: filteredRole[0].name };
                    savedRoles.push(obj);
                }
            }, this);

            this.formBuilderForm.get('assingedRoles').patchValue(savedRoles);
        }
    }

    initFormTypeComponentHeaderSection() {
        if (this.id !== 0 && this.model !== undefined && this.model.formHeaderSection !== undefined && this.model.formHeaderSection.length > 0) {
            this.model.formHeaderSection.forEach((x, i) => {
                this.formTypeComponentHeaderSectionArray().push(this.newformTypeComponentHeaderSection(x));
                x.formHeaderSectionComponent.forEach(y => {
                    y.uniqueId = this.getUniqueId(i);
                    this.formTypeComponentHeaderFormArray(i).push(this.newformTypeComponentHeader(y));
                    y.formHeaderSectionComponentOption.forEach(z => {
                        z.icon = (y.formComponentId === 5) ? 'radio_button_unchecked' : 'check_box_outline_blank';
                    });
                })
            });
            if (!this.isEditabled) { this.formBuilderForm.disable(); }
        }
        else {
            const section = new FormHeaderSection();
            section.id = 0;
            section.formHeaderId = this.id;
            section.name = '';
            section.isActive = true;
            section.displayOrder = 1;
            this.formTypeComponentHeaderSectionArray().push(this.newformTypeComponentHeaderSection(section));
        }
    }

    formTypeComponentHeaderSectionArray(): UntypedFormArray {
        return this.formBuilderForm.get('formHeaderSection') as UntypedFormArray
    }

    formTypeComponentHeaderFormArray(sectionIndex: number): UntypedFormArray {
        return this.formTypeComponentHeaderSectionArray().at(sectionIndex).get("formHeaderSectionComponent") as UntypedFormArray
    }

    formTypeComponentHeaderDetailFormArray(sectionIndex: number, headerIndex: number): UntypedFormArray {
        return this.formTypeComponentHeaderFormArray(sectionIndex).at(headerIndex).get("formHeaderSectionComponentOption") as UntypedFormArray
    }

    newformTypeComponentHeaderSection(modelSection: FormHeaderSection): UntypedFormGroup {

        if (this.filteredRoleList !== null && this.filteredRoleList !== undefined && modelSection.formHeaderSectionRoles != null && modelSection.formHeaderSectionRoles != undefined) {
            modelSection.formHeaderSectionRoles.forEach(x => {
                let filteredRole = this.filteredRoleList.filter(f => f.value == +x.roleId);
                if (filteredRole !== null && filteredRole.length > 0) {
                    x.roleName = filteredRole[0].name;
                }
            });
        }

        return this.fb.group({
            id: modelSection.id,
            name: new UntypedFormControl(modelSection.name, Validators.required),
            displayOrder: modelSection.displayOrder,
            formHeaderId: modelSection.formHeaderId,
            formHeaderSectionComponent: this.fb.array([]),
            formHeaderSectionRoles: new UntypedFormControl(modelSection.formHeaderSectionRoles, Validators.required),
        });
    }

    newformTypeComponentHeader(component: FormHeaderSectionComponent): UntypedFormGroup {
        const formGroup = this.fb.group({
            id: component.id,
            controlName: new UntypedFormControl(component.controlName, Validators.required),
            formComponentId: component.formComponentId,
            formHeaderSectionId: component.formHeaderSectionId,
            displayOrder: component.displayOrder,
            placeHolder: component.placeHolder,
            isMandotory: component.isMandotory,
            isReferrd: component.isReferrd,
            answer: { value: null, disabled: true },
            uniqueId: component.uniqueId,
            itemName: component.itemName,
            isActive: component.isActive,
            isOptionAvailable: component.isOptionAvailable,
            optionDisplayName: component.optionDisplayName,
            optionIcon: component.optionIcon,
            formHeaderSectionComponentOption: this.fb.array([]),
            formHeaderSectionComponentAttachment: new UntypedFormControl(component.formHeaderSectionComponentAttachment),
            referencedBranchingOption: component.referencedBranchingOption,
            dynamicReferenceHeaderSectionComponentId: component.dynamicReferenceHeaderSectionComponentId,
            formStaticReferenceComponentsId: component.formStaticReferenceComponentsId,
            referencingDisplayName: component.referencingDisplayName,
            isRequiredOptionAvailable: component.isRequiredOptionAvailable,
            formHeaderSectionItemComponentDetails: component.formComponentId === 13 ? this.fb.group({
                itemId: component.formHeaderSectionItemComponentDetails?.itemId,
                id: component.formHeaderSectionItemComponentDetails?.id
            }) : null
        });

        if (component.formHeaderSectionComponentOption !== undefined && component.formHeaderSectionComponentOption !== null && component.formHeaderSectionComponentOption.length > 0) {
            const formTypeComponentHeaderDetailArray = formGroup.get('formHeaderSectionComponentOption') as UntypedFormArray;
            component.formHeaderSectionComponentOption.forEach(x => {
                x.icon = component.optionIcon;
                formTypeComponentHeaderDetailArray.push(this.newformTypeComponentHeaderDetail(x));
            });
        }
        return formGroup;
    }

    newformTypeComponentHeaderDetail(option: FormHeaderSectionComponentOption) {
        return this.fb.group({
            id: option.id,
            formHeaderSectionComponentId: option.formHeaderSectionComponentId,
            name: new UntypedFormControl(option.name, { validators: Validators.required }),
            displayOrder: option.displayOrder,
            uniqueId: option.uniqueId,
            icon: option.icon,
            placeHolder: option.placeHolder,
            isActive: option.isActive,
            referencedBranchingOption: option.referencedBranchingOption
        });
    }

    bindModel() {
        if (this.id !== 0) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.formBuilderController + 'GetFormById';
            const params = { 'isCopy': this.isCopy, 'formHeaderId': this.id };
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const returnData = data.returnObject;
                            this.createDynamicForm(returnData);
                            this.isFormPublished = returnData.isPublished;
                            this.isFormCreationAllowed = returnData.isCreatedAllowed;
                            this.isNameChangeAllowed = returnData.isNameChangeAllowed;
                            this.isEditabled = true;
                            if (this.isFormPublished && this.isFormCreationAllowed) { this.isEditabled = false; }
                            if (!this.isEditabled) {
                                this.optionList = [{ name: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Create.ViewBranchingOption, value: 1 }];
                            }
                            this.isRetired = returnData.isRetired;
                        }
                        else {
                            this.isFormPublished = false;
                            this.isFormCreationAllowed = true;
                            this.createDynamicForm();
                        }


                        this.handleFormPublishedStatus();
                    }
                    else { this.notificationService.error(null); this.createDynamicForm(); }
                }, () => { this.notificationService.error(null); this.createDynamicForm(); });
        }
        else { this.createDynamicForm(); }
    }

    refineFormData() {
        this.formBuilderForm.controls.formHeaderSection['controls'].forEach(section => {
            section.controls.formHeaderSectionComponent.controls.forEach(control => {
                control['controls'].branchingOptions = new UntypedFormControl();
                control.removeControl('branchingOptions');
            })
        })
    }

    save() {
        if (this.isEditabled) {
            //exit branching mode if in branching 
            this.blockUIService.startBlockUILoader();
            if (this.isBranchingOptionSelected) {
                this.exitBranchingMode();
            }
            if (this.validate()) {
                this.refineFormData();
                const model = this.prepDataToSave();
                if (this.isCopy) { model.id = 0; }
                const actionUrl = this.configService.formBuilderController;

                this._dataService.add<any>(actionUrl, model)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data !== null) {
                            if (!data.isError) {
                                if (this.id === 0) {
                                    const urllist = this.router.url.split(';');
                                    const url = this.router.createUrlTree([urllist[0], { id: Number(data.returnObject.id), isView: false }]).toString();
                                    this.location.go(url.toString());
                                    this.isSaved = true;
                                }
                                if (this.isCopy) {
                                    this.isCopy = false; // make copy option disable after successfully saved
                                    this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.SuccessMessageCopy, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                                    const urllist = this.router.url.split(';');
                                    const url = this.router.createUrlTree([urllist[0], { id: Number(data.returnObject.id), isView: false }]).toString();
                                    this.location.go(url.toString());
                                    this.isSaved = true;
                                    this.createDynamicForm(data.returnObject);
                                }
                                else {
                                    this.notificationService.sucess(null);
                                    this.createDynamicForm(data.returnObject);
                                }
                            }
                            else {
                                this.notificationService.error(data.messages[0].description);
                            }
                        }
                        else {
                            this.notificationService.error(null);
                        }
                    }, () => { this.notificationService.error(null); });
            } 
            else {
                this.blockUIService.stopBlockUILoader();
            }
        }
        else {
            if (this.validateSaveRoles()) {
                this.blockUIService.startBlockUILoader();
                // save only form section assesbility
                const model = this.prepDataToSaveRoles();
                const actionUrl = this.configService.formBuilderController + 'SaveSectionRoles';
                this._dataService.add<any>(actionUrl, model)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data !== null) {
                            if (!data.isError) {  this.notificationService.sucess(null); }
                            else { this.notificationService.error(data.messages[0].description); }
                        }
                        else {
                            this.notificationService.error(null);
                        }
                    }, () => { this.notificationService.error(null); });
            }
        }
    }

    validate(): boolean {
        let valid = this.formBuilderForm.valid;
        if (valid) {
            const model = this.formBuilderForm.getRawValue();
            model.formHeaderSection.forEach(section => {
                if (section.formHeaderSectionComponent === undefined || section.formHeaderSectionComponent === null || section.formHeaderSectionComponent.length === 0) {
                    valid = false;
                }
            });

            if (!valid) {
                this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Create.SectionComponetRequired, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });
            }
        }
        else {
            this.formValidation(this.formBuilderForm);
            this.formsHandlerService.scrollToError();
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllMessage, title: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllHeader });
        }
        return valid;
    }

    prepDataToSave() {
        const model = this.formBuilderForm.getRawValue();
        model.assingedRoles = null;
        if (this.formBuilderForm.get('assingedRoles').value !== undefined && this.formBuilderForm.get('assingedRoles').value !== null) {
            model.assingedRoles = this.formBuilderForm.get('assingedRoles').value.map(({ value }) => Number(value));
        }
        return model
    }

    validateSaveRoles(): boolean {
        const valid = this.formBuilderForm.valid;
        if (!valid) {
            this.formValidation(this.formBuilderForm);
            this.formsHandlerService.scrollToError();
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllMessage, title: this.languageFileObject.default.Shared.CommonErrorMessage.FillAllHeader });
        }
        return valid;
    }

    prepDataToSaveRoles() {
        const model = this.formBuilderForm.getRawValue();
        return model.formHeaderSection;
    }

    addFormComponent(index, component: FormHeaderSectionComponent) {
        this.formTypeComponentHeaderFormArray(index).push(this.newformTypeComponentHeader(component));
    }

    addSection() {
        const section = new FormHeaderSection();
        section.id = 0;
        section.formHeaderId = this.id;
        section.isActive = true;
        section.displayOrder = this.formTypeComponentHeaderSectionArray().length + 1;
        this.formTypeComponentHeaderSectionArray().push(this.newformTypeComponentHeaderSection(section));
    }

    removeSectionConfirmation(sectionIndex) {
        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.SectionDeleteConfirmationDialog.Message,
            buttonOne: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.SectionDeleteConfirmationDialog.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.SectionDeleteConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.removeSection(sectionIndex); } });
    }

    removeSection(sectionIndex) {
        this.formTypeComponentHeaderSectionArray().removeAt(sectionIndex);
    }

    addComponent(sectionIndex, item, referencedItem?: any) {
        const index = this.formTypeComponentHeaderFormArray(sectionIndex).length + 1;
        const component: FormHeaderSectionComponent = new FormHeaderSectionComponent();
        component.id = 0;
        component.formHeaderSectionId = 0;
        component.formComponentId = item.id;
        component.itemName = item.name;
        component.formControlName = 'controller-' + index;
        component.placeHolder = component.itemName + ' Question';
        component.displayOrder = index;
        component.isMandotory = false;
        component.isReferrd = false;
        component.uniqueId = this.getUniqueId(sectionIndex);
        component.isActive = true;
        component.isOptionAvailable = item.isOptionAvailable;
        component.optionDisplayName = item.optionDisplayName;
        component.optionIcon = item.optionIcon;
        component.controlName = item.id == 13 ? (referencedItem ? referencedItem.itemName + ' - ' + referencedItem.itemTypeName : '') : '';
        //component.itemReferencedId = item.id == 13 ? referencedItem.id : 0;
        //referencing obj setting up
        component.dynamicReferenceHeaderSectionComponentId = null;
        component.formStaticReferenceComponentsId = null;
        component.referencingDisplayName = null;
        component.isRequiredOptionAvailable = item.isRequiredOptionAvailable;
        component.formHeaderSectionComponentOption = Array<FormHeaderSectionComponentOption>();

        if (item.id === 5 || item.id === 6 || item.id === 10) {
            for (let i = 1; i <= 2; i++) {
                const option = new FormHeaderSectionComponentOption();
                option.id = 0;
                option.formHeaderSectionComponentId = 0;
                option.displayOrder = i;
                option.name = '';
                option.formControlName = component.formControlName + '-' + component.optionDisplayName + '-' + i;
                option.placeHolder = component.itemName + ' ' + component.optionDisplayName + ' ' + i;
                option.icon = component.optionIcon; //(item.id === 5) ? 'radio_button_unchecked' : 'check_box_outline_blank';
                component.formHeaderSectionComponentOption.push(option);
                option.isActive = true;
            }
        }

        if (item.id === 13) {
            var referencedItemDetails = new FormHeaderSectionItemComponent();
            referencedItemDetails.itemId = item.id === 13 ? referencedItem.id : 0;
            referencedItemDetails.id = 0;
            component.formHeaderSectionItemComponentDetails = referencedItemDetails;
        }

        this.addFormComponent(sectionIndex, component);
        this.showComponent = false;
        this.currentFormGroup = -1;

    }

    promptItemList(sectionIndex: number, item: any, component?: any) {
        const dialogRef = this.dataReferenceDialog.open(FormItemSearchDialogComponent, {
            width: '600px',
            data: { formBuilderForm: this.formBuilderForm }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined && result?.data) {
                if (component) {
                    this.changeItemReference(component, result?.data);
                }
                else {

                    this.addComponent(sectionIndex, item, result?.data);
                }
            }
        });
    }

    changeItemReference(component: any, item: any) {
        var referncedItemFormGroup = component.get('formHeaderSectionItemComponentDetails');
        if (referncedItemFormGroup) {
            component.get('controlName').patchValue(item ? (item.itemName + ' - ' + item.itemTypeName) : '');
            referncedItemFormGroup.get('itemId')?.patchValue(item?.id);
        }
    }

    retireFormComponent(component: UntypedFormGroup) {
        component.get('isActive').patchValue(false);
    }

    restoreFormComponent(component: UntypedFormGroup) {
        component.get('isActive').patchValue(true);
    }

    removeConfirmation(sectionIndex, headerIndex) {
        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.ComponentDeleteConfirmationDialog.Message,
            buttonOne: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.ComponentDeleteConfirmationDialog.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Dialogs.ComponentDeleteConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.removeFormComponent(sectionIndex, headerIndex); } });
    }

    removeFormComponent(sectionIndex, headerIndex) {
        this.formTypeComponentHeaderFormArray(sectionIndex).removeAt(headerIndex);
        this.updateFormComponentOrder(sectionIndex);
    }

    updateFormComponentOrder(sectionIndex) {
        this.formTypeComponentHeaderFormArray(sectionIndex).controls.forEach((x, i) => {
            const index = x.get('displayOrder').value;
            const displayOrder = i + 1;
            if (index !== displayOrder) {
                x.get('displayOrder').setValue(displayOrder);
            }
        });
    }

    addFormOption(sectionIndex, headerIndex) {
        const componentGroup = this.formTypeComponentHeaderFormArray(sectionIndex).at(headerIndex);
        const component = new FormHeaderSectionComponent;
        component.id = componentGroup.get('id').value;
        component.itemName = componentGroup.get('itemName').value;
        component.formComponentId = componentGroup.get('formComponentId').value;
        component.formHeaderSectionComponentOption = componentGroup.get('formHeaderSectionComponentOption').value;
        component.optionIcon = componentGroup.get('optionIcon').value;
        component.optionDisplayName = componentGroup.get('optionDisplayName').value;
        const option = this.addOption(component);
        var optionFormGroup = this.newformTypeComponentHeaderDetail(option);
        this.formTypeComponentHeaderDetailFormArray(sectionIndex, headerIndex).push(optionFormGroup);
        return optionFormGroup;
    }

    addOption(component: FormHeaderSectionComponent): FormHeaderSectionComponentOption {
        const option = new FormHeaderSectionComponentOption();
        const i = component.formHeaderSectionComponentOption.length + 1;
        option.id = 0;
        option.formHeaderSectionComponentId = component.id;
        option.displayOrder = i;
        option.formControlName = component.formControlName + '-' + component.optionDisplayName + '-' + i;
        option.controllerName = component.itemName;
        option.placeHolder = component.itemName + ' ' + component.optionDisplayName + ' ' + i;
        option.icon = component.optionIcon;
        option.isActive = true;
        component.formHeaderSectionComponentOption.push(option);
        return option;
    }

    removeFormOption(sectionIndex, headerIndex, detailIndex) {
        this.formTypeComponentHeaderDetailFormArray(sectionIndex, headerIndex).removeAt(detailIndex);;
        this.updateFormOptionOrder(sectionIndex, headerIndex);
    }

    updateFormOptionOrder(sectionIndex, headerIndex) {
        const componentGroup = this.formTypeComponentHeaderFormArray(sectionIndex).at(headerIndex);
        this.formTypeComponentHeaderDetailFormArray(sectionIndex, headerIndex).controls.forEach((x, i) => {
            const index = x.get('displayOrder').value;
            const displayOrder = i + 1;
            if (index !== displayOrder) {
                x.get('displayOrder').setValue(displayOrder);
                const placeHolder = componentGroup.get('itemName').value + ' ' + componentGroup.get('optionDisplayName').value + ' ' + displayOrder;
                x.get('placeHolder').setValue(placeHolder);
            }
        });
    }

    copyFormComponents(sectionIndex, headerIndex) {

        const formArray = this.formTypeComponentHeaderFormArray(sectionIndex);
        const formComponent = _lodash.cloneDeep(formArray.at(headerIndex));
        const uniqueid = this.getUniqueId(sectionIndex);

        formComponent.get('id').setValue(0);
        formComponent.get('uniqueId').setValue(uniqueid);
        const formComponentOption = formComponent.get('formHeaderSectionComponentOption') as UntypedFormArray;
        formComponentOption.controls.forEach((x, i) => {
            x.get('id').setValue(0);
        });

        if (formArray.length === headerIndex + 1) {

            const displayOrder = formComponent.get('displayOrder').value + 1;
            formComponent.get('displayOrder').setValue(displayOrder);
            formArray.push(formComponent);
        }
        else {
            const newIndex = headerIndex + 1;
            formArray.insert(newIndex, formComponent);
            this.updateFormComponentOrder(sectionIndex);
        }

    }

    moveFormComponent(sectionIndex, headerIndex, isUp = true) {
        const formArray = this.formTypeComponentHeaderFormArray(sectionIndex);
        const shift = (isUp) ? (-1) : 1;
        let newIndex: number = headerIndex + shift;
        if (newIndex === -1) {
            newIndex = formArray.length - 1;
        } else if (newIndex === formArray.length) {
            newIndex = 0;
        }

        const currentGroup = formArray.at(headerIndex);
        formArray.removeAt(headerIndex);
        formArray.insert(newIndex, currentGroup);
        this.updateFormComponentOrder(sectionIndex);
    }

    getUniqueId(s: number) {
        const index = this.formTypeComponentHeaderFormArray(s).length + 1;
        return 's-' + s + '-c-' + index;
    }

    showComponents(i: number) {
        this.showComponent = true;
        this.currentFormGroup = i;
    }

    cancel() {
        this.showComponent = false;
        this.currentFormGroup = -1;
    }

    exitBranchingMode() {
        this.isBranchingOptionSelected = false;
        this.backBtnHeading = this.languageFileObject.default.Shared.FormButtons.Back;
        this.exitBranchingStatus();
    }

    navigateToBack() {
        if (this.isBranchingOptionSelected) {
            this.exitBranchingMode();
        }
        else if (this.isSaved) { this.router.navigate(['./dashboard/form-builder']); }
        else { this.location.back(); }
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    loadInitialData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderComponentController + 'FormBuilderManageInitialDataGet';
        const params = { 'formCategoryId': Number(this.formCategoryId), 'formHeaderId': this.id };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.bindInitialData(data.returnObject);
                        this.bindModel();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    bindInitialData(rtnObj) {
        this.componentList = rtnObj.listFormControls;
        this.formCategoryName = rtnObj.formCategoryTypeName;
        this.isSectionsAvailble = rtnObj.isSectionsAvailble;
        this.isParentFormAvailable = rtnObj.isParentFormAvailabe;
        if (this.isParentFormAvailable) {
            this.formBuilderForm.controls['parentFormCategroyId'].setValidators([Validators.required]);
        }
        else {
            this.formBuilderForm.controls['parentFormCategroyId'].clearValidators();
        }
        this.formBuilderForm.controls['parentFormCategroyId'].updateValueAndValidity();
        this.formBuilderForm.controls['parentFormCategroyId'].markAsUntouched();

        if (!this.isSectionsAvailble) {
            const sectionGroup = this.formTypeComponentHeaderSectionArray().at(0);
            sectionGroup.get('name').patchValue('Section 1');
        }

        this.isFormCreationAllowed = rtnObj.isFormCreationAllowed;
        if (!rtnObj.isNameChangeAllowed) {
            this.formBuilderForm.controls['name'].disable();
            this.formBuilderForm.get('name').patchValue(rtnObj.defaultFormName);
        }

        this.branchingOptions = rtnObj.referenceDetails;

        this.parentFormHeaderList = rtnObj.primaryFormTypes;

        this.filteredRoleList = rtnObj.roles;
        this.bindFormConfigRolesList();
    }

    handleFormPublishedStatus() {
        if (this.isRetired) {
            this.formStatus = this.languageFileObject.default.App.Dashboard.FormBuilder.PublishStatus.Archived;
        }
        else if (this.isFormPublished) {
            this.formStatus = this.languageFileObject.default.App.Dashboard.FormBuilder.PublishStatus.Published;
        }

        if (!this.isEditabled) {
            this.formBuilderForm.disable();
            this.formHeaderSectionArray().controls.forEach(section => { section.get('formHeaderSectionRoles').enable(); });
        }

    }

    publish() {

        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderComponentController + 'PublishForm';

        const params = { formHeaderId: this.id };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.isFormPublished = data.returnObject;
                        this.isEditabled = true;
                        if (this.isFormPublished && this.isFormCreationAllowed) { this.isEditabled = false; }
                        this.handleFormPublishedStatus();
                        this.notificationService.sucess(null);
                        this.router.navigate(['./dashboard/form-builder/form-builder-landing']);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    // #region Image(File Uploader)

    public uploadRestrictions: FileRestrictions = { allowedExtensions: ["jpg", "jpeg", "png"], maxFileSize: 2097152 };

    valueChange(event: UploadEvent, formGroup: UntypedFormGroup) {
        let self = this;
        for (let i = 0; i < event.files.length; i++) {
            let file = event.files[i];
            if (!file.validationErrors) {
                let reader = new FileReader();
                reader.readAsArrayBuffer(file.rawFile);
                reader.onload = function (e) {
                    // get file content  
                    let binary = "";
                    const bytes = new Uint8Array(<ArrayBuffer>reader.result);
                    const length = bytes.byteLength;
                    for (let i = 0; i < length; i++) {
                        binary += String.fromCharCode(bytes[i]);
                    }
                    const attachments = formGroup.get('formHeaderSectionComponentAttachment').value ? formGroup.get('formHeaderSectionComponentAttachment').value : [];

                    const newAttachment = new FormHeaderSectionComponentAttachment();
                    newAttachment.name = file.name;
                    newAttachment.file = btoa(binary);
                    newAttachment.fileExtension = file.extension;
                    newAttachment.fileLength = file.size;
                    newAttachment.formHeaderSectionComponentId = parseInt(formGroup.get('id').value);
                    newAttachment.image = 'data:image/' + newAttachment.fileExtension.substring(1) + ';base64,' + newAttachment.file;
                    attachments.push(newAttachment);
                    formGroup.get('formHeaderSectionComponentAttachment').patchValue(attachments);

                }
            }
            else {
                if (file.validationErrors && file.validationErrors.length > 0) {
                    if (file.validationErrors[0] === "invalidFileExtension") {
                        this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Components.Attachments.FileTypeRestrictionMsg);
                    }
                    if (file.validationErrors[0] === "invalidMaxFileSize") {
                        this.notificationService.error(this.languageFileObject.default.App.Dashboard.DynamicFormBuilder.Components.Attachments.InvalidMaxFileSizeMsg);
                    }
                }
            }
        }
    }

    removeEventHandler(files: RemoveEvent, formGroup: UntypedFormGroup): void {
        if (!_.isNull(files)) {
            const attachments = formGroup.get('formHeaderSectionComponentAttachment').value;
            var refinedFileList = _.reject(attachments, function (d) {
                if (!_.isEmpty(files[0]['fileName'])) {
                    return d.name === files[0]['fileName'];
                }
                else {
                    return d.name === files[0]['name'];
                }
            });
            formGroup.get('formHeaderSectionComponentAttachment').patchValue(refinedFileList);
        }
    }

    viewEventHandler(files: any) {
        if (!_.isNull(files)) {
            if (!_.isEmpty(files[0].blobURL)) {
                window.open(files[0].blobURL, '_blank');
            }
        }
    }

    //#endregion

    // #region Dynamic Referencing

    publishConfirmation() {
        if (this.validate()) {
            const modelObject = {
                message: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.ConfirmationMessage,
                buttonOne: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.Yes,
                buttonTwo: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.No
            }
            const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
            dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.publish(); } });
        }
    }

    getDynamicReferenceValues(component, sectionIndex: number, componentIndex: number) {
        this.openReferenceFieldDialog(component, sectionIndex, componentIndex);

    }

    openReferenceFieldDialog(component: UntypedFormGroup, sectionIndex: number, componentIndex: number) {

        const dialogRef = this.confirmationDialog.open(FormReferenceFieldsDialogComponent);
        dialogRef.componentInstance.selectedComponentId = component.value.formComponentId;
        dialogRef.componentInstance.selectedFormCategoryId = this.formCategoryId;
        dialogRef.componentInstance.selectedParentFormHeaderId = this.formBuilderForm.get('parentFormCategroyId').value !== undefined ? Number(this.formBuilderForm.get('parentFormCategroyId').value) : 0;
        dialogRef.disableClose = true;
        dialogRef.afterClosed().subscribe(result => {

            if (result !== undefined) {
                if (result.id > 0) {
                    component.get('referencingDisplayName').setValue(result.displayName);
                    var componentTypeId = component.get('formComponentId').value;
                    if (result?.referencedOptions?.length > 0 && (componentTypeId == 5 || componentTypeId == 6)) {
                        var cf = component.get('formHeaderSectionComponentOption');
                        component.removeControl('formHeaderSectionComponentOption');
    
                        component.addControl('formHeaderSectionComponentOption', new UntypedFormArray([]));
                        _.each(result.referencedOptions, function (option) {
                            var newOption = this.addFormOption(sectionIndex, componentIndex);
                            newOption.disable();
                            newOption.get('name').patchValue(option.name);
    
                        }, this);
                        //component.get('formHeaderSectionComponentOption')
                    }
    
    
                    if (result.isStatic) {
                        component.get('formStaticReferenceComponentsId').setValue(result.id);
                    }
                    else {
                        component.get('dynamicReferenceHeaderSectionComponentId').setValue(result.id);
                    }
                    
                }
            }

        });
    }

    onRemoveReferenceObj(component) {
        component.get('referencingDisplayName').setValue(null);
        component.get('formStaticReferenceComponentsId').setValue(null);
        component.get('dynamicReferenceHeaderSectionComponentId').setValue(null);
        component.get('formHeaderSectionComponentOption').enable();
    }

    public isItemSelected(itemValue: string): boolean {
        return this.formBuilderForm.get('assingedRoles').value?.some(item => item.value === itemValue);
    }

    // #endregion

    // #region add section roles 

    openAddSectionRolesDialog(sectionFormGroup: UntypedFormGroup) {
        const dialogRef = this.dataReferenceDialog.open(FormAddSectionRolesDialogComponent, {
            width: '500px',
            data: {
                formConfigRoles: this.filteredRoleList, // all roles list
                formHeaderSectionRolesDialogData: sectionFormGroup.value.formHeaderSectionRoles, // roles related to section
            }
        });

        dialogRef.afterClosed().subscribe(result => {

            if (result !== undefined) {

                sectionFormGroup.get('formHeaderSectionRoles').setValue(result);
            }
        });
    }

    public isHeaderRoleSelected(roleId: number, sectionFormGroup: UntypedFormGroup): boolean {
        return sectionFormGroup.value.formHeaderSectionRoles?.some(item => item.roleId === roleId);
    }

    bindFormConfigRolesList() {
        const crntData = this;
        if (this.filteredRoleList !== null && this.filteredRoleList !== undefined) {
            this.filteredRoleList.forEach(function (arrayItem) {
                const obj = new FormHeaderSectionRoles();
                obj.roleId = +arrayItem.value;
                obj.roleName = arrayItem.name;
                crntData.formConfigRolesList.push(obj);
            });
        }
    }

    getErrorMessage(sectionForm: UntypedFormGroup) {
        if (sectionForm.get('name').invalid) { return 'name'; }
        else if (sectionForm.get('formHeaderSectionRoles').invalid) { return 'role'; }

        //return "error";
    }

    // #endregion

    // #region move sections

    moveFormHeaderSections(sectionIndex, isUp = true) {
        const formArray = this.formTypeComponentHeaderSectionArray();
        const shift = (isUp) ? (-1) : 1;
        let newIndex: number = sectionIndex + shift;
        if (newIndex === -1) {
            newIndex = formArray.length - 1;
        } else if (newIndex === formArray.length) {
            newIndex = 0;
        }

        const currentGroup = formArray.at(sectionIndex);
        formArray.removeAt(sectionIndex);
        formArray.insert(newIndex, currentGroup);
        this.updateFormSectionOrder();
    }

    updateFormSectionOrder() {
        this.formTypeComponentHeaderSectionArray().controls.forEach((x, i) => {
            const index = x.get('displayOrder').value;
            const displayOrder = i + 1;
            if (index !== displayOrder) {
                x.get('displayOrder').setValue(displayOrder);
            }
        });
    }

    formHeaderSectionArray() {
        return <UntypedFormArray>this.formBuilderForm.get('formHeaderSection');
    }

    // #endregion
    checkIsBranchingAppliedForSingleChoice(fomGroups){
        return fomGroups.filter(x => x.controls?.referencedBranchingOption?.value?.value > 1)?.length;
    }
}
