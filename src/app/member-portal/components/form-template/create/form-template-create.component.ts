import { Component, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { Location } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { FormHeaderTemplate } from '../models/form-header-template';
import { IReferenceData, ReferenceDataTypes } from '../../../../../shared/models/reference-data.model';
import * as _ from 'underscore';
import { FormHeaderTemplateRole } from '../models/form-header-template-role';

@Component({
    selector: 'form-template-create-directive',
    templateUrl: './form-template-create.component.html'
})

export class FormTemplateCreateComponent implements OnInit {

    public id = 0;
    public formHeaderId: number;
    public formHeaderName: string;
    public componentList: any;
    public formBuilderForm: UntypedFormGroup;
    public filteredRoleList: any;

    public formHeaderTemplate: FormHeaderTemplate;

    private languageFile: any;

    constructor(private router: Router
        , private route: ActivatedRoute
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private fb: UntypedFormBuilder
        , private location: Location
        , private configs: Configuration) {

        this.id = this.route.snapshot.params['id'] === undefined ? 0 : parseInt(this.route.snapshot.params['id']);
        this.formHeaderId = this.route.snapshot.params['formHeaderId'] === undefined ? 0 : parseInt(this.route.snapshot.params['formHeaderId']);
        this.formHeaderName = this.route.snapshot.params['formHeaderName'] === undefined ? '' : this.route.snapshot.params['formHeaderName'];
        const refernceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (refernceData && refernceData !== null) {
            this.filteredRoleList = [];
            const roles = _.sortBy(_.where(refernceData, { typeId: ReferenceDataTypes.ROLES }) as IReferenceData[], 'value');
            roles.forEach(a => {
                const formHeaderTemplateRole = new FormHeaderTemplateRole();
                formHeaderTemplateRole.roleId = Number(a.value);
                formHeaderTemplateRole.roleName = a.name;
                this.filteredRoleList.push(formHeaderTemplateRole);
            });
        }

        this.languageFile = configs.languageFileObject;
    }

    ngOnInit() {
        this.load();
    }

    load() {
        this.loadComponentList();
        this.createForm();
        this.loadDataById();
    }

    createForm() {
        this.formBuilderForm = new UntypedFormGroup({
            id: new UntypedFormControl(Number(this.id)),
            hccTFormHeaderId: new UntypedFormControl(Number(this.formHeaderId)),
            templateName: new UntypedFormControl('', Validators.required),
            template: new UntypedFormControl('', Validators.required),
            emailSubject: new UntypedFormControl(),
            isActive: new UntypedFormControl(true),
            formHeaderTemplateRole: new UntypedFormControl('', Validators.required)
        });
    }

    loadComponentList() {
        this.componentList = [];
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.formTemplateController + 'GetComponentListByHeaderId';
        const params = { 'formHeaderId': this.formHeaderId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        data.returnObject.forEach(a => { this.componentList.push({ 'value': a.id, 'text': a.componentDisplayName, 'componentId': a.formComponentId }); });
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    loadDataById() {
        this.formHeaderTemplate = new FormHeaderTemplate();
        if (this.id > 0) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.formTemplateController + 'GetFormHeaderTemplateById';
            const params = { 'id': this.id };
            this._dataService.getAllByGet<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.bindModel(data.returnObject);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
    }

    bindModel(model: FormHeaderTemplate) {
        this.formHeaderTemplate = model;
        this.id = this.formHeaderTemplate.id;
        this.formBuilderForm.get('template').reset();
        this.formBuilderForm.get('id').patchValue(this.formHeaderTemplate.id);
        this.formBuilderForm.get('templateName').patchValue(this.formHeaderTemplate.templateName);
        this.formBuilderForm.get('template').patchValue(this.formHeaderTemplate.template);
        this.formBuilderForm.get('isActive').patchValue(this.formHeaderTemplate.isActive);
        if (this.filteredRoleList !== null && this.filteredRoleList !== undefined && this.formHeaderTemplate.formHeaderTemplateRole != null && this.formHeaderTemplate.formHeaderTemplateRole != undefined) {
            this.formHeaderTemplate.formHeaderTemplateRole.forEach(x => {
                let filteredRole = this.filteredRoleList.filter(f => f.roleId == +x.roleId);
                if (filteredRole !== null && filteredRole.length > 0) {
                    x.roleName = filteredRole[0].roleName;
                }
            });
        }
        this.formBuilderForm.get('formHeaderTemplateRole').patchValue(this.formHeaderTemplate.formHeaderTemplateRole);
    }

    public isRoleSelected(roleId: number): boolean {
        const selectedRoles = this.formBuilderForm.get('formHeaderTemplateRole').value;
        if (selectedRoles === undefined || selectedRoles === null || selectedRoles === '') {
            return false;
        }
        else {
            return selectedRoles.some(item => Number(item.roleId) === Number(roleId));
        }
    }

    navigateToBack() {
        this.router.navigate(['./dashboard/form-builder/form-template/form-template-landing', { formHeaderId: this.formHeaderId, formHeaderName: this.formHeaderName }]);
    }

    save() {      
        if (this.formBuilderForm.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.formBuilderForm.getRawValue();
            const actionUrl = this.configService.formTemplateController;
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            if (this.id === 0) {
                                const urllist = this.router.url.split(';');
                                const url = this.router.createUrlTree([urllist[0], { formHeaderId: Number(this.formHeaderId), id: Number(data.returnObject.id), isView: false }]).toString();
                                this.location.go(url.toString());
                            }
                            this.bindModel(data.returnObject);
                            this.notificationService.sucess();
                            this.navigateToBack();
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); });
        }
        this.formValidation(this.formBuilderForm);

    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

}