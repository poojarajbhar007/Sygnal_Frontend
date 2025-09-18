import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { PagerSettings, GridDataResult, DataStateChangeEvent } from '@progress/kendo-angular-grid';
import { State, process, GroupDescriptor} from '@progress/kendo-data-query';
import { Configuration } from '../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { PlacementHeader } from '../model/placement-header';
import { finalize, take } from 'rxjs/operators';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { skip } from '@progress/kendo-data-query/dist/npm/transducers';

@Component({
  selector: 'app-placement-landing',
  templateUrl: './placement-landing.component.html',
  styleUrls: ['./placement-landing.component.scss']
})
export class PlacementLandingComponent implements OnInit {

    public gridData: GridDataResult;
    //public groups: GroupDescriptor[] = [{ field: 'employee.fullName', aggregates: [{ aggregate: "count", field: 'employee.fullName' }] },
    //    { field: 'rosterAdmin.fullName', aggregates: [{ aggregate: "count", field: "rosterAdmin.fullName" }] }];
    public groups: GroupDescriptor[] = [];
    //public state: State = {
    //    skip: 0,
    //    take: 5,
    //    group : this.groups
    //};
    public state: State;
    
    public paginationConfig: PagerSettings;
    public placementList: PlacementHeader[] = [];
    public gridDataList: any[];
    private languageFileObject: any;

    public refList: any;
    public placmentStatusList: any[] = Array();
    public resourceStatusList: any[];
    public itemStatusList: any[];

    constructor(private route: ActivatedRoute
        , private _dataService: DataService
        , private configs: Configuration
        , private blockUIService: UILoaderService
        , private notificationService: NotificationHandlerService
        , private router: Router
        , private formHandlerService: FormHandlerService
        , private paginationService: PaginationConfigService)
    {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.languageFileObject = this.configs.languageFileObject;
    }

    ngOnInit(): void {
        this.resourceStatusList = [{ assignedResourceStatus: true, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Assigned }, { assignedResourceStatus: false, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.NotAssigned }];
        this.itemStatusList = [{ itemStatusId: +1, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Expired }, { itemStatusId: +2, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Tobeexpired }, { itemStatusId: +3, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Notexpired }, { itemStatusId: +4, name: this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.NA }];
        this.getReferenceData();
        this.loadPlacementDetails();
    }

    getReferenceData() {
        var refData = this.route.snapshot.data['referenceData']['returnObject'];
        if (refData !== null) {
            this.refList = _.sortBy(_.where(refData, { typeId: ReferenceDataTypes.PLACEMENT_STATUS }) as IReferenceData[], 'name');
            this.bindPlacmentStatusList();
        }
    }

    bindPlacmentStatusList() {
        _.each(this.refList, function (item) {
            var obj = { 'name': item.name, statusId: +item.value };
            this.placmentStatusList.push(obj)
        }, this);
    }

    loadPlacementDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController;

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.placementList = data.returnObject;
                            this.gridDataList = data.returnObject;
                            this.processGrid();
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

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        //this.state.take = state.take;
        this.groupChange(state.group);
        this.processGrid();
    }

    //public dataStateChange(state: DataStateChangeEvent): void {
    //    debugger;
    //    if (state && state.group) {
    //        this.groups = [];
    //        if (state.group.length > 2) {
    //            state.group.splice(1, 1);
    //        }
    //        for (var g of state.group) {
    //            var fieldName = g.field;
    //            var aggregates: any[] = [{ field: fieldName, aggregate: "count" }];
    //            var obj = {
    //                field: g.field
    //                , aggregates: aggregates
    //            };
    //            this.groups.push(obj);
    //        }
    //    }

    //    this.state.skip = state.skip;
    //    this.state.take = state.take;

    //    this.processGrid();
    //}

    createPlacement() {
        this.router.navigate(['./dashboard/placement/create']);
    }

    editPlacement(dataItem: PlacementHeader) {
        
        this.router.navigate(['./dashboard/placement/create', { placementId: dataItem.id }]);
    }

    copyPlacement(dataItem: PlacementHeader) {
        this.router.navigate(['./dashboard/placement/create', { placementId: dataItem.id, isCopy :true }]);
    }

    processGrid() {
        this.gridData = process(this.gridDataList, { skip: this.state.skip, take: this.state.take, group: this.groups, filter: this.state.filter, sort: this.state.sort });
        //this.gridData = process(this.gridDataList, this.state);
    }

    //#region grouping 
    
    public groupChange(groups: GroupDescriptor[]): void {
        this.groups = [];
        if (groups.length > 2) {
            groups.splice(1,1);
        }
        for (var g of groups) {
            var fieldName = g.field;
            var aggregates: any[] = [{ field: fieldName, aggregate: "count" }];
            var obj = {
                field: g.field
                , aggregates: aggregates
            };
            this.groups.push(obj);
        }
        
        this.groupGrid();
    }

    private groupGrid(): void {
        this.processGrid();
    }

    public getName(value: any) {
        return this.placmentStatusList.find(x => x.statusId == value)?.name;
    }
    //#endregion

//#region search

    public searchIds: any;
    public filteredList: any[] = [];

    searchOutPut(newItem: any) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicFormFilterController + 'GetSearchResults';

        this._dataService.getAllByPost<any>(url, newItem)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            const searchIds = data.returnObject;
                            this.getFilteredList(searchIds);
                        }
                        else {
                            this.gridDataList = [];
                            this.processGrid();
                        }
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

    getFilteredList(searchIds: any) {
        if (searchIds !== undefined && searchIds !== null && searchIds.length > 0) {
            this.gridDataList = [];
            this.gridDataList = this.placementList.filter(x => searchIds.map(y => y.answerId).includes(x.answerId));
            this.processGrid();
        }
    }

    resetFilter(text : any) {
        if (text === 'reset') {
            this.gridDataList = [];
            this.gridDataList = this.placementList;
            this.processGrid(); 
        }
    }
   //#endregion
    
}
