import { Component, Inject } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import moment from 'moment';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';

@Component({
    selector: 'app-create-time-off-dialog',
    templateUrl: './create-time-off-dialog.component.html',
    styleUrls: ['./create-time-off-dialog.component.scss']
})
export class CreateTimeOffDialogComponent {
    public leaveTypes: any;
    public formControl: UntypedFormGroup;
    public employeeId: any;
    private languageFileObject: any;
    minDate: Date = new Date(new Date().setHours(0, 0, 0, 0));
    public teamMemberTypeId: number;
    public defaultLeaveType = {
        name: '------ Select Leave Type -------',
        value: null
    };

    constructor(private dialogRef: MatDialogRef<CreateTimeOffDialogComponent>, private dialog: MatDialog,
        @Inject(MAT_DIALOG_DATA) public data: any, private blockUIService: UILoaderService, private configs: Configuration,
        private notificationService: NotificationHandlerService,
        private _dataService: DataService) {
        this.languageFileObject = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.leaveTypes = this.data.leaveType;
        this.employeeId = this.data.employeeId;
        this.teamMemberTypeId = this.data.teamMemberTypeId;
        this.createForm(); 
    }

    createForm() {
        this.formControl = new UntypedFormGroup({
            leaveTypeId: new UntypedFormControl(null, [Validators.required]),
            startDate: new UntypedFormControl(null, [Validators.required]),
            endDate: new UntypedFormControl(null, [Validators.required]),
            reason: new UntypedFormControl(null, [Validators.required,Validators.maxLength(160)])
        });

    }

    public saveEmployeeTimeOff() {
        if (!this.formControl.invalid) {
            this.blockUIService.startBlockUILoader();
            const leaveTypeId = this.formControl.get('leaveTypeId').value;
            const leaveType = this.leaveTypes.filter(x => x.value == leaveTypeId)[0].name;
            const url = this.configs.employeeTimeOffController + this.configs.saveEmployeeTimeOffWeb;
            var params: any = {
                employeeId: this.employeeId,
                leaveTypeId: leaveTypeId,
                leaveType: leaveType,
                startDate: moment(this.formControl.get('startDate').value).utcOffset(0, true).set({ hour: 0, minute: 0, second: 0 }).format(),
                endDate: moment(this.formControl.get('endDate').value).utcOffset(0, true).set({ hour: 23, minute: 59, second: 0 }).format(),
                reason: this.formControl.get('reason').value
            };

            this._dataService.getAllByPost<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Employee.Timeoff.TimeOffSuccessMsg, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                            this.formControl.reset();
                            this.dialogRef.close();
                        }
                        else {
                            if (data.messages[0].code === "E0060") {
                                this.notificationService.error(this.languageFileObject.default.App.Dashboard.Employee.Timeoff.TimeOffInvalidDateErrorMsg);
                            }
                            else {
                                this.notificationService.error(data.messages[0].description);
                            }
                        }
                        this.blockUIService.stopBlockUILoader();
                    }
                },
                    error => () => {
                        console.log('error');
                        this.notificationService.error(null);
                    });
        }
    }

    showConfirmationDialog() {
        this.formControl.get('leaveTypeId').markAsTouched();
        this.formControl.get('startDate').markAsTouched();
        this.formControl.get('endDate').markAsTouched();
        this.formControl.get('reason').markAsTouched();
        if (!this.formControl.invalid) {
            const ConfirmMsg = this.teamMemberTypeId === 1 ? this.languageFileObject.default.App.Dashboard.Employee.Timeoff.TimeOffConfirmMsgForAdmin
            :this.languageFileObject.default.App.Dashboard.Employee.Timeoff.TimeOffConfirmMsg
            const dialog = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: ConfirmMsg,
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                },
            });

            dialog.afterClosed().toPromise().then((result) => {
                if (result === true) {
                    this.saveEmployeeTimeOff();
                }
            });
        }
    }
}
