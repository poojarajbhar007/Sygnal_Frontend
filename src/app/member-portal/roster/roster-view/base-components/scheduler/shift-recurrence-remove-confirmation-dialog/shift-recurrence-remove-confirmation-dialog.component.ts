import { Component, EventEmitter, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';

@Component({
    selector: 'shift-recurrence-remove-confirmation-dialog',
    templateUrl: './shift-recurrence-remove-confirmation-dialog.component.html',
    styleUrls: ['./shift-recurrence-remove-confirmation-dialog.component.scss']
})

export class ShiftRecurrenceRemoveConfirmationDialogComponent {

    public toggleValue = '1';
    private languageFile: any;
    onRecurrenceDelete = new EventEmitter();

    constructor(private blockUIService: UILoaderService,
        public dialogRef: MatDialogRef<ShiftRecurrenceRemoveConfirmationDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private configService: Configuration,
        private _dataService: DataService,
        private notificationService: NotificationHandlerService,
        private configs: Configuration
    ) {
        this.languageFile = configs.languageFileObject;
    }

    remove() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.rosterController + 'DeleteShiftRecurrences';
        const params = { 'deleteOption': parseInt(this.toggleValue), 'shiftIdToBeDeleted': this.data.eventId, 'deletionStartDate': moment(this.data.startDate).utcOffset(0, true).format() };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null && !data.isError) {
                    const response = data.returnObject;
                    if (response) {
                        const msg = {
                            customDisplayMsg: this.languageFile.default.App.Dashboard.Roster.RecurrenceDeleteSuccessMessage,
                            title: this.languageFile.default.Shared.ToastrMessages.Title.Success
                        };
                        this.notificationService.sucess(msg);
                        this.onRecurrenceDelete.emit(true);
                        this.dialogRef.close({ event: 'Cancel' });
                    }
                    else {
                        this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.RecurrenceDeleteFailedMessage);
                    }
                }
                else {
                    this.notificationService.error(data.messages[0].description);
                    if (data.messages[0].code === "E0045") {
                        this.dialogRef.close({ event: 'Already processed error', isError: true });
                    }
                }
            }, error => { this.notificationService.error(null); });
    }
}