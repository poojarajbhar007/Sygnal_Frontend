import { Component, OnInit, Input, ViewChild, OnChanges, SimpleChanges, OnDestroy, ElementRef } from '@angular/core';
import { DataStateChangeEvent, GridDataResult, PagerSettings, ColumnMenuSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { DataService } from 'src/shared/services/global/data.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Router } from '@angular/router';
import { DropDownListComponent } from '@progress/kendo-angular-dropdowns';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
    selector: 'app-staff-reallocation',
    templateUrl: './staff-reallocation.component.html',
    styleUrls: ['./staff-reallocation.component.scss']
})
export class StaffReallocationComponent implements OnInit, OnChanges, OnDestroy {

    public gridData: GridDataResult = { data: [], total: 0 };
    public state: State;
    public paginationConfig: PagerSettings;
    public isEditable: boolean = false;
    public employeeSearchParam = "";
    public employees = [];
    public allEmployees = [];
    public newResource: number;
    public empPageNo: number = 1;
    public empPageSize: number = 10;
    public isLoading: boolean;
    public placeHolder = {
        empId: null,
        userName: "Select resource..."
    };
    public virtual: any = {
        itemHeight: 28
    };
    public editShift: number;
    public requestedClientsData = [];
    public resourceData = [];
    public shiftTypesData = [];
    public filterFormGroup: UntypedFormGroup;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    public globalFilterVal;

    @Input() subsidiary = 0;

    @ViewChild('resourceList') resourceList: DropDownListComponent;
    @ViewChild('searchField') searchField: ElementRef;
    isOpened: boolean;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;

    constructor(
        public dialog: MatDialog,
        public _paginationService: PaginationConfigService,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private router: Router
    ) { 
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.StaffReallocation.join(', ');
    }

