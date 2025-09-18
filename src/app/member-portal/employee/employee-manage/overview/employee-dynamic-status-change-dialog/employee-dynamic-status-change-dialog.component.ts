import { Component, EventEmitter, OnInit } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { IReferenceData, ReferenceDataTypes } from '../../../../../../shared/models/reference-data.model';
import { LookupDetails } from '../../../../../../shared/models/lookup-model-general';
import { UntypedFormBuilder, FormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { CustomValidators } from '../../../../../../shared/services/validators/custom-validators';
import { StatusType } from '../../../../../../shared/constants/constant';

@Component({
    selector: 'employee-dynamic-status-change-dialog-component',
    templateUrl: './employee-dynamic-status-change-dialog.component.html'
})
export class EmployeeDynamicStatusChangeDialogComponent implements OnInit {

    public employeeId: any;
    public employeeDynamicStatusForm: UntypedFormGroup;
    public currentEmployeeStatus: any;
    public employeeDynamicStatusList: LookupDetails[];
    onStatusSave = new EventEmitter();

    constructor(public dialog: MatDialogRef<EmployeeDynamicStatusChangeDialogComponent>, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, private formsHandler: FormHandlerService
        , private fb: UntypedFormBuilder) { }

    ngOnInit(): void {
        this.intializeComponents();
        this.getStatusDetails();
    }

    intializeComponents() {

        this.employeeDynamicStatusForm = new UntypedFormGroup({});
        this.employeeDynamicStatusForm = this.fb.group({
            statusId: ['', CustomValidators.invalidValueValidator]
        });

        /*if (this.currentEmployeeStatus) {
            this.employeeDynamicStatusForm.get('statusId').patchValue(this.currentEmployeeStatus.value);
        }*/
        //else
        this.employeeDynamicStatusForm.get('statusId').patchValue(0);
    }

    getStatusDetails() {

        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.dynamicStatusController + 'GetStatus';
        var param = {
            statusTypeId: StatusType.EmployeeStatus,
            currentStatusId: this.currentEmployeeStatus ? this.currentEmployeeStatus.value : 0
        };

        this._dataService.getAllByPost<any>(endpointUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {

                    if (!data.isError && data.returnObject !== null) {

                        this.employeeDynamicStatusList = data.returnObject;
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            }, () => { this.notificationService.error(null); });
    }

    bindDataToBeSaved() {
        var saveData = this.employeeDynamicStatusForm.getRawValue();
        var saveDataObj = {};

        saveDataObj = saveData;
        saveDataObj['employeeId'] = Number(this.employeeId);
        return saveDataObj;
    }

    updateEmployeeStatus() {

        this.formsHandler.formValidation(this.employeeDynamicStatusForm);
        if (this.employeeDynamicStatusForm.valid) {

            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.employeeController + 'UpdateEmployeeStatus';

            const params = this.bindDataToBeSaved();
            this._dataService.getAllByPost<any>(actionUrl, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError && data.returnObject !== null) {
                            this.notificationService.sucess();
                            this.dialog.close();
                            this.onStatusSave.emit(data.returnObject);
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }, () => { this.notificationService.error(null); this.dialog.close();});
                
        }
        
    }
}

