import { Component, Inject } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { DatePipe } from '@angular/common';
import { Constants, UserProfilePictureStatus } from '../../../../../shared/constants/constant';
import moment from 'moment';

@Component({
    selector: 'app-employee-profile-picture-approval-dialog',
    templateUrl: './employee-profile-picture-approval-dialog.component.html'
})


export class EmployeeProfilePictureApprovalDialogComponent {

    public formGroup = new UntypedFormGroup(
        {
            id: new UntypedFormControl(),
            code: new UntypedFormControl(),
            userName: new UntypedFormControl(),
            updatedOn: new UntypedFormControl(),
            imageUrl: new UntypedFormControl(),
            comment: new UntypedFormControl(''),
            statusId: new UntypedFormControl(),
            status: new UntypedFormControl(),
            isLatest: new UntypedFormControl(),
            userId: new UntypedFormControl()
        }
    );

    languageFileObject: any;
    isShowComment = false;
    profileImageStatus = UserProfilePictureStatus;

    constructor(public dialog: MatDialogRef<EmployeeProfilePictureApprovalDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService, private configs: Configuration
        , private blockUIService: UILoaderService
        , private notificationService: NotificationHandlerService
        , public datepipe: DatePipe
    ) {
        this.languageFileObject = configs.languageFileObject;
        this.retrieveProfileImage();
    }

    retrieveProfileImage() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.userController + 'GetProfilePictureById';
        const params = { 'id': this.data.id }
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const dataReturn = data.returnObject;
                        dataReturn.updatedOn = dataReturn.updatedDate !== null ? moment(dataReturn.updatedDate).utcOffset(0, true) : moment(dataReturn.createdDate).utcOffset(0, true);
                        dataReturn.updatedOn = this.datepipe.transform(new Date(dataReturn.updatedOn), Constants.DATE_TIME_FMT);
                        dataReturn.code = dataReturn.employeeId;
                        this.formGroup.patchValue(dataReturn);
                        if (dataReturn.statusId !== UserProfilePictureStatus.Pending) { this.formGroup.disable(); }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    approve() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.userController + 'ApproveProfilePicture';
        this.isShowComment = false;
        this.formGroup.get('comment').clearValidators();
        this.formGroup.get('comment').reset();
        const params = this.formGroup.value;
        this._dataService.update<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.ApproveMessage, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                        this.dialog.close();
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    reject() {
        this.formGroup.get('comment').setValidators([Validators.required]);
        this.formGroup.get('comment').markAsPristine();


        this.isShowComment = true;
        if (this.validate()) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.userController + 'RejectProfilePicture';
            const params = this.formGroup.value;
            this._dataService.update<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Employee.UserProfilePictureStatus.Approval.Message.Rejected, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                            this.dialog.close();
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                    error => () => {
                        this.notificationService.error(null);
                    });
        }
    }

    validate(): boolean {
        if (this.formGroup.valid && this.formGroup.get('comment').value == null) {
            this.formValidation(this.formGroup);
            return false;
        }
        return this.formGroup.valid;
    }

    formValidation(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.formValidation(control); }
        });
    }

}