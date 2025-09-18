
import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import { DataService } from '../../../../../../../shared/services/global/data.service';
import { PaginationConfigService } from '../../../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { FormHandlerService } from '../../../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../../../shared/services/global/notification.service';

@Component({
    selector: 'user-search-dialog',
    templateUrl: './user-search-dialog.component.html'
})

export class UserSearchDialogComponent implements OnInit {

    public userList: any[] = [];
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public selectedUsers: any[] = [];
    onAdd = new EventEmitter();

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<UserSearchDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService,
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {

        this.loadUserList();
        
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.userList, this.state);
    }

    loadUserList() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + "GetUserDetails";

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.userList = data.returnObject;
                            this.labelSelectedUsers();
                            this.gridData = process(this.userList, this.state);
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

    labelSelectedUsers() {

        _.each(this.selectedUsers, function (user, i) {
            var filteredUser = _.filter(this.userList, function (u) {

                return u.userId === user.userId;
            }, this);

            if (filteredUser && filteredUser.length > 0) {
                filteredUser[0].isSelected = true;
            }
        }, this)
    }

    selectUser(user: any) {
        //this.selectedUsers.push(user);
        user.isSelected = true;
        this.onAdd.emit(user);
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}