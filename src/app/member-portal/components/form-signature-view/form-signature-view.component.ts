import { Component, Input, OnInit } from '@angular/core';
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
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { FormViewBase } from '../common/form-view-base.component';

@Component({
    selector: 'form-signature-view-directive',
    templateUrl: './form-signature-view.component.html',
    styleUrls: ['./form-signature-view.component.scss']
})

export class FormSignatureViewComponent extends FormViewBase implements OnInit {

    @Input() id: number;
    @Input() formHeaderId: number;
    @Input() inputParams: Array<any>;

    public formBuilderForm: UntypedFormGroup;
    public model: FormHeaderViewSection[];
    public formSubmitted = false;
    public isValid = false;
    public signUsers: [];

    constructor(public paginationService: PaginationConfigService, private _dataService: DataService, private configService: Configuration,
        private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, public fb: UntypedFormBuilder
        , private location: Location, private ngxService: NgxUiLoaderService) {
        super(fb)
    }

    ngOnInit(): void {
        this.load();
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
        this.formBuilderForm = this.fb.group({
            id: this.id,
            formName: '',
            formHeaderId: this.formHeaderId,
            isCreatedAllowed: true,
            formHeaderSection: this.fb.array([]) //this.initFormHeaderSection(modelSection)
        });
    }

    createDyamicForm(modelSection: FormHeaderViewSection[]) {
        if (modelSection !== undefined && modelSection !== null && modelSection.length > 0) {
            this.formBuilderForm.get('isCreatedAllowed').patchValue(modelSection[0].isCreatedAllowed)
            this.formBuilderForm.get('formName').patchValue(modelSection[0].formName);
            //this.formBuilderForm.get('sectionDisplayOrder').patchValue(modelSection[0].sectionDisplayOrder);
        }
        this.initFormHeaderSection(modelSection);
    }

    initFormHeaderSectionComponent(sectionIndex: number, modelSectionComponents: FormHeaderViewSectionComponent[]) {
        const formHeaderSectionComponent = this.componentArray(sectionIndex);
        modelSectionComponents.forEach(i => { formHeaderSectionComponent.push(this.newSectionComponentFormGroup(i)); });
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
            isExpanded: section.isExpanded,
            formHeaderViewSectionComponent: this.fb.array([]) //this.initFormHeaderSectionComponent(section.formHeaderViewSectionComponent)
        });

        const formHeaderSectionComponentArray = sectionFormGroup.get('formHeaderViewSectionComponent') as UntypedFormArray;
        section.formHeaderViewSectionComponent.forEach(item => {
            const formGroup = this.newSectionComponentFormGroup(item);
            if (item.isEnabled) { formGroup.enable(); } else formGroup.disable();
            formHeaderSectionComponentArray.push(formGroup);
        });
        return sectionFormGroup;
    }

    initFormHeaderSection(modelSection: FormHeaderViewSection[]) {
        const formHeaderSection = this.sectionArray();
        modelSection.forEach((item, index) => { formHeaderSection.push(this.newSectionFormGroup(index, item)); });
    }

    retrieveForm() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formBuilderSignatureController;
        const params = {
            formHeaderId: this.formHeaderId,
            id: this.id,
            referenceId: this.inputParams ? (this.inputParams['referenceId'] ? this.inputParams['referenceId'] : 0) : 0,
            userType: this.inputParams ? (this.inputParams['userType'] ? this.inputParams['userType'] : 0) : 0
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.signUsers = data.returnObject.formHeaderAnswerAssignedUsers;
                        this.model = _lodash.cloneDeep(data.returnObject.formHeaderViewSections);
                        this.createDyamicForm(data.returnObject.formHeaderViewSections);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    save() {
        this.formSubmitted = true;
        const model = this.prepareModel();
        if (this.isValid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.formBuilderSignatureController + 'SaveSignatures';
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) { this.navigateToBack(); }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
        else { this.formValidation(this.formBuilderForm); }
    }

    prepareModel() {
        const returnModel = { 'formHeaderAnswerId': this.id, 'formHeaderViewSectionComponents': new Array<FormHeaderViewSectionComponent>() };
        const model = this.formBuilderForm.getRawValue();
        model.formHeaderSection.forEach(section => {
            const components = section.formHeaderViewSectionComponent.filter((a: FormHeaderViewSectionComponent) => a.isEnabled);
            if (components.length > 0) {
                components.forEach((component: FormHeaderViewSectionComponent) => {
                    if (component.formHeaderViewAnswerDetails !== null && component.formHeaderViewAnswerDetails.length > 0) {
                        this.isValid = true;
                        returnModel.formHeaderViewSectionComponents.push(component);
                    }
                });

            }
        });
        return returnModel;
    }

    navigateToBack() { this.location.back(); }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    getClass(status: string): string {
        if (status === 'Completed' ) {
            return 'completed-signature';
        }
        else if (status === 'Active') {
            return 'pending-signature active';
        }
        else {
            return 'pending-signature disabled';
        }
    }
}