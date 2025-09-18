import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormGroup } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Location } from '@angular/common';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'app-rfi-form-manage',
    templateUrl: './rfi-form-manage.component.html',
    styleUrls: ['./rfi-form-manage.component.scss']
})
export class RfiFormManageComponent implements OnInit {

    formGroup: UntypedFormGroup;
    currentUserId: string;
    currentEmployeeId: number = 0;
    rfiFormHeaderId: number = 0;
    currentRfiFormHeader: any = {};
    isViewMode: boolean = true;
    isFormSubmitted: boolean = false;
    isSaveClicked: boolean = false;
    modificationAllowed: boolean = false;

    constructor(public dialog: MatDialogRef<RfiFormManageComponent>,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private storageUser: StorageUserDetailsHandlerService,
        private route: ActivatedRoute,
        private location: Location,
        @Inject(MAT_DIALOG_DATA) public dialogData: any) { }

    ngOnInit(): void {

        this.formGroup = new UntypedFormGroup({});
        
        this.rfiFormHeaderId = this.dialogData.formHeaderId;
        this.currentEmployeeId = this.dialogData.employeeId;
        this.currentUserId = this.dialogData.userId;

        if (this.dialogData.formHeaderId) {
            this.isViewMode = true;
            this.changeFormEnableStatus();
            this.getEmployeeRfiForm();
        }

        this.handlePermission();
    }

    getEmployeeRfiForm() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.rfiFormController + this.configService.getEmployeeRfiForm;
        const params: any = {
            "id": this.rfiFormHeaderId
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.currentRfiFormHeader = data.returnObject;
                        this.isFormSubmitted = this.currentRfiFormHeader.employeeRfiFormHeaderStatusId == 2 ? true : false; // 2 = Complete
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

    saveRfiFormDetails(isSubmit: boolean) {
        if (isSubmit) {
            this.validateAllFormFields(this.formGroup);
            this.isSaveClicked = true;
        }
        if (this.formGroup.valid || !isSubmit) {
            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.rfiFormController + this.configService.saveRfiForm;

            let obj: any = this.formGroup.getRawValue();
            const dynamicFormData = obj;
            dynamicFormData.formHeaderSection.forEach(section => {
                section.formHeaderViewSectionComponent.forEach(component => {
                    component.branchingSectionComponents = [];
                });
            });

            let formValues: any = dynamicFormData;

            let employeeRfiFormHeader: any = {};
            employeeRfiFormHeader.isSubmit = isSubmit;
            employeeRfiFormHeader.id = this.rfiFormHeaderId;
            employeeRfiFormHeader.employeeId = this.currentEmployeeId;
            employeeRfiFormHeader.formHeaderAnswersId = this.currentRfiFormHeader.formHeaderAnswersId;

            employeeRfiFormHeader.formHeaderView = {};
            employeeRfiFormHeader.formHeaderView.id = formValues.id ? formValues.id : 0;
            employeeRfiFormHeader.formHeaderView.formHeaderId = formValues.formHeaderId;
            employeeRfiFormHeader.formHeaderView.formHeaderSection = formValues.formHeaderSection;

            this._dataService.getAllByPost<any>(actionUrl, employeeRfiFormHeader)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data != null) {
                        if (!data.isError) {
                            this.currentRfiFormHeader = data.returnObject;
                            this.isViewMode = true;
                            this.changeFormEnableStatus();
                            this.isFormSubmitted = this.currentRfiFormHeader.employeeRfiFormHeaderStatusId == 2 ? true : false; // 2 = Complete

                            this.notificationService.sucess(null);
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

    validateAllFormFields(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.validateAllFormFields(control); }
        });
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

        if (this.storageUser.getLoggedInUserID() == this.currentUserId) {
            this.modificationAllowed = true;
        }
        else {
            this.modificationAllowed = false;
        }
    }

}
