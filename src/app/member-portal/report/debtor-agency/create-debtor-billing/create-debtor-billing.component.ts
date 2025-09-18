import { Component, Inject, OnInit } from '@angular/core';
import { DebtorBillingType } from './models/debtor-billing-type';
import { DataService } from 'src/shared/services/global/data.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { finalize } from 'rxjs/operators';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import * as _ from 'underscore';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

@Component({
    selector: 'app-debtor-billing',
    templateUrl: './create-debtor-billing.component.html',
    styleUrls: ['./create-debtor-billing.component.scss']
})
export class CreateDebtorBillingComponent implements OnInit {
    private submitCallback;
    public selectedTabIndex = 0;

    public generationBillingType = DebtorBillingType.Generation;
    public exportBillingType = DebtorBillingType.Export;

    clientList: any = [];
    customFlagsList: any[] = [];

    public clientTypes: LookupDetails[];
    subsidiryList: any[] = [];
    public title: string = 'App.Dashboard.Roster.DebtorBillingExport.DebtorBillingGeneration';
    public clientCategories;

    constructor(private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private _dialogRef: MatDialogRef<CreateDebtorBillingComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any) {
        this.submitCallback = data.submitCallback;
        this.clientTypes = data.clientTypes;
        this.subsidiryList = data.subsidiryList;
        this.clientCategories = data.clientCategories;
    }

    ngOnInit(): void {
        this.loadData();
    }

    onTabChanged(event) {
        this.selectedTabIndex = event.index;
        this.title = this.selectedTabIndex == DebtorBillingType.Generation ? 'App.Dashboard.Roster.DebtorBillingExport.DebtorBillingGeneration' :
            'App.Dashboard.Roster.DebtorBillingExport.DebtorBillingExport';
    }

    loadData() {
        this.getClientList();
    }

    getClientList() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientController;
        const params: any = {};
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientList = data.returnObject;
                        this.clientList.unshift({ client: 'All', id: -1 });
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            },
                error => {
                    this.notificationService.error(null);
                });
    }

    successFormSubmission() {
        if (!!this.submitCallback) {
            this.submitCallback(true);
        }
        this._dialogRef.close();
    }
}