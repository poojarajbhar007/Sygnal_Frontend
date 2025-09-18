import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';


@Component({
    selector: 'app-shift-client-location-dialog',
    templateUrl: './shift-client-location-dialog.component.html',
    styleUrls: ['./shift-client-location-dialog.scss']
})

export class ShiftClientLocationDialogComponent implements OnInit {

    public clients = [];
    public selectedAddress;

    onAdd = new EventEmitter();

    public  languageFile: any;

    constructor(public dialogRef: MatDialogRef<ShiftClientLocationDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService) {
        this.languageFile = configService.languageFileObject;
    }
    ngOnInit(): void {
        this.getLocations();
    }

    getLocations() {
        if (this.data.clients.length > 0) {
            const model = this.data.clients.map(a => a.userId);
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.rosterController + 'GetClientAddressesByClients';
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            data.returnObject.map((a) => { a.clientAddresses.map(s => s.isSelected = false); });
                            this.clients = data.returnObject;
                        }
                        else { this.notificationService.error(null); }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
    }

    checkBoxChange(e, item) {
        if (e.checked) {
            this.selectedAddress = item;
            this.clients.map((a) => {
                a.clientAddresses.map(s => { if (s.id != item.id) { s.isSelected = false } })
            });
        }
        else { this.selectedAddress = undefined; }
    }

    public AddAddress() {
        if (this.selectedAddress !== undefined && this.selectedAddress !== null) {
            this.selectedAddress.addressDetails.id = 0;
            this.onAdd.emit(this.selectedAddress);
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.EventCreateFormLabels.LocationDialog.WarningMsg);
        }
    }

}