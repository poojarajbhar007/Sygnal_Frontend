import { Component, EventEmitter, OnInit, Inject } from '@angular/core';
import { FormGroup, FormControl, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { ActivatedRoute } from '@angular/router';
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from "underscore";
import { ClientTypes } from '../../../roster-view/base-components/scheduler/constants';
import { IReferenceData } from 'src/shared/models/reference-data.model';


@Component({
    selector: 'app-cancel-shift-dialog',
    templateUrl: './cancel-shift-dialog.component.html',
    styleUrls: ['./cancel-shift-dialog.component.scss']
})
export class CancelShiftDialogComponent implements OnInit {
    public clientTypes = ClientTypes; 

    public formGroup: FormGroup;
    public cancellationReasons = [];
    public isOtherFieldEnabled: boolean = false;
    private languageFile: any;
    public clientTypeId: number;
    public isBillableShift: boolean = false;

    onAdd = new EventEmitter();

    constructor(
        public dialogRef: MatDialogRef<CancelShiftDialogComponent>,
        private notificationService: NotificationHandlerService,
        private configs: Configuration,
        private confirmationDialog: MatDialog,
        private route: ActivatedRoute,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
        this.clientTypeId = this.data.clientTypeId > 0 ? this.data.clientTypeId : this.data.clientType == "Not Billable" ? 6 : 0 ;
        this.isBillableShift = this.data.isBillableShift;
    }

    ngOnInit(): void {
        this.initializeForm();
        this.cancellationReasons= this.data.reasons;
        if(this.isBillableShift){
            this.cancellationReasons = _.where(this.cancellationReasons, { filterId: 1 }) as IReferenceData[];
        }
        let index = this.cancellationReasons.findIndex(item => item.name === this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.CancelShiftDialog.OtherCancellationReason);
        if (index !== -1) {
            let [item] = this.cancellationReasons.splice(index, 1);
            this.cancellationReasons.push(item);
        }
    }

    initializeForm() {
        this.formGroup = new FormGroup({
            chargeable: new FormControl(false),
            payable: new FormControl(false),
            reason: new FormControl(null, [Validators.required]),
            other: new FormControl(null),
        });
    }

    closeDialog() { this.dialogRef.close({ event: 'Cancel' }); }

    cancelShiftConfirmation() {
        this.formGroup.markAllAsTouched();
        if(this.formGroup.valid) {
            let modelObject = {
                message: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.CancelShiftDialog.ConfirmationMsg,
                buttonOne: "Yes",
                buttonTwo: "No",
            };
            const dialogRef = this.confirmationDialog.open(
                ConfirmationDialogComponent,
                {
                    data: modelObject,
                    disableClose: true,
                    width: "330px",
                    panelClass: "hcc-cd",
                }
            );
            dialogRef
                .afterClosed()
                .toPromise()
                .then((res) => {
                    if (res) {
                        const val = this.formGroup.getRawValue();
                        val.eventScheduleId = this.data.eventScheduleId;
                        this.onAdd.emit(val);
                        this.closeDialog();
                    }
                });
        } else {
            this.notificationService.error(this.formGroup.controls.other.hasError('maxlength') ? this.languageFile.default.Shared.CommonErrorMessage.ExceedLimit.replace('{0}','120') : this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.CancelShiftDialog.ReasonValidationMsg);
        }
    }

    reasonSelect(value) {
        if (value === "7") {
            this.formGroup.controls.other.enable();
            this.formGroup.controls.other.setValidators([Validators.required, Validators.maxLength(120)]);
            this.isOtherFieldEnabled = true;
        } else {
            this.formGroup.controls.other.disable();
            this.formGroup.controls.other.clearValidators();
            this.isOtherFieldEnabled = false;
        }
        this.formGroup.updateValueAndValidity();
    }
}
