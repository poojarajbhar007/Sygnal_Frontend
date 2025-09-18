import { Component, Input, OnInit, ViewChild } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import {
    DataStateChangeEvent,
    GridDataResult,
    PagerSettings,
    GridComponent,
    SaveEvent as GridSaveEvent
} from "@progress/kendo-angular-grid";
import { PaginationConfigService } from "src/shared/services/global/pagination-config.service";
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { Configuration } from "src/shared/utilities/configuration";
import { AddDialogComponent } from "../add-dialog/add-dialog.component";
import { MatDialog } from "@angular/material/dialog";
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { State } from "@progress/kendo-data-query";
import { finalize } from "rxjs/operators";
import { NgxPermissionsService } from 'ngx-permissions';
import { FormControl, FormGroup, Validators } from "@angular/forms";
import { ClientTypes } from "src/app/member-portal/roster/roster-view/base-components/scheduler/constants";
import * as _lodash from 'lodash';
import * as _ from 'underscore';
import { ConfirmationDialogComponent } from "../../../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import { PermissionList } from "src/shared/models/PermissionList.model";
import { Module } from "src/shared/constants/constant";

@Component({
    selector: "app-client-settings",
    templateUrl: "./client-settings.component.html",
    styleUrls: ["./client-settings.component.scss"],
})
export class ClientSettingsComponent implements OnInit {

    @Input() clientData: any;

    public clientId: number;
    public gridData: GridDataResult;
    public model: any = {};
    public state: State;
    public lineItems: any = {};
    public paginationConfig: PagerSettings;
    public servicesFormGroup: FormGroup;
    public headerValues = {
        totalMonthlyUtilization: 0,
        totalMonthlyBugdet: 0,
        totalAnnualBugdet: 0
    };
    public languageFile: any;
    public statusFilter: any[] = [{ text: 'Active', isActive: true }, { text: 'Retired', isActive: false }]
    private editedRowIndex: number;
    public clientTypes = ClientTypes;
    @ViewChild(GridComponent, { static: false }) grid: GridComponent;

    constructor(
        private _dataService: DataService,
        private route: ActivatedRoute,
        private favoriteServicesDialogBox: MatDialog,
        public _paginationService: PaginationConfigService,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private notificationService: NotificationHandlerService,
        private permissionsService: NgxPermissionsService
    ) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? parseInt(this.route.snapshot.params['id']) : 0;
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this._paginationService.state);
    }

    ngOnInit(): void {
        //Get active records by default
        this.state.filter.filters.push({
            field: "isActive",
            operator: "eq",
            value: true
        });

        if (this.permissionsService.getPermission(PermissionList.ViewFavoriteServices))
            this.getFavoriteServices();
    }

    dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getFavoriteServices();
    }

    loadPricingList(): void {
        this.blockUIService.startBlockUILoader()
        const url = this.configs.clientSettingController + this.configs.getPriceList;
        let gridState: State = {
            skip: 0,
            take: 10
        };
        var params: any = { clientId: this.clientId, clientTypeId: this.clientData.clientTypeId, ...gridState };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {                     
                        if (!_.isEmpty(data.returnObject)) {
                            this.lineItems = data.returnObject;
                            this.openDialog();
                        }
                    } else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    openDialog() {
        const dialogRef = this.favoriteServicesDialogBox.open(AddDialogComponent, {
            width: "48%",
            height: "100%",
            data: {
                clientId: this.clientId,
                clientTypeId: this.clientData.clientTypeId,
                priceLineData: this.lineItems
            },
            panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
            position: { right: "0", top: "0" },
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                this.saveFavoritePriceLineItems(result);
            }
        });

        dialogRef.afterClosed().subscribe(result => {
            this.getFavoriteServices();
        });
    }

    getFavoriteServices() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.getFavoritePriceList;
        const params: any = {
            clientId: this.clientId,
            clientTypeId: this.clientData.clientTypeId,
            ...this.state
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        data?.returnObject?.aggregates?.forEach(agg => {
                            if (agg.key === 'MonthlyUtilizationTotal') {
                                this.headerValues.totalMonthlyUtilization = agg.value.toFixed(2);
                            } else if (agg.key === 'TotalMonthlyBudget') {
                                this.headerValues.totalMonthlyBugdet = agg.value;
                            } else if (agg.key === 'TotalAnnualBudget') {
                                this.headerValues.totalAnnualBugdet = agg.value;
                            }
                        });
                        this.gridData = { data: data.returnObject.data, total: data.returnObject.total }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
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

    editHandler({ sender, rowIndex, dataItem }) {
        this.closeEditorGrid(sender);
        this.createFormGroupShifts(dataItem);
        this.editedRowIndex = rowIndex;
        sender.editRow(rowIndex, this.servicesFormGroup);
    }

    saveHandler({ sender, rowIndex, formGroup, isNew, dataItem }: GridSaveEvent) {
        const item = formGroup.getRawValue();
        const params = {
            id: dataItem.id,
            monthlyUtilization: item?.amount ? item.amount : 0
        };
        this.saveFavoriteMonthlyUtilization(params);
        sender.closeRow(rowIndex);
    }

    cancelHandler({ sender, rowIndex, dataItem }) {
        this.closeEditorGrid(sender);
    }

    createFormGroupShifts(dataItem) {
        this.servicesFormGroup = new FormGroup({
            amount: new FormControl(dataItem?.monthlyUtilization ? dataItem.monthlyUtilization : 0, [Validators.required, Validators.pattern(/^(\d{1,10}|0|\.\d{1,2})($|\.$|\.\d{1,2}$)/)])
        });
        return this.servicesFormGroup;
    }

    saveFavoritePriceLineItems(data) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.saveFavoritePriceLineItems;
        const params = this.createPayload(data);

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.getFavoriteServices();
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

    saveFavoriteMonthlyUtilization(params) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.clientSettingController + this.configs.saveFavoriteMonthlyUtilization;

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.App.Dashboard.ClientManage.Settings.UpdateToastMessage, title: "" })
                        this.getFavoriteServices();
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

    private createPayload(data) {
        const params: any = {
            clientId: this.clientId,
            clientTypeId: this.clientData.clientTypeId,
            headerIds: data.map(val => val.id),
            moduleId: Module.Client
        };

        return params;
    }

    private closeEditorGrid(grid, rowIndex = this.editedRowIndex) {
        grid.closeRow(rowIndex);
        this.editedRowIndex = undefined;
    }

    removeFavoriteService(id) {
        const rowIndex = this.gridData.data.findIndex(item => item.id === id);
        this.grid.closeRow(rowIndex);
        const dialogRef = this.favoriteServicesDialogBox.open(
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
                    this.removeClientSetting(id);
                }
            });
    }

    removeClientSetting(id: number) {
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
                        this.getFavoriteServices();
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
