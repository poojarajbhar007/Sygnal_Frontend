import { Component, OnInit, Inject } from '@angular/core';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import { MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import moment from 'moment';

@Component({
    selector: 'app-client-statements-create',
    templateUrl: './client-statements-create.component.html',
    styleUrls: ['./client-statements-create.component.scss']
})
export class ClientStatementsCreateComponent implements OnInit {

    public clientId: number = 0;
    public reportGenerateForm: UntypedFormGroup;
    public maxEndDate = new Date();
    public minEndDate = new Date();
    public limitExceeded: boolean = false;
    public isDisabled: boolean = true;

    constructor(
        @Inject(MAT_DIALOG_DATA) public dialogData: any,
        private dialog: MatDialog,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private closeDialog: MatDialogRef<ClientStatementsCreateComponent>
    ) {}

    ngOnInit(): void {
        this.initializeFormControls();
    }

    initializeFormControls() {
        this.reportGenerateForm = new UntypedFormGroup({
            startDate: new UntypedFormControl(null, [Validators.required]),
            endDate: new UntypedFormControl(null, [Validators.required])
        });
    }

    onDateChange() {
        if(this.reportGenerateForm.controls.startDate.value && this.reportGenerateForm.controls.endDate.value) {
            let startDate = new Date(this.reportGenerateForm.controls.startDate.value);
            let endDate = new Date(this.reportGenerateForm.controls.endDate.value);
            let diffDate = Math.floor((Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()) - Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate()) ) /(1000 * 60 * 60 * 24));
            if(diffDate > 45) {
                this.limitExceeded = true;
                this.isDisabled = true;
            } else {
                this.limitExceeded = false;
                this.isDisabled = false;
            }
        }
    }

    showConfirmationDialog() {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: `Are you sure you want to generate the Client Statement for the client between ${moment(this.reportGenerateForm.controls.startDate.value).format("DD-MM-YYYY")} to ${moment(this.reportGenerateForm.controls.endDate.value).format("DD-MM-YYYY")}?`,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {
                this.getClientStatement();
            }
        });
    }

    getClientStatement() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientController + this.configs.downloadClientStatement;
        var params: any = {
            "clientId": parseInt(this.dialogData.clientId),
            "statementStartDate": moment(this.reportGenerateForm.controls.startDate.value).utcOffset(0, true).format(),
            "statementEndDate": moment(this.reportGenerateForm.controls.endDate.value).utcOffset(0, true).format()
          };

          this.dataService.getDocByPost<any>(url, params)
          .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
          .subscribe(data => {
              if (data != null) {
                const fileURL = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
                window.open(fileURL, '_blank');
                this.closeDialog.close();
              }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

}
