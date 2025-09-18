import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';

@Component({
    selector: 'status-common-search-dialog',
    templateUrl: './status-common-search-dialog.component.html'
})

export class StatusCommonSearchDialogComponent implements OnInit {
    public rfiList = [];
    public itemList = [];
    public dataList = [];
    public addedList = [];
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    onAdd = new EventEmitter();
    private languageFile: any;
    public isAllChecked = false;
    public dialogType = 'rfi';
    public itemType = [];

    constructor(private blockUIService: UILoaderService, public dialogRef: MatDialogRef<StatusCommonSearchDialogComponent>,
        @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.dialogType = data.dialogType;
        this.addedList = data.adddedData;
        this.load();
        if (this.dialogType === 'item') { this.itemType = data.itemType; }
    }

    ngOnInit(): void { }

    load() {
        this.dataList = [];
        if (this.dialogType === 'rfi') { this.retrieveRFI(); }
        else { this.retrieveItems(); }
    }

    retrieveItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + 'GetAllItems';
        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.itemList = data.returnObject;
                            this.dataList = this.itemList;
                            this.bindData();
                        }
                    }
                    else { this.notificationService.error(data.messages[0].description); }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    retrieveRFI() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rfiFormController + 'GetRfiForms';
        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.rfiList = data.returnObject;
                            this.dataList = this.rfiList;
                            this.bindData();
                        }
                    }
                    else { this.notificationService.error(data.messages[0].description); }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    bindData() {
        if (this.dialogType === 'rfi') {
            this.dataList.forEach(a => {
                a.formHeaderId = a.id;
                const item = this.addedList.find(value => { return value.formHeaderId === a.formHeaderId });
                a.isAutoIssue = item === undefined ? true : item.isAutoIssue;
                a.isMandatory = item === undefined ? true : item.isMandatory;
                a.isSelected = item !== undefined;
                a.isAlreadyAdded = item === undefined;
            });
        }
        else {
            this.dataList.forEach(a => {
                const item = this.addedList.find(value => { return value.itemId === a.itemId });
                a.id = a.itemId;
                a.name = a.itemName;
                a.isAutoIssue = item === undefined ? true : item.isAutoIssue;
                a.isMandatory = item === undefined ? true : item.isMandatory;
                a.isSelected = item !== undefined;
                a.isAlreadyAdded = item === undefined;
                if (a.secondaryList !== null) {
                    a.secondaryList.forEach(sc => {
                        if (item !== undefined && item.secondaryList !== null) {
                            const secondary = item.secondaryList.find(value => { return value.secondaryFieldId === sc.secondaryFieldId });
                            sc.isMandatory = secondary === undefined ? true : secondary.isMandatory;
                            if (sc.teritoraryList !== null) {
                                if (secondary !== undefined && secondary.teritoraryList !== null) {
                                    sc.teritoraryList.forEach(tl => {
                                        const teritorary = secondary.teritoraryList.find(value => { return value.teritoraryFieldId === tl.teritoraryFieldId });
                                        tl.isMandatory = teritorary === undefined ? true : teritorary.isMandatory;
                                    });
                                }
                                else {
                                    sc.teritoraryList.forEach(tl => { tl.isMandatory = true; });
                                }
                            }
                        }
                        else {
                            sc.isMandatory = true;
                            if (sc.teritoraryList !== null) {
                                sc.teritoraryList.forEach(tl => { tl.isMandatory = true; });
                            }
                        }
                    });
                }
            });
        }
        this.gridData = process(this.dataList, this.state);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.bindData()
    }

    selectAllFields(data: any) {
        this.dataList.map(a => { a.isSelected = data.target.checked; });
    }

    add() {
        const addedlist = this.dataList.filter(a => a.isSelected === true);
        this.onAdd.emit(addedlist);
    }

    closeDialog() { this.dialogRef.close(); }

}