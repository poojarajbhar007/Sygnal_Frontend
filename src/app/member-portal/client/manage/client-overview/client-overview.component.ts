import { Component, OnInit, Input, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import moment from 'moment';
import { DatePipe } from '@angular/common';
import { Subject, Subscription } from "rxjs";
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { ClientTypes } from 'src/shared/constants/constant';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'app-client-overview',
    templateUrl: './client-overview.component.html',
    styleUrls: ['./client-overview.component.scss']
})
export class ClientOverviewComponent implements OnInit, OnDestroy {

    @Input() clientType: number;

    public gridData: GridDataResult = { data: [], total: 0 };
    public clientId: number = 0;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public isLoading: boolean = false;
    public clientSubsidiaryDetails: any;
    public isOpened: boolean = false;
    public filterValue: any;
    public transactionTypesArray = [{name: 'Client Level Adjustment'}, {name: 'Shift Adjustment'}, {name: 'Provider Fund'}, {name: 'Government Fund'}, {name: 'Management Fee'}, {name: 'Expense'}, {name: 'Government Subsidy'}, {name: 'Shift'}, {name: 'ITF reduction'}, {name: 'Subsidy reduction'}];
    public date = new Date(2023, 1, 1, 0, 0, 0)
     public clientTypes = ClientTypes;
    public filterFormGroup: UntypedFormGroup;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    @ViewChild('searchField') searchField: ElementRef;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;

    constructor(
        public _paginationService: PaginationConfigService,
        private route: ActivatedRoute,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private PermissionsHaddler: NgxPermissionsService,
        private datepipe: DatePipe
    ) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.state = _paginationService.state;
        this.paginationConfig = _paginationService.paginationConfig;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientOverview.join(', ')
    }

    ngOnInit(): void {
        this.getSusbidiaryDetails();
        this.getTransactions();
        this.initializeFormControls();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
        ));
    }

    ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
            transactionId: new UntypedFormControl(null),
            date: new UntypedFormControl(null),
            transactionType: new UntypedFormControl([]),
            amount: new UntypedFormControl(null),
            remainingFunds: new UntypedFormControl(null)
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getTransactions();
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "stringId",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "transactionType",
                    value: event,
                    operator: "contains"
                }
            ];
        }
        this.getTransactions();
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    public getSusbidiaryDetails() {

        const url: string = this.configs.clientController + this.configs.getClientSubsidyDetailsByClientId;
        var clientId: number = this.clientId;
        this.dataService.getAllByGet<any>(url, { clientId })
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientSubsidiaryDetails = data.returnObject
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }

    public getTransactions() {
        this.blockUIService.startBlockUILoader();
        const url: string = this.configs.clientController + this.configs.getClientTransaction;
        const payload = {
            clientId: this.clientId,
            ...this.state
        }
        this.dataService.getAllByPost<any>(url, payload)
            .pipe()
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (data.returnObject.data) {
                            this.gridData = { data: data.returnObject.data, total: data.returnObject.total }
                        } else {
                            this.gridData = { data: [], total: 0 };
                        }
                        this.blockUIService.stopBlockUILoader();
                    }
                    else {
                        this.blockUIService.stopBlockUILoader();
                        this.notificationService.error(null);

                    }
                }
                else {
                    this.blockUIService.stopBlockUILoader();
                    this.notificationService.error(null);
                }
            }, error => {
                this.blockUIService.stopBlockUILoader();
                this.notificationService.error(null);
            });
    }

    public resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.filterFormGroup.get('transactionType').setValue([]);
        this.state.filter.filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.isOpened = false;
        this.getTransactions();
    }

    public applyFilter() {
        this.searchField.nativeElement.value = '';
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        const startDate = this.filterFormGroup.controls.date.value;
        const endDate = this.filterFormGroup.controls.date.value ? new Date(startDate) : null;
        if (endDate)
            endDate.setDate(endDate.getDate() + 1);

        let filters = [];
        let nestedFilters = [];
        this.isOpened = false;

        if (this.filterFormGroup.controls.transactionType.value.length > 1) {

            if (this.filterFormGroup.controls.transactionId.value) {
                nestedFilters.push({ field: 'stringId', value: this.filterFormGroup.controls.transactionId.value, operator: "contains" })
            }
            if (this.filterFormGroup.controls.date.value) {
                nestedFilters.push({ field: 'dateTime', value: moment.utc(startDate).format('YYYY-MM-DD HH:mm:ss'), operator: "gte" })
                nestedFilters.push({ field: 'dateTime', value: moment.utc(endDate).format('YYYY-MM-DD HH:mm:ss'), operator: "lt" })
            }
            if (this.filterFormGroup.controls.amount.value) {
                nestedFilters.push({ field: 'amount', value: this.filterFormGroup.controls.amount.value, operator: "eq" })
            }
            if (this.filterFormGroup.controls.remainingFunds.value) {
                nestedFilters.push({ field: 'remaningFunds', value: this.filterFormGroup.controls.remainingFunds.value, operator: "lte" })
            }

            this.filterFormGroup.controls.transactionType.value.forEach((item) => {
                let referenceArray = nestedFilters.map(val => val);
                if (!(nestedFilters.some(val => val.field == 'transactionType'))) {
                    referenceArray.push({
                        field: 'transactionType',
                        value: item.name,
                        operator: "contains"
                    })
                }

                filters.push({
                    logic: 'and',
                    filters: referenceArray
                })

                referenceArray = [];
            })

            this.state.filter = {
                filters: filters,
                logic: 'or'
            }
        }
        else {
            if (this.filterFormGroup.controls.transactionId.value) {
                filters.push({ field: 'stringId', value: this.filterFormGroup.controls.transactionId.value, operator: "contains" })
            }
            if (this.filterFormGroup.controls.date.value) {
                filters.push({ field: 'dateTime', value: moment.utc(startDate).format('YYYY-MM-DD HH:mm:ss'), operator: "gte" })
                filters.push({ field: 'dateTime', value: moment.utc(endDate).format('YYYY-MM-DD HH:mm:ss'), operator: "lt" })
            }
            if (this.filterFormGroup.controls.transactionType.value.length == 1) {
                filters.push({ field: 'transactionType', value: this.filterFormGroup.controls.transactionType.value[0].name, operator: "contains" })
            }
            if (this.filterFormGroup.controls.amount.value) {
                filters.push({ field: 'amount', value: this.filterFormGroup.controls.amount.value, operator: "eq" })
            }
            if (this.filterFormGroup.controls.remainingFunds.value) {
                filters.push({ field: 'remaningFunds', value: this.filterFormGroup.controls.remainingFunds.value, operator: "lte" })
            }
            this.state.filter = {
                filters: filters,
                logic: 'and'
            }
        }
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
        this.getTransactions();
    }
}