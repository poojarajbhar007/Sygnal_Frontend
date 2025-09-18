import { Component, OnInit, Input } from '@angular/core';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { DataService } from 'src/shared/services/global/data.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import moment from 'moment';
import { Constants } from 'src/shared/constants/constant';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { CreateTimeOffDialogComponent } from './create-time-off-dialog/create-time-off-dialog.component';

@Component({
    selector: 'app-time-off-request',
    templateUrl: './time-off-request.component.html',
    styleUrls: ['./time-off-request.component.scss']
})
export class TimeOffRequestComponent implements OnInit {

    @Input() employeeId: number;
    @Input() leaveType: number;
    @Input() teamMemberTypeId: number;

    public gridData: GridDataResult = { data: [], total: 0 };
    public model: any = {};
    public state: State;
    public paginationConfig: PagerSettings;
    public isEditable: boolean = false;
    public editUser: number;
    private languageFileObject: any;

    constructor(
        private _dataService: DataService,
        public _paginationService: PaginationConfigService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        public dialog: MatDialog
    ) {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;
        this.languageFileObject = configService.languageFileObject;
    }

    ngOnInit(): void {
        this.getEmpTimeOff();
    }

    openConfirmationDialog(id): void {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: this.languageFileObject.default.App.Dashboard.Employee.Timeoff.DeleteConfirmMsg,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result && result !== "") {
                this.cancelEvt(id);
            }
        });
    }

    cancelEvt(id?: number) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.employeeTimeOffController + this.configService.deleteEmpTimeOff + `?empId=${this.employeeId}`;
        const object: any = [id];

        this._dataService.delete<any>(actionUrl, object)
            .pipe(
                finalize(() => this.blockUIService.stopBlockUILoader())
            )
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.Employee.Timeoff.TimeOffDeletionSuccessMsg, title: 'Success' });
                        this.getEmpTimeOff();
                    } else {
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

    public dataStateChange(state: DataStateChangeEvent): void {
        state.filter.filters.map((item) => {
            if (item['field'] === 'startDate' || item['field'] === 'endDate' || item['field'] === 'createdDate') {
                item['value'] = moment(item['value']).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE)
            }
        })
        this.state = state;
        this.getEmpTimeOff();
    }

    getEmpTimeOff() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.employeeTimeOffController + this.configService.getEmpTimeOff;

        const params = {
            skip: this.state.skip,
            take: this.state.take,
            filter: this.state.filter,
            sort: this.state.sort,
            employeeId: this.employeeId,
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(
                finalize(() => this.blockUIService.stopBlockUILoader())
            )
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total };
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

    getLocalDateTime(dateTime) {
        return moment(dateTime).utc().format(Constants.DATE_TIME_WITH_AM_PM);
    }

    openCreateTimeOffCreation() {
        const dialogRef = this.dialog.open(CreateTimeOffDialogComponent, {
        data: { leaveType : this.leaveType,employeeId: this.employeeId,teamMemberTypeId :this.teamMemberTypeId},
        width: '48%',
        height: '100%',
        panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
        position: { right: '0', top: '0' } });
        dialogRef.afterClosed().toPromise().then((data) => {
            this.getEmpTimeOff();
        })
    }
}
