import { Component, EventEmitter, Inject } from '@angular/core';
import { FormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'payroll-time-sheet-time-zone-dialog',
    templateUrl: './payroll-time-sheet-time-zone-dialog.component.html'
})
export class PayrollTimeSheetTimeZoneDialogComponent extends FormHandlerService  {

    private state: any;
    private languageFileObject: any;

    public timeZones = [];
    public formGroup: FormGroup;
    onAdd = new EventEmitter();


    constructor(public dialogRef: MatDialogRef<PayrollTimeSheetTimeZoneDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
    ) {
        super();
        this.languageFileObject = configService.languageFileObject;
        this.formGroup = data.formGroup;
        this.timeZones = data.timeZones;
        this.state = data.state;
        this.formGroup.get('timeZoneId').setValidators(Validators.required);
        this.formGroup.markAsUntouched();
        this.formGroup.updateValueAndValidity();
    }

    download() {
        if (this.formGroup.valid) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.backgroundTaskController + 'DownloadPayrollTimeSheet';
            const params = { ...this.formGroup.getRawValue(), ...this.state };
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.formGroup.get('timeZoneId').clearValidators();
                            this.formGroup.get('timeZoneId').setValue(null);
                            this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.PayRoll.TimeSheet.DownloadDialog.SuccessMessage, title: "" });
                            this.onAdd.emit(data.returnObject);
                        }
                    }
                    else { this.notificationService.error(null); this.onAdd.emit(data.returnObject); }
                }, () => { this.notificationService.error(null); this.onAdd.emit();});
        }
        else this.formValidation(this.formGroup);
    }

    close() {
        this.formGroup.get('timeZoneId').clearValidators();
        this.formGroup.get('timeZoneId').setValue(null);
        this.dialogRef.close();
    }

}