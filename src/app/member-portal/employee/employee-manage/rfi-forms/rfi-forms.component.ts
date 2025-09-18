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
import { Employee } from '../models/employee';
import { RFIFormsSelectionDialogComponent } from './rfi-forms-selection-dialog/rfi-forms-selection-dialog.component';
import { RfiFormManageComponent } from './rfi-form-manage/rfi-form-manage.component';

@Component({
    selector: 'app-rfi-forms',
    templateUrl: './rfi-forms.component.html',
    styleUrls: ['./rfi-forms.component.scss']
})
export class RfiFormsComponent implements OnInit {
    [x: string]: any;
    @Input('formData') currentEmployee: Employee;
    @Output('dataSaveFunc') formSaveEvent = new EventEmitter<object>();

    public gridData: GridDataResult;
    model: any = {};
    showRfiFormView: boolean = false;
    rfiTabError: boolean = false;
    employeeRfiFormIssueAllowed: boolean = false;
    availableRfiForms: any;

    @Output() tabError = new EventEmitter<{ "componentName": string, "errorStatus": boolean }>();

    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings; 
    public userId;

    constructor(private router: Router,
        private _dataService: DataService,
        private configService: Configuration,
        private RFIFormManageDialog: MatDialog,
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
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.state.filter.filters =[];
        this.state.filter.filters.map(f => (f['field'] === "issuedDate" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
        this.state.filter.filters.map(f => (f['field'] === "completedDate" ? f['operator'] = "eq" : f['operator'] = f['operator'])); 
        this.gridData = process(this.model, this.state);
    }

    public navigateToLink(id?: number) {
        if (id != null) {
            this.router.navigate(['./dashboard/employee/rfi-form-manage', { rfiFormHeaderId: id, employeeId: this.currentEmployee.id, userId: this.currentEmployee.userId }]);
        }
    }

    navigateToPreviousStage() {
        this.router.navigate(['./dashboard/landing']);
    }

    loadData() {
        this.getEmployeeRfiForms();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed

        if (changes['currentEmployee']) {
            if (this.currentEmployee.id) {
                this.getAvailableRfiForms();
                this.loadData();
            }
        }
    }

    onBackAction(showItemView: boolean) {
        this.loadData();
    }

    getEmployeeRfiForms() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.rfiFormController + this.configService.getEmployeeRfiForms;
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
                        this.updateTabStatus();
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

    getAvailableRfiForms() {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configService.rfiFormController + this.configService.getAvailableRfiForms;
        const params: any = {
            "id": this.currentEmployee.id
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.availableRfiForms = data.returnObject;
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

        this.permissionsService.hasPermission(PermissionList.EmployeeRfiFormIssue).then((success) => {
                
            this.employeeRfiFormIssueAllowed = success;
        })
    }

    updateTabStatus() {
        let returnObj = { "componentName": "RfiFormsComponent", "errorStatus": this.model.filter(x => x.employeeRfiFormHeaderStatusId == 2).length == this.model.length ? false : true }
        this.tabError.emit(returnObj);
    }

    openRRIFormsDialog() {

        const dialogRef = this.confirmationDialog.open(RFIFormsSelectionDialogComponent, { width: '48%',
        height: '100%',
        panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
        position: { right: '0', top: '0' } });
        dialogRef.componentInstance.model = this.availableRfiForms;
        dialogRef.componentInstance.employeeId = this.currentEmployee.id;

        dialogRef.afterClosed().subscribe(result => {
            this.getEmployeeRfiForms();
        });
    }

    openRRIFormsManage(formHeaderId) {

        const dialogRef = this.RFIFormManageDialog.open(RfiFormManageComponent, {
            data: {
                formHeaderId: formHeaderId,
                userId: this.currentEmployee.userId,
                employeeId: this.currentEmployee.id
            },
            width: "48%",
            height: "100%",
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            disableClose: true,
            position: { right: "0", top: "0" },
        });

        dialogRef.afterClosed().subscribe(result => {
            this.getEmployeeRfiForms();
        });
    }
}
