import { Component, Input, OnInit } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from '../../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { StorageHandlerService } from '../../../../../../shared/services/global/storagehandler.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { ClientAdressAddDialogComponent } from '../add-dialog/client-address-add-dialog.component';
import { ActivatedRoute } from '@angular/router';

@Component({
    selector: 'client-address-landing-component',
    templateUrl: './client-address-landing.component.html'
})

export class ClientAdressLandingComponent implements OnInit {

    @Input() clientData: any;
    public clientId: number = 0;
    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;
    public data: any;
    public formStatus = [{ name: 'Active', isActive: true }, { name: 'Inactive', isActive: false }];
    public isLoading: boolean = false;

    private languageFileObject: any;

    constructor(public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private addressAddDialog: MatDialog
        , private confirmationDialog: MatDialog
        , private route : ActivatedRoute
        , private storageService: StorageHandlerService) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.languageFileObject = configService.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.loadGoogleAPIScript();
    }

    ngOnInit(): void {
        this.retrieveAddress();
    }

    loadGoogleAPIScript() {
        const script = document.createElement('script')
        script.src = this.configService.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
        document.head.append(script);
    }

    retrieveAddress() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientAddressController + 'GetClientAddresses';
        const params: any = { clientId: this.clientId };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe()
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject;
                        this.gridData = process(this.data, this.state);
                        this.blockUIService.stopBlockUILoader();
                    }
                }
                else { this.notificationService.error(null);this.blockUIService.stopBlockUILoader(); }
            }, () => { this.notificationService.error(null);this.blockUIService.stopBlockUILoader(); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.data, this.state);
    }

    openDialog(dataItem = null) {
        if (dataItem != null) {
            var n = dataItem.addressDetails.address.lastIndexOf('/');
            if (n != -1) {
                var unitVal = dataItem.addressDetails.address.substring(0, n);
                dataItem.addressDetails.subpremise = unitVal;
            }
        }
        const dialogRef = this.addressAddDialog.open(ClientAdressAddDialogComponent, { data: { 'clientId': this.clientId, 'dataItem': dataItem }, width: '48%',
        panelClass: 'responsive-dialog',
        height: '100%',
        position: { right: '0', top: '0' } });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.retrieveAddress();
            dialogRef.close();
        });
    }

    removeConfirmation(dataItem) {
        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.ClientManage.ClientAddress.Landing.DeleteConfirmationDialog.Message,
            buttonOne: this.languageFileObject.default.App.Dashboard.ClientManage.ClientAddress.Landing.DeleteConfirmationDialog.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.ClientManage.ClientAddress.Landing.DeleteConfirmationDialog.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => { if (res) { this.removeAddress(dataItem.id); } });
    }

    removeAddress(id) {        
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientAddressController + 'RemoveClientAddressById';        
        const urlWithQueryParam = `${actionUrl}?id=${id}`;
        this._dataService.add<any>(urlWithQueryParam, null)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        var deleteMsg = { customDisplayMsg: this.languageFileObject.default.App.Dashboard.ClientManage.ClientAddress.Landing.Grid.RetiredMsg, title: this.languageFileObject.default.Shared.ToastrMessages.Title.info };
                        this.notificationService.sucess(deleteMsg);
                        this.retrieveAddress();
                    }
                    else { this.notificationService.error(null); }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }
}