    openConfirmationDialog(dataItem): void {
        if (dataItem.selectedEmployee > 0) {
            const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                data: {
                    message: "Are you sure you want to re-allocate resource for this shift?",
                    buttonOne: "Confirm",
                    buttonTwo: "Cancel"
                },
            });
            dialogRef.afterClosed().toPromise().then((result) => {
                if (result && result !== "") {
                    this.updateResource(dataItem);
                }
            });
        }
    }

    ngOnInit(): void {
        this.initializeForm();
        this.getStaffReallocationShifts();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
      }

    public initializeForm(){
        this.filterFormGroup = new UntypedFormGroup({
            shiftType : new UntypedFormControl(null),
            clientName: new UntypedFormControl(null),
            resourceName: new UntypedFormControl(null)
        })
    }

    ngOnChanges(changes: SimpleChanges): void {
        if (!!changes && !!changes.subsidiary && !changes.subsidiary.firstChange) {
            if (changes.subsidiary.currentValue != changes.subsidiary.previousValue) {
                this.state.skip = 0;
            }
            this.getStaffReallocationShifts();
        }
    }

    dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getStaffReallocationShifts();
    }

    reloadGrid(): void {
        this.state = this._paginationService.state;
        this.getStaffReallocationShifts();
    }

    getStaffReallocationShifts(): void {
        this.isLoading = true;
        const actionUrl = this.configService.franchiseeDashboardController + this.configService.getReallocationStaff;
        const filterFormValue = this.filterFormGroup.value;

        const params = {
            skip: this.state.skip ?? 0,
            take: this.state.take ?? 0,
            globalFilter: this.globalFilterVal || '',

            clientTypes: filterFormValue.shiftType?.length
                ? filterFormValue.shiftType.map((c: any) => c.id)
                : [],
            clients: filterFormValue.clientName?.length
                ? filterFormValue.clientName.map((c: any) => c.id)
                : [],
            resources: filterFormValue.resourceName?.length
                ? filterFormValue.resourceName.map((r: any) => r.id)
                : [],

            subsidiaryId: this.subsidiary ?? 0,

            orderByColumnName: this.state.sort?.[0]?.field || '',
            sortOrder: this.state.sort?.[0]?.dir || ''
        };

        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.newResource = 0;
                        this.gridData = { data: data.returnObject.shiftDetails?.data ? data.returnObject.shiftDetails.data : [], total: data.returnObject.shiftDetails.total };
                        this.setReferanceDataOfClientsAndResources(data.returnObject);
                        this.resourceList.reset();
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

    getAvailableEmployeeForShift(data, searchString: string = ""): void {
        const actionUrl = this.configService.employeeController + this.configService.getRosterAvailableEmployees;
        let clientId = [];
        data.clientId.split(',').map(item => clientId.push({ optionId: Number(item) }))
        let params: any = {
            subsidiaryId: this.subsidiary,
            startDatetime: data.actualStartDate + "+00:00",
            endDatetime: data.actualEndDate + "+00:00",
            searchParam: searchString,
            clientId: clientId
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                       this.employees = data.returnObject.filter(x=> x.isAvailable == true);
                       this.allEmployees = data.returnObject.filter(x=> x.isAvailable == true);
                       this.bindRestrictedFlags();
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

    bindRestrictedFlags() {
        this.employees.map(a => {
            if (a.reason !== null && (a.reason.includes('Restricted') || a?.reason == 'Restricted')) {
                a.isRestricted = true;
            }else {
                a.isRestricted = false;
            }
        });
    }

    editMode(data: any): void {
        this.resourceList.reset();
        this.getAvailableEmployeeForShift(data);
    }

    handleResourceFilter(value): void {
        this.employees = this.allEmployees.filter(
            (s) => s.userName.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    handleResourceSelection(value, shiftId): void {
        this.editShift = shiftId;
        this.newResource = value;
        this.gridData.data.forEach(row => {
            if (row.shiftId !== shiftId) {
                row.selectedEmployee = null;
            }
        });
    }

    updateResource(data): void {
        this.isLoading = true;
        const actionUrl = this.configService.franchiseeDashboardController + this.configService.updateResource;
        const params: any = {
            shiftId: data.shiftId,
            oldEmployeeId: data.resourceId,
            newEmployeeId: this.newResource,
            isForceAccepted: false,
            isStaffActive: true
        };
        this._dataService.put<any>(actionUrl, params)
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.reloadGrid();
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

    navigateToShift(shiftId: number): void {
        if (shiftId != undefined && shiftId > 0) {
            const url = this.router.serializeUrl(this.router.createUrlTree(['./dashboard/roster/roster-view-by-resource', { 'shiftId': shiftId }]));
            window.open(url, '_blank');
        }
    }

    bgColor(status: string, isStatus: boolean): string {
        return status == 'TimeOff' ? 'bg-time-off': status == 'StaffInactive' ? 'bg-staff-inactive' : 'bg-availability';
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    public setReferanceDataOfClientsAndResources(data) {
        if (data) {
            this.requestedClientsData = data.clients ? data.clients.map((o) => ({ name: o.clientName,id:o.clientId })) : [];
            this.resourceData = data.resources ? data.resources.map((o) => ({ name: o.resourceName,id:o.resourceId })) : [];
            this.shiftTypesData = data.clientTypes ? data.clientTypes.map((o) => ({ name: o.name,id:o.id })) : [];
        }
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.globalFilterVal = event;
        this.getStaffReallocationShifts();
    }

    public resetFilterFormGroup(){
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.isOpened = false;
        this.state.filter.filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.filterFormGroup.reset();
        this.getStaffReallocationShifts();
    }

    public applyFilter(){
        this.searchField.nativeElement.value = '';
        this.isOpened = false;
        let filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        let nestedFiltersShiftType = [];
        let nestedFiltersResources = [];
        let nestedFiltersClients = [];

        if (this.filterFormGroup.controls.shiftType.value) {
            if (this.filterFormGroup.controls.shiftType.value.length > 1) {
                this.filterFormGroup.controls.shiftType.value.forEach((item) => {
                    nestedFiltersShiftType.push({ field: 'shiftType', value: item.name, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.shiftType.value.length == 1) {
                nestedFiltersShiftType.push({ field: 'shiftType', value: this.filterFormGroup.controls.shiftType.value[0].name, operator: 'eq' })
            }
        }

        if (this.filterFormGroup.controls.clientName.value) {
            if (this.filterFormGroup.controls.clientName.value.length > 1) {
                this.filterFormGroup.controls.clientName.value.forEach((item) => {
                    nestedFiltersClients.push({ field: 'clientName', value: item.name, operator: 'contains' })
                })
            }
            else if (this.filterFormGroup.controls.clientName.value.length == 1) {
                nestedFiltersClients.push({ field: 'clientName', value: this.filterFormGroup.controls.clientName.value[0].name, operator: 'contains' })
            }
        }

        if (this.filterFormGroup.controls.resourceName.value) {
            if (this.filterFormGroup.controls.resourceName.value.length > 1) {
                this.filterFormGroup.controls.resourceName.value.forEach((item) => {
                    nestedFiltersResources.push({ field: 'resourceName', value: item.name, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.resourceName.value.length == 1) {
                nestedFiltersResources.push({ field: 'resourceName', value: this.filterFormGroup.controls.resourceName.value[0].name, operator: 'eq' })
            }
        }

        if(nestedFiltersShiftType[0]){
            filters.push({ logic: 'or', filters: nestedFiltersShiftType })
        }

        if(nestedFiltersClients[0]){
            filters.push({ logic: 'or', filters: nestedFiltersClients })
        }

        if(nestedFiltersResources[0]){
            filters.push({ logic: 'or', filters: nestedFiltersResources })
        }

        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getStaffReallocationShifts();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }
}
