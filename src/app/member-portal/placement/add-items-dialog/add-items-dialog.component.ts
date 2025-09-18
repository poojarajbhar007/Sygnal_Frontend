import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { Item } from '../model/item';
import * as _ from 'underscore';

@Component({
    selector: 'app-add-items-dialog',
    templateUrl: './add-items-dialog.component.html',
    styleUrls: ['./add-items-dialog.component.scss']
})
export class AddItemsDialogComponent implements OnInit {

    public gridData: GridDataResult;
    public model: Item[];
    public type: string;
    public selectedItem: Item;
    public itemTypeList: any[] = Array();

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    public placementItemList: Item[];
    public returnItemList: Array<Item> = [];

    constructor(public dialog: MatDialogRef<AddItemsDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public _paginationService: PaginationConfigService
        , private configs: Configuration) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.model = data.itemData;
        this.type = data.type;
        this.itemTypeList = data.itemTypeList;
        //this.selectedItem = data.selectedItem;
    }

    ngOnInit(): void {
        if (this.type == 'add') {
            this.loadItems();
        }
        if (this.type == 'edit') {
            this.placementItemList = this.model;
            this.gridData = process(this.placementItemList, this.state);
        }
    }

    loadItems() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + 'GetAllItems';

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.placementItemList = data.returnObject;
                            this.removeExsistsItems();
                            this.gridData = process(this.placementItemList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    bindGridData(placementItemList: any) {
        if (this.model !== undefined && this.model.length > 0) {
            for (let i of this.model) {
                for (let p of placementItemList) {
                    if (i.itemId === p.itemId) {
                        p.isSelected = i.isSelected;
                        p.btnLabel = i.isSelected ? "Item Selected" : "Select This";
                        for (let s of i.secondaryList) {
                            for (let ps of p.secondaryList) {
                                if (ps.secondaryFieldId === s.secondaryFieldId) {
                                    ps.isSelected = s.isSelected;
                                    ps.btnLabel = s.isSelected ? "Item Selected" : "Select This";
                                    for (let st of s.teritoraryList) {
                                        for (let pst of ps.teritoraryList) {
                                            if (pst.teritoraryFieldId === st.teritoraryFieldId) {
                                                pst.isSelected = st.isSelected;
                                                pst.btnLabel = st.isSelected ? "Item Selected" : "Select This";
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        this.gridData = process(this.placementItemList, this.state);
    }

    removeExsistsItems() {
        if (this.model !== null && this.model != undefined && this.model.length > 0) {
            for (var m of this.model) {
                this.removeElementFromArray(m);
            }
        }
    }

    removeElementFromArray(element: Item) {
        this.placementItemList.forEach((value, index) => {
            if (value.itemId == element.itemId) this.placementItemList.splice(index, 1);
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.placementItemList, this.state);
    }

    selectItem(dataItem: any, type: string) {
        if (type === 'item') {
            dataItem.isSelected = !dataItem.isSelected;
            dataItem.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";
            for (let s of dataItem.secondaryList) {
                s.isSelected = dataItem.isSelected;
                s.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";;
                for (let t of s.teritoraryList) {
                    t.isSelected = dataItem.isSelected;
                    t.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";;
                }
            }
        }
        if (type === 'secondary') {
            dataItem.isSelected = !dataItem.isSelected;
            dataItem.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";

            for (let t of dataItem.teritoraryList) {
                t.isSelected = dataItem.isSelected;
                t.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";
            }

            var obj = this.placementItemList.find(x => x.itemId === dataItem.itemId);

            if (obj.secondaryList.find(x => x.isSelected == true) != null) {
                obj.isSelected = true;
                obj.btnLabel = "Item Selected";
            }
            else {
                obj.isSelected = false;
                obj.btnLabel = "Select This";
            }
        }
        if (type === 'teritorary') {
            dataItem.isSelected = !dataItem.isSelected;
            dataItem.btnLabel = dataItem.isSelected ? "Item Selected" : "Select This";

            var obj = this.placementItemList.find(x => x.itemId === dataItem.itemId);
            for (var s of obj.secondaryList) {
                if (s.teritoraryList.find(x => x.isSelected == true) != null) {
                    s.isSelected = true;
                    s.btnLabel = "Item Selected";
                }
                else {
                    s.isSelected = false;
                    s.btnLabel = "Select This";
                }
            }

            if (obj.secondaryList.find(x => x.isSelected == true) != null) {
                obj.isSelected = true;
                obj.btnLabel = "Item Selected";
            }
            else {
                obj.isSelected = false;
                obj.btnLabel = "Select This";
            }
        }
    }

    selectItems(data: any, dataItem: any, type: string) {
        if (type === 'item') {
            dataItem.isSelected = data.target.checked;
            dataItem.secondaryList.map(a => {
                a.isSelected = data.target.checked;
                a.teritoraryList.map(o => { o.isSelected = data.target.checked; });
            });
        }
        else if (type === 'secondary') {
            dataItem.isSelected = data.target.checked;
            const obj = this.placementItemList.find(x => x.itemId === dataItem.itemId);

            if (!data.target.checked) {
                const selectedSecondaries = obj.secondaryList.filter(a => a.isSelected === true);
                if (!(selectedSecondaries.length > 0)) obj.isSelected = data.target.checked;
            }
            else obj.isSelected = data.target.checked;
            dataItem.teritoraryList.map(o => { o.isSelected = data.target.checked; });
        }
        else if (type === 'teritorary') {
            dataItem.isSelected = data.target.checked;

            const obj = this.placementItemList.find(x => x.itemId === dataItem.itemId);
            const secondary = obj.secondaryList.find(x => x.secondaryFieldId === dataItem.secandoryId);

            if (!data.target.checked) {
                const selectedTeritoraries = secondary.teritoraryList.filter(a => a.isSelected === true);
                if (!(selectedTeritoraries.length > 0)) secondary.isSelected = data.target.checked;

                const selectedSecondaries = obj.secondaryList.filter(a => a.isSelected === true);
                if (!(selectedSecondaries.length > 0)) obj.isSelected = data.target.checked;
            }
            else {
                secondary.isSelected = data.target.checked;
                obj.isSelected = data.target.checked;
            }
        }
    }

    close() {
        this.dialog.close();
    }

    save() {
        if (this.placementItemList !== null && this.placementItemList !== undefined && this.placementItemList.length > 0) {
            this.returnItemList = this.placementItemList.filter(x => x.isSelected == true);
            this.dialog.close(this.returnItemList);
        }
        else {
            this.dialog.close();
        }
    }

    selectAllFields(data: any) {
        this.placementItemList.map(a => {
            a.isSelected = data.target.checked;
            a.secondaryList.map(o => {
                o.isSelected = data.target.checked;
                o.teritoraryList.map(i => { i.isSelected = data.target.checked; });
            });
        });
    }

    selectAllSubListFields(data: any, list: any) {
        list.map(a => { a.isSelected = data.target.checked; });
    }

}
