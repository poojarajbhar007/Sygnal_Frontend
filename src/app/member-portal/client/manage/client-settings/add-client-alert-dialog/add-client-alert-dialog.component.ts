import { Component, Inject, OnInit } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
    selector: 'app-add-client-alert-dialog',
    templateUrl: './add-client-alert-dialog.component.html',
    styleUrls: ['./add-client-alert-dialog.component.scss']
})
export class AddClientAlertDialogComponent implements OnInit {
    public clientAlertForm: FormGroup;
    private languageFile: any;

    constructor(public dialogRef: MatDialogRef<AddClientAlertDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        public dialog: MatDialog) {
        this.languageFile = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.createForm();
        if (this.data.id) {
            this.bindData();
        }
    }

    bindData() {
        if (this.data) {
            this.blockUIService.startBlockUILoader();
            const url = this.configs.clientController + this.configs.getAlertDetailsById;
            const params = {
                id: this.data.id,
                clientId: this.data.clientId
            }
            this._dataService.getAllByGet<any>(url, params)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (response) {
                                this.bindFormData(response);
                            }
                        }
                        else { this.notificationService.error(data.messages[0].description); }
                    }
                });
        }
    }

    bindFormData(response) {
        this.clientAlertForm.patchValue({
            title: response.title,
            description: response.description
        });
    }

    createForm() {
        this.clientAlertForm = new FormGroup({
            title: new FormControl('', [Validators.required, Validators.maxLength(50)]),
            description: new FormControl('', [Validators.required, Validators.maxLength(1000)])
        });
    }

    public saveOrUpdateClientAlert() {
        if (this.clientAlertForm.valid) {
            this.blockUIService.startBlockUILoader();

            const url = this.configs.clientController + ((this.data.id && this.data.id > 0) ? this.configs.updateClientAlert : this.configs.saveClientAlerts);

            const params = {
                id: this.data?.id ? this.data.id : 0,
                title: this.clientAlertForm.controls.title.value,
                description: this.clientAlertForm.controls.description.value,
                clientId: this.data.clientId
            };

            const request$ = this.data.id > 0
                ? this._dataService.put<any>(url, params)
                : this._dataService.add<any>(url, params);

            request$
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            const response = data.returnObject;
                            if (response) {
                                const successMessage = this.data.id > 0
                                    ? this.languageFile.default.Shared.ToastrMessages.Message.UpdateMessage
                                    : this.languageFile.default.Shared.ToastrMessages.Message.SuccessMessage;

                                this.notificationService.sucess({ customDisplayMsg: successMessage, title: "" });
                                this.dialogRef.close();
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                });
        }
        else {
            this.notificationService.error(this.languageFile.default.Shared.CommonErrorMessage.InvalidForm);
        }
    }
}  
