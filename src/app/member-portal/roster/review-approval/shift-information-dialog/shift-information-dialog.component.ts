import { Component, Inject } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'review-approval-shift-information-dialog',
    templateUrl: './shift-information-dialog.component.html'
})

export class ShiftInformationDialogComponent {

    public displayData: any;

    constructor(private blockUIService: UILoaderService
        , private _dataService: DataService
        , private notificationService: NotificationHandlerService
        , public dialogRef: MatDialogRef<ShiftInformationDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private configService: Configuration) {
        this.retrieveShiftWarnings();
    }


    public retrieveShiftWarnings() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.rosterController + 'GetShiftWarnings';
        const params = { 'shiftId': parseInt(this.data.id) };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null && !data.isError) {
                    const response = data.returnObject;
                    if (response) { this.displayData = response; }
                    else { this.notificationService.error(null); }
                }
                else { this.notificationService.error(data.messages[0].description); }
            }, error => { this.notificationService.error(null); });
    }

}