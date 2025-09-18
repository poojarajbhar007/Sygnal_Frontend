import { Component, EventEmitter, AfterViewInit, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Employee } from '../models/employee';
import { MatDialog } from '@angular/material/dialog';
import * as _lodash from 'lodash';
import { ItemManageComponent } from './item-manage/item-manage.component';

@Component({
    selector: 'app-items',
    templateUrl: './items.component.html',
    styleUrls: ['./items.component.scss']
})
export class ItemsComponent implements OnInit {

    @Input('formData') currentEmployee: Employee;
    @Input() employeeRefData: any;
    @Input('filterStatus') filterStatus;
    @Output('dataSaveFunc') formSaveEvent = new EventEmitter<object>();


    public gridData: GridDataResult;
    model: any = {};
    private userId: number;
    currentEmployeeItemId: number;
    showItemView: boolean = false;

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(private router: Router, private _dataService: DataService, private configService: Configuration, private notificationService: NotificationHandlerService, private blockUIService: UILoaderService,
        private storageUser: StorageUserDetailsHandlerService, public _paginationService: PaginationConfigService, private route: ActivatedRoute, private dialog: MatDialog) {
        this.paginationConfig = this._paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.showItemView = params['showItemView'];
            this.currentEmployeeItemId = params['currentEmployeeItemId'];
        });
        this.setFilteration();
    }

    setFilteration() {
        this.state = _lodash.cloneDeep(this._paginationService.state);
        if (this.filterStatus !== undefined && this.filterStatus !== '') {
            const filter = { field: 'employeeItemStatus.name', operator: 'contains', value: this.filterStatus }
            this.state.filter.filters.push(filter);
        }
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters.map(f => (f['field'] === "expirationDate" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
        this.gridData = process(this.model, this.state);
    }

    public navigateToLink(id?: number) {
        this.showItemView = true;
        this.currentEmployeeItemId = id;
    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/landing']);
    }

    loadData() {
        this.getEmployeeItems();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed

        if (changes['currentEmployee']) {
            if (this.currentEmployee.id) {
                this.loadData();
            }
        }
    }

    openDialogAddItem(data): void {

       const createDialog =   this.dialog.open(ItemManageComponent, {
            data: {
                title: "Create Item",
                employeeRefData: this.employeeRefData,
                employee: data
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            disableClose: true,
            position: { right: '0', top: '0' }
        });

        createDialog.afterClosed().subscribe(res=>{
            this.onBackAction(false);
         })

    }

    onBackAction(showItemView: boolean) {
        this.showItemView = showItemView;
        this.loadData();
    }

    getEmployeeItems() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.employeeItemController + this.configService.getEmployeeItems;
        const params: any = {
            "id": this.currentEmployee.id
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.model = data.returnObject;
                        this.model.forEach((d) => {
                            if(d.expirationDate){
                                d.expirationDate = new Date(d.expirationDate);
                                d.expirationDate.setHours(0,0,0,0)
                            }
                        });
                        this.gridData = process(this.model, this.state);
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

    openDialogItemMange(event): void {
        this.dialog.open(ItemManageComponent, {
            data: {
                title: "Item Manage",
                employeeRefData: this.employeeRefData,
                employeeItemId : event?.dataItem?.id,
                employee: this.currentEmployee
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            disableClose: true,
            position: { right: '0', top: '0' }
        });
    }
}
