import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize } from 'rxjs/operators';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Employee } from '../../../models/employee';
import { EmployeeItem } from '../../../models/employee-item';
import { HrFormsSelectionDialogComponent } from './hr-forms-selection-dialog/hr-forms-selection-dialog.component';

@Component({
    selector: 'app-hr-forms',
    templateUrl: './hr-forms.component.html',
    styleUrls: ['./hr-forms.component.scss']
})
export class HrFormsComponent implements OnInit {
    @Input('currentEmployee') currentEmployee: Employee;
    @Input('currentEmployeeItem') currentEmployeeItem: EmployeeItem;
    @Output('dataSaveFunc') formSaveEvent = new EventEmitter<object>();

    public gridData: GridDataResult;
    model: any = {};
    showHrFormView: boolean = false;
    hrTabError: boolean = false;
    employeeItemHrFormIssueAllowed: boolean = false;
    availableHrForms: any;

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;

    constructor(private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public _paginationService: PaginationConfigService,
        private route: ActivatedRoute,
        private permissionsService: NgxPermissionsService,
        private confirmationDialog: MatDialog) {

        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
    }

    ngOnInit(): void {
        this.handlePermission();
        this.loadData(); 
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters.map(f => (f['field'] === "issuedDate" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
        this.state.filter.filters.map(f => (f['field'] === "completedDate" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
        this.gridData = process(this.model, this.state);
    }

    public navigateToLink(id?: number) {
        if (id != null) {
            this.router.navigate(['./dashboard/employee/hr-form-manage', { hrFormHeaderId: id, employeeId: this.currentEmployeeItem.employeeId, userId: this.currentEmployee.userId }]);
        }
    }

    loadData() {
        if (this.currentEmployeeItem.id)
            this.getEmployeeItemHrForms();
        this.getAvailableHrForms();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed

        if (changes['currentEmployeeItem']) {
            if (this.currentEmployeeItem.id) {
                this.getAvailableHrForms();
                this.loadData();
            }
        }
    }

    getEmployeeItemHrForms() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.hrFormController + this.configService.getEmployeeItemHrForms;
        const params: any = {
            "id": this.currentEmployeeItem.id
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.model = data.returnObject;
                        this.model.forEach((d) => {
                            if(d.issuedDate){
                                d.issuedDate = new Date(d.issuedDate);
                                d.issuedDate.setHours(0,0,0,0)
                            }
                            if(d.completedDate){
                                d.completedDate = new Date(d.completedDate);
                                d.completedDate.setHours(0,0,0,0)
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

    getAvailableHrForms() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.hrFormController + this.configService.getAvailableHrForms;
        const params: any = {
            "id": this.currentEmployeeItem.id ? this.currentEmployeeItem.id : 0
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.availableHrForms = data.returnObject;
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

    handlePermission() {

        this.permissionsService.hasPermission(PermissionList.EmployeeItemHRFormIssue).then((success) => {
               
            this.employeeItemHrFormIssueAllowed = success;
        })
    }

    openHrFormsDialog() {

        const dialogRef = this.confirmationDialog.open(HrFormsSelectionDialogComponent, { 'maxWidth': '800px' });
        dialogRef.componentInstance.model = this.availableHrForms;
        dialogRef.componentInstance.employeeItemId = this.currentEmployeeItem.id;
        dialogRef.componentInstance.employeeId = this.currentEmployee.id;

        dialogRef.afterClosed().subscribe(result => {
            if (this.currentEmployeeItem.id)
                this.getEmployeeItemHrForms();
        });
    }
}
