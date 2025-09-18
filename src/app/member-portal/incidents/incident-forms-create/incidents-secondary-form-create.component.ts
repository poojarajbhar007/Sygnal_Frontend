import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { UntypedFormGroup } from '@angular/forms';

@Component({
    selector: 'incidents-secondary-form-create',
    templateUrl: './incidents-secondary-form-create.component.html'
})

export class IncidentSecondaryFormCreateComponent implements OnInit {

    public isViewMode: boolean = false;
    public secondaryFormDetailId: number = 0;
    public isFormSubmitted: boolean;
    public incidentId: number;
    public incidentFormId: number;
    public formId: number;
    public secondaryForm: UntypedFormGroup;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService
        , private permissionsService: NgxPermissionsService, private configs: Configuration
    ) {
    }

    ngOnInit(): void {

        this.secondaryForm = new UntypedFormGroup({});

        this.route.params.subscribe(params => {
            this.incidentId = params['incidentId'];
            this.formId = this.formId ? this.formId : (params['formId'] ? params['formId'] : 0);
            this.incidentFormId = params['incidentFormId'] ? params['incidentFormId'] : 0;            
        })

        if (this.incidentFormId) {
            this.loadIncidentSecondaryDetails();
            this.isViewMode = true;
            this.changeFormEnableStatus();
        }
    }

    loadIncidentSecondaryDetails() {
        this.blockUIService.startBlockUILoader();

        const url = this.configs.incidentsController + "GetIncidentSecondaryFormDetails";
        var params: any = {
            secondaryFormId: this.formId == null ? "" : this.formId,
            incidentFormId: this.incidentFormId == null ? "" : this.incidentFormId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.isFormSubmitted = data.returnObject.isSubmit;
                            this.formId = data.returnObject.formId;
                            this.secondaryFormDetailId = data.returnObject.formHeaderAnswerId;
                            if (this.isFormSubmitted) {
                                this.isViewMode = true;
                                this.changeFormEnableStatus();
                            }
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    bindDataToBeSaved(isSubmitted: boolean) {
        var saveDataObj = {};
        const dynamicFormData = this.formHandlerService.refineFormData(this.secondaryForm.getRawValue());

        dynamicFormData['id'] = this.secondaryFormDetailId;
        dynamicFormData['formHeaderId'] = Number(dynamicFormData.formHeaderId);
        saveDataObj['dynamicFormResponse'] = dynamicFormData;
        saveDataObj['isSubmit'] = isSubmitted;
        saveDataObj['incidentHeaderId'] = Number(this.incidentId);
        saveDataObj['id'] = Number(this.incidentFormId);

        return saveDataObj;
    }

    saveIncidentSecondaryDetails(isSubmitted: boolean) {
        if (this.secondaryForm.valid) {

            this.blockUIService.startBlockUILoader();

            var dataToBeSaved = this.bindDataToBeSaved(isSubmitted);

            const url = this.configs.incidentsController + "SaveSecondaryFormDetails";
            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess();

                            this.isViewMode = data.returnObject.isSubmit;
                            this.isFormSubmitted = data.returnObject.isSubmit;
                            this.changeFormEnableStatus();
                            if (!this.secondaryFormDetailId) {

                                this.incidentFormId = data.returnObject?.id;

                                this.secondaryFormDetailId = data.returnObject?.formHeaderAnswerId;
                                this.navigateToRoute(true);
                            }
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
        }
        this.formValidation(this.secondaryForm);
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

    changeFormEnableStatus() {
        if (this.isViewMode)
            this.secondaryForm.disable();
        else
            this.secondaryForm.enable();
    }

    navigateToRoute(isReRoute?: boolean) {
        if (isReRoute)
            this.router.navigate(['./dashboard/incidents/secondary-forms/add', { incidentId: this.incidentId, incidentFormId: this.incidentFormId, formDetailId: this.secondaryFormDetailId }]);
        else
            this.router.navigate(['./dashboard/incidents/secondary-forms', { incidentId: this.incidentId }]);
    }
}