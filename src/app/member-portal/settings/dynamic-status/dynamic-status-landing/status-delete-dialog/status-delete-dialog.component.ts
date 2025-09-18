
import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { UntypedFormBuilder, UntypedFormGroup, Validators } from '@angular/forms';
import { CustomValidators } from '../../../../../../shared/services/validators/custom-validators';

@Component({
    selector: 'status-delete-dialog',
    templateUrl: './status-delete-dialog.component.html'
})

export class StatusDeleteDialogComponent implements OnInit {

    public statusList: any[] = [];
    public statusTypeId: number;
    public statusDeleteForm: UntypedFormGroup;
    public statusToBeDeleted: number;
    public isRecordsAssociated: boolean;
    public isStatusAssociatedWithToBeDeletedStatus: boolean;
    private languageFile: any;

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<StatusDeleteDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private fb: UntypedFormBuilder
    ) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {

        this.statusDeleteForm = this.fb.group({
            statusToBeReplacedBy: [0, CustomValidators.invalidValueValidator],
        });

        this.loadActiveStatusList();
    }

    loadActiveStatusList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + "GetReplaceableStatusDetails";
        const params = {
            statusToBeDeleted: this.statusToBeDeleted,
            statusTypeId: this.statusTypeId
        };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.statusList = data.returnObject;                          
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

    bindDataToBeSaved() {
        var saveData = this.statusDeleteForm.getRawValue();
        var saveDataObj = {};
        saveDataObj = saveData;
        saveDataObj['statusToBeDeleted'] = this.statusToBeDeleted;
        saveDataObj['StatusTypeId'] = this.statusTypeId;
        return saveDataObj;
    }

    deleteStatus() {
        this.formHandlerService.formValidation(this.statusDeleteForm);
        if (this.statusDeleteForm.valid) {

            this.blockUIService.startBlockUILoader();
            const url = this.configs.dynamicStatusController + "DeleteDynamicStatus";
            const params = this.bindDataToBeSaved();           

            this._dataService.getAllByPost<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            let response = data.returnObject;

                            if (response) {
                                this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.DynamicStatus.Landing.DeleteSuccessMsg, title: '' });
                                this.dialogRef.close({ event: 'Cancel', data: this.statusToBeDeleted });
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
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}