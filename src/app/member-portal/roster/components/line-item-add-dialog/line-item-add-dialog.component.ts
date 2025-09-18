
import { Component, ElementRef, EventEmitter, Inject, OnInit, ViewChild } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA, MatDialog } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import * as _lodash from 'lodash';
import { ClientTypes, GlobalFilters, Module } from '../../../../../shared/constants/constant';
import { MatTabChangeEvent } from '@angular/material/tabs';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { ShiftTypes } from '../../roster-view/base-components/scheduler/constants';

@Component({
    selector: 'line-item-add-dialog',
    templateUrl: './line-item-add-dialog.component.html'
})

export class LineItemAddDialogComponent implements OnInit {

    public lineItems: any[] = [];
    public allLineItems: any[] = [];
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public selectedLineItems: any[] = [];
    public existingLineItems: any[];
    public clientId: number;
    public eventScheduleClientId: number;
    public lineItemId: number;
    public shiftTypeId: number;
    public debtor: string;
    public debtorId: number;
    public agreementPaymentMethodId: number;
    public agreementPaymentMethod: string;
    public clientTypeId: number;
    public subsidiary: any;
    public isAllChecked: boolean;
    onAdd = new EventEmitter();
    referenceDataType: number;
    private languageFile: any;
    public priceListType = '0';
    public startDate:any;
    public endDate:any;
    public reireStatusType = [{ name: 'Active', isActive: true }, { name: 'Retired', isActive: false }];
    public clientTypes = ClientTypes;
    public shiftTypes = ShiftTypes;
    public tabIndex = 0;
    filteredGridData: GridDataResult;
    public globalSearchPlaceholder = '';
    public isActivePriceLineItem: boolean = true;    
    public isFavorite = true;
    public isCustomBillingTemplate: boolean = false;
    public isBiillableAccommodationType: boolean = false;

    constructor(private blockUIService: UILoaderService,
        public dialogRef: MatDialogRef<LineItemAddDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService,
        private dialog : MatDialog
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.LineItemsAddDialog.join(', ');
    }

    ngOnInit(): void { 
        this.loadPriceList();
    }

    toggleClick() { this.loadPriceList(); }

