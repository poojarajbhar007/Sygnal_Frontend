import { Component, Input, OnInit, SimpleChanges } from '@angular/core';
import { UntypedFormArray, UntypedFormBuilder, UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { Location } from '@angular/common';
import { FormHeaderViewSection } from '../models/form-header-view-section';
import { FormHeaderViewSectionComponent } from '../models/form-header-view-section-component';
import * as _lodash from 'lodash';
import { MatDialog } from '@angular/material/dialog';
import { FormTemplateViewDialogComponent } from './form-template-view-dialog/form-template-view-dialog.component';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { FormSignatureDialogComponent } from './form-signature-dialog/form-signature-dialog.component';
import { FormViewBase } from '../common/form-view-base.component';
import { FormHeaderView } from '../models/form-header-view';
import { FormHeaderStatus } from '../../../../shared/constants/constant';
import { FormHeaderViewAnswerDetails } from '../models/form-header-view-answer-details';


@Component({
    selector: 'form-view-directive',
    templateUrl: './form-view.component.html',
    styleUrls: ['./form-view.component.scss']
})

export class FormViewComponent extends FormViewBase implements OnInit {

    @Input() id: number;
    @Input() formHeaderId: number;
    @Input() inputParams: Array<any>;
    @Input() formGroup: UntypedFormGroup;
    @Input() isFormSubmitted: boolean;
    @Input() printable = true;
    @Input() isClientForm: boolean = false;
    @Input() isFormActionsEnabled: boolean = true;

    public formBuilderForm: UntypedFormGroup;
    public formHeaderView: FormHeaderView;
    public model: FormHeaderViewSection[];
    public formSubmitted = false;
    public formStatus = FormHeaderStatus;
    public isView = false;
    public isShowButton = true;
    public isShowEditButton = false;
    public isFormDisabled = false;
    private formStatusId = FormHeaderStatus.Draft;
    public expPnlOrder: Array<any> = [];
    public isShowButtonPanel = true;
    public referenceId = 0;


    constructor(public paginationService: PaginationConfigService, private _dataService: DataService, private configService: Configuration,
        private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, public fb: UntypedFormBuilder
        , private location: Location, private dialog: MatDialog, private ngxService: NgxUiLoaderService) {
        super(fb);
    }

    ngOnInit(): void {
        if (this.formHeaderId) {
            if (this.inputParams && !this.inputParams['showSave']) { this.isShowButton = false; }
            if (this.inputParams && this.inputParams['isViewMode']) { this.isView = true; }
            if (this.inputParams) { this.referenceId = this.inputParams['referenceId'] ? this.inputParams['referenceId'] : 0 }
            if (this.inputParams && this.inputParams['viewEdit']) { this.isShowEditButton = true; }

            this.isFormDisabled = this.isView;
            this.retrieveFormIntilizationData();
            this.formSubmitted = (this.isFormSubmitted !== undefined) ? this.isFormSubmitted : this.formSubmitted;
            this.load();
        }
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (changes['inputParams']) {
            this.isView = this.inputParams['isViewMode'];
            this.isFormDisabled = this.isView;
        }
    }

    retrieveFormIntilizationData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderViewController + 'GetFormHeaderView';
        const params = {
            formHeaderId: this.formHeaderId,
            formAnswerId: this.id,
            isView: this.isView
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.formHeaderView = _lodash.cloneDeep(data.returnObject);
                        if (!this.isFormDisabled && !this.formHeaderView.isFormCanEdit) { this.isFormDisabled = true; }
                        this.formStatusId = this.formHeaderView.statusId;
                        this.formBuilderForm.get('formStatusId')?.patchValue(this.formStatusId);
                        this.formBuilderForm.get('formStatus')?.patchValue(this.formHeaderView.status);
                        this.formBuilderForm.get('formCanEdit')?.patchValue(this.formHeaderView.isFormCanEdit);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    load() {
        this.createForm();
        this.retrieveForm();
    }

    sectionArray(): UntypedFormArray {
        return this.formBuilderForm.get('formHeaderSection') as UntypedFormArray
    }

    componentArray(sectionIndex: number): UntypedFormArray {
        return this.sectionArray().at(sectionIndex).get('formHeaderViewSectionComponent') as UntypedFormArray
    }

    createForm() {
        if (this.formGroup === undefined || this.formGroup === null) {
            this.formBuilderForm = this.fb.group({
                id: this.id,
                formName: '',
                formHeaderId: this.formHeaderId,
                isCreatedAllowed: true,
                formHeaderSection: this.fb.array([]), //this.initFormHeaderSection(modelSection)
                formStatusId: this.formStatusId,
                formStatus: 'Draft',
                formCanEdit: !this.isFormDisabled,
                isReview: false,
                isSaved: false,
                isChild: false,
                isSendForApproveClicked: false
            });
        } else {
            this.formBuilderForm = this.formGroup;
            this.formBuilderForm.addControl('id', new UntypedFormControl(this.id));
            this.formBuilderForm.addControl('formName', new UntypedFormControl());
            this.formBuilderForm.addControl('isCreatedAllowed', new UntypedFormControl());
            this.formBuilderForm.addControl('formHeaderId', new UntypedFormControl(this.formHeaderId));
            this.formBuilderForm.addControl('sectionDisplayOrder', new UntypedFormControl());
            this.formBuilderForm.addControl('formHeaderSection', new UntypedFormArray([]));
            this.formBuilderForm.addControl('formStatusId', new UntypedFormControl(this.formStatusId));
            this.formBuilderForm.addControl('formStatus', new UntypedFormControl('Draft'));
            this.formBuilderForm.addControl('formCanEdit', new UntypedFormControl(!this.isFormDisabled));
            this.formBuilderForm.addControl('isReview', new UntypedFormControl(false));
            this.formBuilderForm.addControl('isSaved', new UntypedFormControl(false));
            this.formBuilderForm.addControl('isChild', new UntypedFormControl(true));
            this.formBuilderForm.addControl('isSendForApproveClicked', new UntypedFormControl(false));
            const IsShowActionView = this.formBuilderForm.get('isShowActionView');
            if (IsShowActionView && IsShowActionView.value) { this.isShowButtonPanel = false }
        }

        this.subscribeEvents();
    }

    subscribeEvents() {
        this.formBuilderForm.get('isReview').valueChanges.subscribe(x => { if (x) { this.clearSignatures(); } });
    }

    createDyamicForm(modelSection: FormHeaderViewSection[]) {
        if (modelSection !== undefined && modelSection !== null && modelSection.length > 0) {
            this.formBuilderForm.get('isCreatedAllowed').patchValue(modelSection[0].isCreatedAllowed)
            this.formBuilderForm.get('formName').patchValue(modelSection[0].formName);
            this.formBuilderForm.get('sectionDisplayOrder').patchValue(modelSection[0].sectionDisplayOrder);
        }
        this.initFormHeaderSection(modelSection);
    }

    createSectionComponent(sectionFormGroup: UntypedFormGroup, modelSection: FormHeaderViewSection) {
        const status = sectionFormGroup.disabled;
        if (status) { sectionFormGroup.enable(); }
        sectionFormGroup.get('isComponentRetrieved').patchValue(modelSection.isComponentRetrieved);
        const formHeaderSectionComponentArray = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        modelSection.formHeaderViewSectionComponent.forEach(item => {
            formHeaderSectionComponentArray.push(this.newSectionComponentFormGroup(item));
        });
        if (status) { sectionFormGroup.disable(); }
        if (this.isFormDisabled && sectionFormGroup.enabled) { sectionFormGroup.disable(); }
    }


    createBranchingSectionComponent(sectionFormGroup: UntypedFormGroup, modelSection: FormHeaderViewSection, modelSectionComponents: Array<FormHeaderViewSectionComponent>) {
        const status = sectionFormGroup.disabled;
        if (status) { sectionFormGroup.enable(); }
        const formHeaderSectionComponentArray = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        modelSectionComponents.forEach(item => {
            if (!this.checkDuplicate(sectionFormGroup, item.formHeaderSectionComponentId)) {
                const index = this.getIndex(sectionFormGroup, item.displayOrder);
                formHeaderSectionComponentArray.insert(index, this.newSectionComponentFormGroup(item));
                if (item.parentFormHeaderSectionComponentId === null) { modelSection.formHeaderViewSectionComponent.push(item); }
            }
        });
        if (status) { sectionFormGroup.disable(); }
        if (this.isFormDisabled && sectionFormGroup.enabled) { sectionFormGroup.disable(); }
    }

    initFormHeaderSection(modelSection: FormHeaderViewSection[]) {
        const formHeaderSection = this.sectionArray();
        modelSection.forEach((item, index) => {
            let existFS = formHeaderSection?.value?.filter(x => x.formHeaderId == item.formHeaderId && x.formHeaderSectionId == item.formHeaderSectionId)
            if (existFS.length == 0)
                formHeaderSection.push(this.newSectionFormGroup(index, item));
        });
        if (this.isFormDisabled || (this.inputParams && this.inputParams['isViewMode']))
            this.formGroup.disable();
    }

    initFormHeaderSectionComponent(sectionIndex: number, modelSectionComponents: FormHeaderViewSectionComponent[]) {
        const formHeaderSectionComponent = this.componentArray(sectionIndex);
        modelSectionComponents.forEach(i => {
            formHeaderSectionComponent.push(this.newSectionComponentFormGroup(i));
        });
    }


    newSectionFormGroup(index: number, section: FormHeaderViewSection): UntypedFormGroup {
        const self = this;
        const sectionFormGroup = this.fb.group({
            formHeaderId: section.formHeaderId,
            formHeaderSectionId: section.formHeaderSectionId,
            sectionName: section.sectionName,
            isVisible: new UntypedFormControl(true),
            sectionDisplayOrder: section.sectionDisplayOrder,
            isComponentRetrieved: section.isComponentRetrieved,
            sectionLoaderName: 'loader-' + section.formHeaderSectionId.toString(),
            formHeaderViewSectionComponent: this.fb.array([]) //this.initFormHeaderSectionComponent(section.formHeaderViewSectionComponent)
        });

        const formHeaderSectionComponentArray = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        section.formHeaderViewSectionComponent.forEach(item => {
            formHeaderSectionComponentArray.push(this.newSectionComponentFormGroup(item));
        });

        if (!section.isComponentRetrieved) {
            const time = 900 + index * 50;
            setTimeout(function () { self.retrieveFormSection(sectionFormGroup, index); }, time);
        }

        return sectionFormGroup;
    }

    retrieveForm() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderViewController;
        const params = {
            formHeaderId: this.formHeaderId,
            id: this.id,
            sectionId: 0,
            referenceId: this.inputParams ? (this.inputParams['referenceId'] ? this.inputParams['referenceId'] : 0) : 0,
            userType: this.inputParams ? (this.inputParams['userType'] ? this.inputParams['userType'] : 0) : 0
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.model = _lodash.cloneDeep(data.returnObject);
                        this.createDyamicForm(data.returnObject);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    retrieveFormSection(sectionFormGroup: UntypedFormGroup, i: number) {
        if (!sectionFormGroup.get('isComponentRetrieved').value) {
            //this.ngxService.startBackground("loader-01");
            const sectionId = sectionFormGroup.get('formHeaderSectionId').value;
            const actionUrl = this.configService.formBuilderViewController;
            const params = {
                formHeaderId: this.formHeaderId,
                id: this.id,
                sectionId: sectionId,
                referenceId: this.inputParams ? (this.inputParams['referenceId'] ? this.inputParams['referenceId'] : 0) : 0,
                userType: this.inputParams ? (this.inputParams['userType'] ? this.inputParams['userType'] : 0) : 0
            };
            this._dataService.getAllByGet<any>(actionUrl, params)
                //.pipe(finalize(() => this.ngxService.startBackground("loader-01")))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const sectionModel = this.model.filter(function (a) { return a.formHeaderSectionId === sectionId; });
                            const index = this.model.map(e => e.formHeaderSectionId).indexOf(sectionId);
                            sectionModel[0] = _lodash.cloneDeep(data.returnObject[0]);
                            this.model[index] = _lodash.cloneDeep(data.returnObject[0]);
                            this.createSectionComponent(sectionFormGroup, sectionModel[0]);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
    }


    retrieveFormComponents(component: UntypedFormGroup) {
        let isShowLoader = component.get('isShowLoader')?.value;
        isShowLoader = isShowLoader === undefined ? true : isShowLoader;
        if (isShowLoader) { this.blockUIService.startBlockUILoader(); }
        const sectionFormGroup = component.parent.parent as UntypedFormGroup;

        const sectionId = Number(sectionFormGroup.get('formHeaderSectionId').value);
        const componentId = Number(component.get('formHeaderSectionComponentId').value);
        const componentOptionId = Number(component.get('formHeaderViewAnswerDetails').value[0].answerValue);

        const actionUrl = this.configService.formBuilderViewController + 'GetComponentsByComponentId';

        const sectionModel = this.model.filter(function (a) { return a.formHeaderSectionId === sectionId; })[0];

        let branchingComponents = component.get('branchingSectionComponents').value;
        if (branchingComponents === undefined || branchingComponents === null || branchingComponents.length === 0) {
            branchingComponents = new Array<FormHeaderViewSectionComponent>();
        }

        const params = {
            formHeaderId: this.formHeaderId,
            id: this.id,
            sectionId: sectionId,
            componentId: componentId,
            componentOptionId: componentOptionId,
            referenceId: this.inputParams ? (this.inputParams['referenceId'] ? this.inputParams['referenceId'] : 0) : 0,
            userType: this.inputParams ? (this.inputParams['userType'] ? this.inputParams['userType'] : 0) : 0
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            //.pipe(finalize(() => this.ngxService.startBackground("loader-01")))
            .pipe(finalize(() => { if (isShowLoader) { this.blockUIService.stopBlockUILoader() } }))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        const components = _lodash.cloneDeep(data.returnObject);
                        const retrievedBranching = components.filter(a => a.parentFormHeaderSectionComponentOptionId === componentOptionId);
                        retrievedBranching.forEach(item => { branchingComponents.push(item); });
                        component.get('branchingSectionComponents').patchValue(branchingComponents);
                        this.createBranchingSectionComponent(sectionFormGroup, sectionModel, components);
                        this.setBranching(sectionModel.formHeaderViewSectionComponent, componentId, branchingComponents);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    setBranching(formComponents: FormHeaderViewSectionComponent[], parentComponentId, branchingComponents) {
        formComponents.forEach(component => {
            if (component.formHeaderSectionComponentId === parentComponentId) {
                component.branchingSectionComponents = branchingComponents;
                return;
            }
            else {
                if (component.branchingSectionComponents.length > 0) {
                    this.setBranching(component.branchingSectionComponents, parentComponentId, branchingComponents);
                }
            }
        });
    }

    save() {
        this.formSubmitted = true;
        if (this.formBuilderForm.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.formBuilderViewController;
            const model = this.prepareModel();
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.formSubmitted = false;
                    if (data !== null) {
                        if (!data.isError) {
                            this.formBuilderForm.get('isSaved').patchValue(true);
                            this.notificationService.sucess();
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
        else {
            this.formValidation(this.formBuilderForm);
        }
    }

    cancel() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderViewController + 'Cancel';
        const params = { formHeaderAnswerId: this.id }
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        window.location.reload();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    submit() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderViewController + 'Submit';
        const params = { formHeaderAnswerId: this.id }
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.notificationService.sucess(); window.location.reload(); }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    prepareModel() {
        const model = this.formBuilderForm.getRawValue();
        model.formHeaderSection.forEach(section => {
            section.formHeaderViewSectionComponent.forEach(component => {
                component.branchingSectionComponents = [];
            });
        });
        return model;
    }

    navigateToBack() { this.location.back(); }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    //#region Dialog

    openTemplateDialog() {
        if (this.id > 0) {
            this.dialog.open(FormTemplateViewDialogComponent, {
                data: {
                    formHeaderId: this.formHeaderId,
                    formHeaderAnswerId: this.id,
                },
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            });
        }
    }


    openFormSignatureDialog(isView = false) {
        if (this.id > 0) {
            this.dialog.open(FormSignatureDialogComponent, {
                data: {
                    formHeaderId: this.formHeaderId,
                    formHeaderAnswerId: this.id,
                    isView: isView,
                },
                width: '48%',
                height: '100%',
                position: { right: '0', top: '0' }
            });
        }
    }

    //#endregion

    updateExpPnlOrder(index: number) {
        let expPnlCntrlArr: Array<number> = this.formBuilderForm['controls'].formHeaderSection['controls'];

        if (this.expPnlOrder.length == 0) {
            for (let i = 0; i < expPnlCntrlArr.length; i++) {
                this.expPnlOrder.push(i + 1);
            }
        }

        this.expPnlOrder.splice(index, 1, 1);
        for (let i = 0; i < expPnlCntrlArr.length; i++) {
            if (i != index) {
                this.expPnlOrder[i]++;
            }
        }

        const accordionElem = document.querySelector('.mat-accordion');
        //accordionElem.scrollIntoView({ behavior: 'smooth', block: 'start' });
        accordionElem.scrollIntoView(false);

    }

    clearSignatures() {
        const formSections = this.sectionArray();
        formSections.controls.forEach((a, i) => {
            const formComponentGroups = this.componentArray(i);
            const signatureFormComponentGroups = formComponentGroups.controls.filter(function (a: UntypedFormGroup) { return a.get('formComponentId').value === 4 });
            signatureFormComponentGroups.forEach((formGroup: UntypedFormGroup) => {
                const controllerName = formGroup.get('formHeaderSectionComponentId').value;
                formGroup.get([controllerName]).setValue(null);
                formGroup.get('formHeaderViewAnswerDetails').setValue(new Array<FormHeaderViewAnswerDetails>());
            });
        });
    }
}