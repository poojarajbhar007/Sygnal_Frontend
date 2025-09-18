import { Component, EventEmitter, Inject, OnInit, OnDestroy } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { debounceTime, distinctUntilChanged, finalize } from 'rxjs/operators';
import { ClientTypes } from "../../../../roster/roster-view/base-components/scheduler/constants";
import * as _lodash from 'lodash';
import * as _ from 'underscore';
import { Subject, Subscription } from 'rxjs';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'app-add-dialog',
    templateUrl: './add-dialog.component.html',
    styleUrls: ['./add-dialog.component.scss']
})

export class AddDialogComponent implements OnInit {

    public gridData: GridDataResult = { data: [], total: 0 };
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public lineItems: any[] = [];
    public selectedLineItems: any[] = [];
    public priceListUrl: string;
    public clientTypes = ClientTypes;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    private languageFile: any;
    public globalSearchPlaceholder = '';

    public onAdd = new EventEmitter();

    constructor(
        private configs: Configuration,
        private _dataService: DataService,
        private paginationService: PaginationConfigService,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public dialogRef: MatDialogRef<AddDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.AddLineItemsDialog.join(', ');
    }

    ngOnInit(): void {
        this.state.filter.filters.push({
            field: "isActive",
            operator: "eq",
            value: true
        });
        this.populateGridData(this.data.priceLineData);
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    getClientTypeURL(): string {
        let url = '';
        if (this.data.clientTypeId === ClientTypes.NDIS) {
            url = this.configs.agreementPricingDetailsController + this.configs.getGridDataPricingList;
        } else if (this.data.clientTypeId === ClientTypes.AgedCare) {
            url = this.configs.agedCareController + this.configs.getPriceListGrid;
        } else if (this.data.clientTypeId === ClientTypes.ICare) {
            url = this.configs.icareController + this.configs.getPriceListGrid;
        } else if (this.data.clientTypeId === ClientTypes.Private) {
            url = this.configs.privateController + this.configs.getPriceListGrid;
        }
        return url;
    }

    loadPricingList(): void {
        this.blockUIService.startBlockUILoader()
        const url = this.configs.clientSettingController + this.configs.getPriceList;
        var params: any = { clientId: this.data.clientId, clientTypeId: this.data.clientTypeId, ...this.state };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.populateGridData(data.returnObject);
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    populateGridData(priceLineData: any){
        priceLineData.data.forEach(val => {
            if (this.selectedLineItems.findIndex(item => item.id === val.id) > -1) {
                val.isSelected = true;
            } else {
                val.isSelected = false;
            }
        });
        this.lineItems = priceLineData.data;
        this.gridData = { data: priceLineData.data ? this.lineItems : [], total: priceLineData.total }
    }

    dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.loadPricingList();
    }

    selectLineItem(event, lineItem: any): void {
        const index = this.selectedLineItems.findIndex(val => val.id === lineItem.id);
        if (event.target.checked && index === -1) {
            lineItem.isSelected = true;
            this.selectedLineItems.push(lineItem);
        } else if (!event.target.checked && index > -1) {
            this.selectedLineItems.splice(index, 1);
        }
    }

    addLineItems(): void {
        if (this.selectedLineItems && this.selectedLineItems.length > 0) {
            this.onAdd.emit(this.selectedLineItems);
            this.dialogRef.close({ event: 'Cancel' });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.UserSelectionErroMsg);
        }
    }

    closeDialog(): void { this.dialogRef.close({ event: 'Cancel' }); }

    searchTextChanged(event: string) {
        this.searchSubject.next(event);
    }

    invokeGlobalSearch(value: string) {
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (value && value.length > 0) {
            let nestedGlobalFilters: any = [];
            let filters = [];
            nestedGlobalFilters.push(
                {
                    field: this.data?.clientTypeId === ClientTypes.NDIS ? 'itemNameAndNotes' : 'name',
                    value: value,
                    operator: "contains"
                },
                {
                    field: "unitName",
                    value: value,
                    operator: "contains"
                });
            filters.push({ logic: 'or', filters: nestedGlobalFilters },
                {
                    logic: 'or',
                    filters: [{
                        field: "isActive",
                        value: true,
                        operator: "eq"
                    }]
                });
            this.state.filter = {
                filters: filters,
                logic: 'and'
            }
        } else {
            this.state.filter.filters.push({
                field: "isActive",
                operator: "eq",
                value: true
            });
        }
        this.loadPricingList();
    }
}