    loadPriceList() {
        if (ClientTypes.ndis === this.clientTypeId) {
            this.loadAllPricingList();
        }
        else if (ClientTypes.cdc === this.clientTypeId) {
            this.loadAgedCareAllPricingList();
        }
        else if (ClientTypes.icare === this.clientTypeId) {
            this.loadICareAllPricingList();
        }
        else if (ClientTypes.private === this.clientTypeId) {
            this.loadPrivateAllPricingList();
        }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.lineItems, this.state);
    }

    loadAgedCarePricingList() {
        this.lineItems = [];
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetAgedCarePricingDetailsByWeekType';
        const params = {
            clientId: Number(this.clientId),
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel)   ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.lineItems = response;
                            this.lineItems.map(a => a.priceListType = this.priceListType);
                            this.removeExistingLineItems();
                            this.allLineItems = this.lineItems;
                            this.lineItems = this.lineItems.filter( item => item.favoriteId > 0);
                        }
                        this.gridData = process(this.lineItems, this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    loadAllPricingList() {
        this.lineItems = [];
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetPricingDetailsByWeekType';
        const params = {
            clientId: Number(this.clientId),
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel) ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary,
            isActive : this.isActivePriceLineItem,
            isFavorite : this.isFavorite
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        this.lineItems = response;
                        this.lineItems?.map(a => a.priceListType = this.priceListType);
                        this.removeExistingLineItems();
                        this.allLineItems = this.lineItems;
                        this.gridData = process(this.lineItems?.length ? this.lineItems : [] , this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    loadPricingList() {
        this.lineItems = [];
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + "GetClientPricingDetails";
        const params = {
            clientId: Number(this.clientId),
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel)   ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary           
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.lineItems = response;
                            this.lineItems.map(a => a.priceListType = this.priceListType);
                            this.removeExistingLineItems();
                            this.allLineItems = this.lineItems;
                            this.lineItems = this.lineItems.filter( item => item.favoriteId > 0);
                        }
                        this.gridData = process(this.lineItems, this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    loadAgedCareAllPricingList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetAgedCarePricingDetailsByWeekType';
        const params = {
            clientId:Number(this.clientId),
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel)  ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary,
            isActive : this.isActivePriceLineItem,
            isFavorite : this.isFavorite
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        this.lineItems = response;
                        this.lineItems?.map(a => a.priceListType = this.priceListType);
                        this.removeExistingLineItems();
                        this.allLineItems = this.lineItems;
                        this.gridData = process(this.lineItems?.length ? this.lineItems : [] , this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    loadPrivateAllPricingList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetPrivatePricingDetailsByWeekType';
        const params = {
            clientId:Number(this.clientId),
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel) ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary,
            isActive : this.isActivePriceLineItem,
            isFavorite : this.isFavorite
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        this.lineItems = response;
                        this.lineItems?.map(a => a.priceListType = this.priceListType);
                        this.removeExistingLineItems();
                        this.allLineItems = this.lineItems;
                        this.gridData = process(this.lineItems?.length ? this.lineItems : [] , this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }
    
    loadICareAllPricingList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'GetICarePricingDetails';
        const params = {
            clientId: this.clientId,
            lineItemId: this.lineItemId ? this.lineItemId : 0,
            shiftTypeId: this.shiftTypeId && (!this.isCustomBillingTemplate || this.shiftTypeId == ShiftTypes.travel)  ? this.shiftTypeId : 0,
            isAccommodationType: this.isBiillableAccommodationType,
            eventScheduleClientId: this.eventScheduleClientId,
            clientTypeId: this.clientTypeId,
            endDateTime: this.endDate,
            startDateTime: this.startDate,
            subsidiaryId: this.subsidiary,
            isActive : this.isActivePriceLineItem,
            isFavorite : this.isFavorite
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        this.lineItems = response;
                        this.lineItems?.map(a => a.priceListType = this.priceListType);
                        this.removeExistingLineItems();
                        this.allLineItems = this.lineItems;
                        this.gridData = process(this.lineItems?.length ? this.lineItems : [] , this.state);
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    removeExistingLineItems() {
        _.each(this.existingLineItems, function (removableLineItem) {

            this.lineItems = _.reject(this.lineItems, function (s) {
                return (s.lineItemId === removableLineItem.lineItemId || (s.agedCarePriceDetailId && s.agedCarePriceDetailId === removableLineItem.agedCarePriceDetailId) || (s.iCarePriceDetailId && s.iCarePriceDetailId === removableLineItem.iCarePriceDetailId)|| (s.PrivatePriceDetailId && s.PrivatePriceDetailId === removableLineItem.PrivatePriceDetailId));
            });
        }, this)
    }   

    selectLineItem(event, lineItem: any) {
        if (lineItem.isSelected) {
            lineItem.isSelected = false;
            //removes added user
            this.selectedLineItems = _.reject(this.selectedLineItems, function (s) { return s.lineItemId == lineItem.lineItemId; });
        }
        else {
            this.selectedLineItems = [];
            _.each(this.lineItems, function (lineItem) {
                lineItem.isSelected = false;
            }, this);
            lineItem.isSelected = true;
            if(this.debtor && this.debtorId) {
                lineItem.debtor = this.debtor;
                lineItem.debtorId = this.debtorId;
            }
            if(this.agreementPaymentMethodId) {
                lineItem.agreementPaymentMethodId = this.agreementPaymentMethodId;
                lineItem.agreementPaymentMethod = this.agreementPaymentMethod;
            }
            this.selectedLineItems.push(lineItem);
        }
    }

    selectAll(data: any) {
        if (data && data.target.checked) {
            data.isSelected = true;
            _.each(this.lineItems, function (lineItem) {
                lineItem.isSelected = true;
                this.selectedLineItems.push(lineItem);
            }, this)
        }
        else {
            data.isSelected = false;
            _.each(this.lineItems, function (lineItem) {
                lineItem.isSelected = false;
            }, this)
            this.selectedLineItems = [];
        }
    }

    addLineItems() {
        if (this.selectedLineItems && this.selectedLineItems.length > 0) {
            this.onAdd.emit(this.selectedLineItems);
            this.dialogRef.close({ event: 'Cancel' });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.UserSelectionErroMsg);
        }
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    tabClick(event: MatTabChangeEvent): void {
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.index === 0) {
            this.isFavorite = true;
        } else if(event.index === 1) {
            this.isFavorite = false;
        }
        this.loadPriceList();
        this.gridData = process(this.lineItems, this.state);
        this.tabIndex = event.index;
    }

    onSearchText(event: any) {
        var searchTerm = event.target.value;
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (!searchTerm || searchTerm.length < 1) {
            this.gridData = process(this.lineItems, this.state);
        } else {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "ratio",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "itemNumber",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "shiftType",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "itemDescription",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "lineItemName",
                    value: searchTerm,
                    operator: "contains"
                },
                {
                    field: "baseRate",
                    value: searchTerm,
                    operator: "contains"
                }

            ];
            this.gridData = process(this.lineItems, this.state);
        }
    }

    togglePriceListStatus(event){
        this.isActivePriceLineItem = event.checked;                    
        this.loadPriceList();
    }

    public markAsFav(dataItem: any): void {
        if (!dataItem.isInFavorite) {
            this.saveFavoritePriceLineItems(dataItem);
        }
    }

    public saveFavoritePriceLineItems(data) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.saveFavoritePriceLineItems;
        const params: any = {
            clientId: this.clientId,
            clientTypeId: this.clientTypeId,
            headerIds: [data.lineItemId],
            moduleId: Module.Roster
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.loadPriceList();
                    } else {
                        this.notificationService.error(data?.messages[0]?.description);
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

    public showRemoveFavConfirmMsg(id) {
        const dialogRef = this.dialog.open(
            ConfirmationDialogComponent,
            {
                data: {
                    message: this.languageFile.default.App.Dashboard.ClientManage.Settings.ConfirmationMessage,
                    buttonOne: this.languageFile.default.Shared.FormButtons.Confirm,
                    buttonTwo: this.languageFile.default.Shared.FormButtons.Cancel
                }
            }
        );

        dialogRef
            .afterClosed()
            .toPromise()
            .then((res) => {
                if (res) {
                    this.removeFavLineItem(id);
                }
            });
    }

    removeFavLineItem(id: number) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.clientSettingController + this.configs.removeClientSetting;
        const params: any = {
            clientSettingId: id
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.DeletedMessage, title: "" });
                        this.loadPriceList();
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
}