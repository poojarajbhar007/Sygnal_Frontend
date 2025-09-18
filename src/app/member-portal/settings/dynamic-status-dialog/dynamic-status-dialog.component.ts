import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { config } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { CustomValidators } from '../../../../shared/services/validators/custom-validators';
import { Configuration } from '../../../../shared/utilities/configuration';

@Component({
  selector: 'app-dynamic-status-dialog',
  templateUrl: './dynamic-status-dialog.component.html',
  styleUrls: ['./dynamic-status-dialog.component.scss']
})
export class DynamicStatusDialogComponent implements OnInit {
    public currentStatusId: number = 0;
    public statusTypeId: number;
    public id: number;
    public dform: UntypedFormGroup;
    public statusList: any[] = [];

    constructor(public dialog: MatDialogRef<DynamicStatusDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private formsHandler: FormHandlerService
        , private fb: UntypedFormBuilder) {
        this.currentStatusId = data.currentStatusId;
        this.statusTypeId = data.statusTypeId;
        this.id = data.id;
    }

    ngOnInit(): void {
        this.initForm();
        this.getStatusList();
    }

    initForm() {
        this.dform = new UntypedFormGroup({
            id: new UntypedFormControl(this.id),
            statusTypeId: new UntypedFormControl(this.statusTypeId),
            status: new UntypedFormControl(null, Validators.required)            
        });
    }

    getStatusList() {
        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.dynamicStatusController + 'GetStatus';

        const param = {
            id: Number(this.id),
            currentStatusId: this.currentStatusId,
            statusTypeId: this.statusTypeId
        };

        this._dataService.getAllByPost<any>(endpointUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.statusList = data.returnObject;
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
        () => { this.notificationService.error(null); });
    }

    save() {
        if (this.dform.valid) {
            this.blockUIService.startBlockUILoader();
            const endpointUrl: string = this.configService.dynamicStatusController + 'Update';

            const model = this.dform.getRawValue();
            let saveObj = this.dataToBeSave(model);
            this._dataService.add<any>(endpointUrl, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.currentStatusId = Number(data.returnObject);
                            this.dialog.close(model.status);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                        this.dialog.close();
                    }
                },
                () => { this.notificationService.error(null); this.dialog.close(); });
        }
        else {
            this.formsHandler.formValidation(this.dform);           
        }
    }

    dataToBeSave(data: any) {
        var obj = {};
        obj = data;
        obj['statusId'] = data.status != undefined ? data.status.value : 0;
        return obj;
    }

    close() {
        this.dialog.close();
    }

}
