import { Component, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Location } from '@angular/common';

@Component({
    selector: 'app-hr-form-manage',
    templateUrl: './hr-form-manage.component.html',
    styleUrls: ['./hr-form-manage.component.scss']
})
export class HrFormManageComponent implements OnInit {

    formGroup: UntypedFormGroup;
    currentUserId: string;
    currentEmployeeId: number = 0;
    hrFormHeaderId: number = 0;
    currentHrFormHeader: any = {};
    isViewMode: boolean = true;
    isFormSubmitted: boolean = false;
    isSaveClicked: boolean = false;
    modificationAllowed: boolean = false;

    constructor(private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private storageUser: StorageUserDetailsHandlerService,
        private route: ActivatedRoute,
        private location: Location) { }

    ngOnInit(): void {

        this.formGroup = new UntypedFormGroup({});

        this.route.params.subscribe(params => {
            this.hrFormHeaderId = params['hrFormHeaderId'];
            this.currentEmployeeId = params['employeeId'];
            this.currentUserId = params['userId'];
        });

        if (this.hrFormHeaderId) {
            this.isViewMode = true;
            this.changeFormEnableStatus();
            this.getEmployeeItemHrForm();
        }

        this.handlePermission();
    }

    getEmployeeItemHrForm() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.hrFormController + this.configService.getEmployeeItemHrForm;
        const params: any = {
            "id": this.hrFormHeaderId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.currentHrFormHeader = data.returnObject;
                        this.isFormSubmitted = this.currentHrFormHeader.employeeHrFormHeaderStatusId == 2 ? true : false; // 2 = Complete
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

    saveHrFormDetails(isSubmit: boolean) {
        if (isSubmit) {
            this.validateAllFormFields(this.formGroup);
            this.isSaveClicked = true;
        }
        if (this.formGroup.valid || !isSubmit) {
            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.hrFormController + this.configService.saveHrForm;

            let obj: any = this.formGroup.getRawValue();
            const dynamicFormData = obj;
            dynamicFormData.formHeaderSection.forEach(section => {
                section.formHeaderViewSectionComponent.forEach(component => {
                    component.branchingSectionComponents = [];
                });
            });

            let formValues: any = dynamicFormData;

            let employeeHrFormHeader: any = {};
            employeeHrFormHeader.isSubmit = isSubmit;
            employeeHrFormHeader.id = this.hrFormHeaderId;
            employeeHrFormHeader.employeeId = this.currentEmployeeId;
            employeeHrFormHeader.formHeaderAnswersId = this.currentHrFormHeader.formHeaderAnswersId;

            employeeHrFormHeader.formHeaderView = {};
            employeeHrFormHeader.formHeaderView.id = formValues.id ? formValues.id : 0;
            employeeHrFormHeader.formHeaderView.formHeaderId = formValues.formHeaderId;
            employeeHrFormHeader.formHeaderView.formHeaderSection = formValues.formHeaderSection;

            this._dataService.getAllByPost<any>(actionUrl, employeeHrFormHeader)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data !== null) {
                        if (!data.isError) {
                            this.currentHrFormHeader = data.returnObject;
                            this.isViewMode = true;
                            this.changeFormEnableStatus();
                            this.isFormSubmitted = this.currentHrFormHeader.employeeHrFormHeaderStatusId === 2 ? true : false; // 2 = Complete

                            this.notificationService.sucess(null);

                            if (this.isFormSubmitted) window.location.reload();
                        }
                        else {
                            this.notificationService.error(null);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                },
                    error => {
                        this.notificationService.error(null);
                    });
        }
        else {
            this.validateAllFormFields(this.formGroup);
        }
    }

    cancel() {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.hrFormController + 'Cancel';
        const params = { HrFormId: this.hrFormHeaderId, formHeaderAnswerId: this.currentHrFormHeader.formHeaderAnswersId };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) { this.notificationService.sucess(); }
                    else { this.notificationService.error(data.messages[0].description); }
                    setTimeout(function () { window.location.reload(); }, 2000);
                }
            }, error => () => { console.log('error'); this.notificationService.error(null); });
    }

    validateAllFormFields(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.validateAllFormFields(control); }
        });
    }

    edit() {
        this.isViewMode = false;
        this.changeFormEnableStatus();
    }

    changeFormEnableStatus() {
        if (this.isViewMode) {
            this.formGroup.disable();
        }
        else {
            this.formGroup.enable();
        }
    }

    navigateToRoute() {
        this.location.back();
    }

    handlePermission() {

        this.modificationAllowed = true;
    }

}
