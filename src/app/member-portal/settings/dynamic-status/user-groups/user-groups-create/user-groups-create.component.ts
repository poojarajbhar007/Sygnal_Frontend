import { ActivatedRoute, Router } from '@angular/router';
import { OnInit, Component, Inject } from '@angular/core';
import { UntypedFormGroup, Validators, UntypedFormBuilder } from '@angular/forms';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { MatDialog, MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import * as _lodash from 'lodash';
import { from } from 'rxjs';
import { DataService } from '../../../../../../shared/services/global/data.service';
import { Configuration } from '../../../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../../../../shared/services/global/notification.service';
import { UserSearchDialogComponent } from './user-dialog/user-search-dialog.component';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../../../shared/services/global/pagination-config.service';

@Component({
    selector: 'user-groups-create',
    templateUrl: './user-groups-create.component.html'
})

export class UserGroupCreateComponent implements OnInit {

    public userGroupForm: UntypedFormGroup;
    public isViewMode: boolean = false;
    public userGroupId: number;
    public value: any;
    private languageFile: any;
    public formHeading: string;
    public selectedUsers: any[] = [];

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    public statusTypeId: number;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private fb: UntypedFormBuilder, private userSearchDialog: MatDialog, private paginationService: PaginationConfigService, @Inject(MAT_DIALOG_DATA) public data: any,
        public dialogRef: MatDialogRef<UserGroupCreateComponent>
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {
        this.userGroupId = this.data.id;
        this.statusTypeId = this.data.statusTypeId;

        this.formHeading = this.userGroupId ? this.languageFile.default.App.Dashboard.UserGroups.Create.EditUserGroup : this.languageFile.default.App.Dashboard.UserGroups.Create.CreateUserGroup;

        if (this.userGroupId > 0) {
            this.isViewMode = true;
        }

        this.initializeFormControls();
        this.changeFormViewMode();
        this.loadUserGroupDetails();
    }

    private initializeFormControls() {

        this.userGroupForm = this.fb.group({
            name: ['', Validators.required]
        });

    }

    changeFormViewMode() {
        if (this.isViewMode) {
            this.userGroupForm.disable();
        }
        else {
            this.userGroupForm.enable();
        }
    }

    loadUserGroupDetails() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.dynamicStatusController + 'GetUserGroupById';
        var params: any = {
            userGroupId: this.userGroupId == null ? 0 : this.userGroupId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindInitialFormData(data.returnObject);
                        }
                    }
                    this.blockUIService.stopBlockUILoader();
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    bindInitialFormData(data: any) {
        if (!_.isEmpty(data)) {
            if (!_.isEmpty(data.userGroupDetails)) {
                this.userGroupForm.patchValue(data.userGroupDetails);

                this.selectedUsers = data.userGroupDetails?.userDetails;
                this.gridData = process(this.selectedUsers, this.state);
            }
        }
    }

    bindDataToBeSaved(saveData: any) {
        var saveDataObj = {};

        this.userGroupId ? saveData['id'] = this.userGroupId : null;
        saveDataObj = saveData;
        saveDataObj['userDetails'] = this.selectedUsers;
        return saveDataObj;
    }

    public saveUserGroupDetails() {

        this.formHandlerService.formValidation(this.userGroupForm);
        if (this.userGroupForm.valid) {
            if (this.selectedUsers.length == 0) {
                this.notificationService.error(this.languageFile.default.App.Dashboard.UserGroups.Create.NoUsersErrorMsg);
            }
            else {
                this.blockUIService.startBlockUILoader();
                var saveObj = this.userGroupForm.getRawValue();
    
                var dataToBeSaved = this.bindDataToBeSaved(saveObj);
                const url = this.configs.dynamicStatusController + 'SaveUserGroupDetails';
                this._dataService.add<any>(url, dataToBeSaved)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                this.notificationService.sucess();
                                this.dialogRef.close(true);
                                if (!this.userGroupId) {
                                    this.userGroupId = data.returnObject.id;                                  

                                    this.navigateToRoute(true);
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
        }
    }

    assignUsers() {
        const dialogRef = this.userSearchDialog.open(UserSearchDialogComponent, {            
        width: '48%',
        height: '100%',
        position: { right: '0', top: '0' }
    });
        dialogRef.componentInstance.selectedUsers = this.selectedUsers;
        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {               
            }
        });

        const sub = dialogRef.componentInstance.onAdd.subscribe((result) => {
            this.selectedUsers.push(result);
            this.gridData = process(this.selectedUsers, this.state);
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.selectedUsers, this.state);
    }

    public removeUser(user: any) {
        if (user['userId']) {
            var refinedUsers = _.reject(this.selectedUsers, function (d) { return d.userId === user['userId']; });
            this.selectedUsers = refinedUsers;
            this.gridData = process(this.selectedUsers, this.state);
        }
    }

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/settings/user-groups/add', { userGroupId: this.userGroupId, statusTypeId: this.statusTypeId  }]);
        else
            this.router.navigate(['./dashboard/settings/user-groups', { statusTypeId: this.statusTypeId }]);
    }
}