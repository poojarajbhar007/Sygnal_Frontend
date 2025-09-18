
import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA} from '@angular/material/dialog';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';
import { Constants } from '../../../../../../../shared/constants/constant';
import * as _lodash from 'lodash';
import moment from 'moment';

@Component({
    selector: 'roster-user-assignment-dialog',
    templateUrl: './roster-user-assignment-dialog.component.html'
})

export class RosterUserAssignmentDialogComponent implements OnInit {

    public userList: any[] = [];
    public gridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    public selectedUsers: any[] = [];
    public existingUsers: any[];
    public eventSubsidiaries: any[];
    public clientTypeId: any = 0;
    onAdd = new EventEmitter();
    referenceDataType: number;
    private languageFile: any;
    public isAllChecked = false;
    public isMultiSelect = true;
    public start: any;
    public end: any;
    public isClientData: boolean = false;
    public isResourceData: boolean = false;

    constructor(private blockUIService: UILoaderService, public dialogRef: MatDialogRef<RosterUserAssignmentDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any,
        private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService,
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = _lodash.cloneDeep(this.paginationService.state);
        if (data.isMultiSelect !== undefined) { this.isMultiSelect = data.isMultiSelect; }
    }

    ngOnInit(): void {
        this.loadUserList();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.userList, this.state);
    }

    public getDialogTitle(): string {
        if (this.referenceDataType === 1) {
            return this.languageFile.default.App.Dashboard.Roster.UserAddDialog.ClientSearchTitle;
        }
        if (this.referenceDataType === 2) {
            return this.languageFile.default.App.Dashboard.Roster.UserAddDialog.ResourceSearchTitle;
        }
        if (this.referenceDataType === 3) {
            return this.languageFile.default.App.Dashboard.Roster.UserAddDialog.BPSearchTitle;
        }
        if (this.referenceDataType === 4) {
            return this.languageFile.default.App.Dashboard.Roster.UserAddDialog.ShiftManagerSearchTitle;
        }
        if (this.referenceDataType === 5) {
            return this.languageFile.default.App.Dashboard.Roster.UserAddDialog.DocumentTypeSearchTitle;
        }
    }

    getUserList(referenceDataType: number) {
        this.blockUIService.startBlockUILoader();
        this.isClientData = true;
        this.isResourceData =  !this.isClientData ;
        const url = this.configs.rosterController + this.configs.getReferenceDetails;
        const params: any = { referenceType: referenceDataType === 4 ? 2 : referenceDataType, eventSubsidiaries: this.eventSubsidiaries, clientTypeId: this.clientTypeId ? this.clientTypeId : 0 };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.userList = response;
                            this.removeExistingUsers();
                            this.userList = this.referenceDataType === 1 ? this.userList.filter(user => user.isActive == true) : this.userList;
                            this.gridData = process(this.userList, this.state);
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

    getAvailableResourceList() {
        this.blockUIService.startBlockUILoader();
        this.isResourceData = true;
        this.isClientData = ! this.isResourceData;
        const url = this.configs.employeeController + this.configs.getRosterAvailableEmployees;
        let startDateTime = moment(this.start).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + "+00:00";
        let endDateTime = moment(this.end).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) + "+00:00";
        const params: any = { subsidiaryId: this.eventSubsidiaries[0].subsidiaryId, startDateTime: startDateTime, endDateTime: endDateTime };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.userList = response.map(res => {
                                return {
                                    userId: res.empId,
                                    firstName: res.firstName,
                                    lastName: res.lastName,
                                    userName: res.userName,
                                    maxWorkHour: res.maxWorkHour,
                                    utilizedHours: res.utilizedHours,
                                    remainingHours: res.remainingHours,
                                    isAvailable: res.isAvailable,
                                    reason: res.reason,
                                    percentUtilized : res.percentUtilized
                                }
                            });
                            this.removeExistingUsers();
                            this.gridData = process(this.userList, this.state);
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

    loadUserList() {
        this.referenceDataType === 2 ? this.getAvailableResourceList() : this.getUserList(this.referenceDataType);
    }

    removeExistingUsers() {

        _.each(this.existingUsers, function (user, i) {
            this.userList = _.reject(this.userList, function (s) {
                return s.userId === user.userId;
            });
        }, this)
    }

    selectUser(user: any) {
        if (user.isSelected) {
            user.isSelected = false;
            //removes added user
            this.selectedUsers = _.reject(this.selectedUsers, function (s) { return s.userId === user.userId; });
        }
        else {
            user.isSelected = true;
            this.selectedUsers.push(user);
        }
    }

    addUsers() {
        this.selectedUsers = _.filter(this.userList, function (o) { return o.isSelected === true; });
        if (this.selectedUsers && this.selectedUsers.length > 0) {
            this.onAdd.emit(this.selectedUsers);
            this.dialogRef.close({ event: 'Cancel' });
        }
        else {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.UserSelectionErroMsg);
        }
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

    selectAllFields(data: any) {
        this.userList.map(a => { a.isSelected = data.target.checked; });
    }

    selectLineItem(lineItem: any) {
        this.userList.map(a => { a.isSelected = false; });
        lineItem.isSelected = true;
    }
}