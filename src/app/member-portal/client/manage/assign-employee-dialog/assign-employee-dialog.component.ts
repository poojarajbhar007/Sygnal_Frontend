import { Component, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-assign-employee-dialog',
  templateUrl: './assign-employee-dialog.component.html',
  styleUrls: ['./assign-employee-dialog.component.scss']
})
export class AssignEmployeeDialogComponent implements OnInit {

    public gridData: GridDataResult;
    public model: any[];
    // pagination for grid
    public state: State;
    public paginationConfig: PagerSettings;
    public empList: any[];
    dialogRef: any;

    constructor(public dialog: MatDialogRef<AssignEmployeeDialogComponent>
        , @Inject(MAT_DIALOG_DATA) public data: any
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService
        , public _paginationService: PaginationConfigService
        , private configs: Configuration) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.model = data.employees;
    }

    ngOnInit(): void {
        this.loadEmpList();
    }

    loadEmpList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.employeeController + 'GetEmployees';

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.empList = data.returnObject;
                            this.removeExsistsEmployees();
                            this.gridData = process(this.empList, this.state);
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

    removeExsistsEmployees() {
        if (this.model !== null && this.model != undefined && this.model.length > 0) {
            for (var m of this.model) {
                this.removeElementFromArray(m);
            }
        }
    }

    removeElementFromArray(element: any) {
        this.empList.forEach((value, index) => {
            if (value.id == element.id) this.empList.splice(index, 1);
        });
    }

    selectItem(dataItem: any) {
        this.dialog.close(dataItem);
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.empList, this.state);
    }

    closeDialog() { this.dialogRef.close(); }
}
