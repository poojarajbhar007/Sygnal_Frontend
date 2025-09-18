import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';

@Component({
    selector: 'app-client-search-dialog',
    templateUrl: './client-search-dialog.component.html',
})

export class ClientSearchDialogComponent implements OnInit {

    private clientId = 0;

    public clients = [];

    public isAllChecked = false;

    public gridData: GridDataResult;
    public state: State = { skip: 0, take: 10 };
    public paginationConfig: PagerSettings;

    onAdd = new EventEmitter();

    private languageFileObject: any;

    constructor(public dialogRef: MatDialogRef<ClientSearchDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , private paginationService: PaginationConfigService) {
        this.languageFileObject = configService.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.clientId = data.clientId;
        this.retrieveData();
    }

    ngOnInit(): void { }

    retrieveData() {
        this.blockUIService.startBlockUILoader();
        const endpointUrl: string = this.configService.debtorController + 'GetDebtorSearch';

        const param = { clientId: Number(this.clientId) };

        this._dataService.getAllByGet<any>(endpointUrl, param)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError && data.returnObject !== null) {
                        this.clients = data.returnObject;
                        this.bindData();
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                () => { this.notificationService.error(null); });
    }

    bindData() {
        this.clients.map(a => { a.isSelected = false; a.debtorId = a.id, a.clientId = this.clientId });
        this.gridData = process(this.clients, this.state);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.clients, this.state);
    }

    add() {
        const model = this.clients.filter(a => a.isSelected === true);
        if (model.length > 0) {
            this.blockUIService.startBlockUILoader();
            const actionUrl = this.configService.debtorController + 'SaveClientDebtors';
            this._dataService.add<any>(actionUrl, model)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data !== null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.onAdd.emit(data.returnObject);
                        }
                        else { this.notificationService.error(null); }
                    }
                    else { this.notificationService.error(null); }
                }, () => { this.notificationService.error(null); });
        }
        else {
            this.notificationService.warning({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.ClientManage.ClientDebtor.Dialog.ValidationMsg, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Warning });
        }
    }

    closeDialog() { this.dialogRef.close(); }
}