import { Component, Inject, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { MAT_DIALOG_DATA, MatDialog, MatDialogRef } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { UntypedFormGroup, UntypedFormBuilder, UntypedFormArray } from '@angular/forms';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';

@Component({
    selector: 'role-manage',
    templateUrl: './role-manage.component.html',
    styleUrls: ['./role-manage.component.scss']
})
export class RoleManageComponent implements OnInit {

    public roleId: number;
    public rolePermissionForm: UntypedFormGroup;
    public formHeading: string = 'Create';
    public moduleList: any[] = [];
    public collapseSts: boolean = true;
    public modules: UntypedFormArray;
    public permissionCount: number = 0;
    public isViewMode: boolean = false;
    public isSystemRole: boolean = false;
    private languageFile: any;
    public isRoleEditAllowed: boolean = false;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private notificationService: NotificationHandlerService, private router: Router, private formHandlerService: FormHandlerService,
        private customFieldDialog: MatDialog, private formBuilder: UntypedFormBuilder,
        @Inject(MAT_DIALOG_DATA) public data: any,
        private permissionsService: NgxPermissionsService,
        public dialogRef: MatDialogRef<RoleManageComponent>) {
        this.languageFile = configs.languageFileObject;
        this.isRoleEditAllowed = this.permissionsService.getPermission(PermissionList.RlEdit) ? true : false;
    }

    ngOnInit() {
        this.rolePermissionForm = this.formBuilder.group({
            'name': '',
            'description': '',
            'status': true,
            modules: this.formBuilder.array([])
        });

        this.roleId = this.data.roleId;
        this.formHeading = this.roleId ? this.languageFile.default.App.Dashboard.UserRoles.EditRole : this.languageFile.default.App.Dashboard.UserRoles.CreateRole;
        this.loadModuleWisePermissions();
    }

    setViewMode() {
        this.isViewMode = true;
        this.rolePermissionForm.disable();
        this.formHeading = this.languageFile.default.App.Dashboard.UserRoles.ViewRole;
    }

    private initializeFormControls(roleDetails: any) {

        var moduleGroup: UntypedFormArray = this.rolePermissionForm.get('modules') as UntypedFormArray;
        var count = 0;
        _.each(this.moduleList, function (module, i) {
            _.each(module.permissions, function (permission, j) {
                count = (i == 0 && j == 0) ? 0 : count + 1;

                if (!_.isEmpty(roleDetails?.rolePermissionDetails)) {
                    var savedPermission = _.filter(roleDetails?.rolePermissionDetails, function (perm) {
                        return perm.permissionId === permission['id'];
                    });
                    if (savedPermission.length > 0) {
                        moduleGroup.push(this.formBuilder.control(true));
                    }
                    else
                        moduleGroup.push(this.formBuilder.control(''));
                }
                else {
                    moduleGroup.push(this.formBuilder.control(''));
                }
                permission['index'] = count;
            }, this);

        }, this);


        if (roleDetails?.isSystemRole) {
            this.setViewMode();
            this.isSystemRole = true;
        }

        if (!this.isRoleEditAllowed) {
            this.rolePermissionForm.disable();
        }

        this.modules = this.rolePermissionForm.get('modules') as UntypedFormArray;
    }

    loadModuleWisePermissions() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.userRolesController + 'GetUserRolePermissions';
        var params: any = {
            roleId: this.roleId == null ? 0 : this.roleId
        };

        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind initial data
                        if (!_.isEmpty(data.returnObject)) {
                            this.moduleList = data.returnObject?.moduleWisePermissions;
                            this.initializeFormControls(data.returnObject?.roleDetails);

                            this.bindInitialFormData(data.returnObject?.roleDetails);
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
            this.rolePermissionForm.patchValue(data);
            if (!_.isEmpty(data.itemDetails)) {


            }
        }
    }

    navigateToRoute(isReroute: boolean) {
        if (isReroute)
            this.router.navigate(['./dashboard/role/add', { roleId: this.roleId }]);
        else
            this.router.navigate(['./dashboard/role']);
    }

    processPermissionDetails(rawUserInputs: any) {
        var count = 0;
        var selecttedPermissions: any[] = [];
        _.each(this.moduleList, function (module, i) {
            _.each(module.permissions, function (permission, j) {
                count = (i == 0 && j == 0) ? 0 : count + 1;
                var isSelected = rawUserInputs.modules[count];
                if (isSelected) {
                    var obj = {
                        'permissionId': permission.id
                    };
                    selecttedPermissions.push(obj);
                }
            }, this);

        }, this);
        return selecttedPermissions;
    }

    bindDataToBeSaved(saveData: any) {
        var saveDataObj = {};
        saveData['status'] = saveData['status'] ? saveData['status'] : false;
        saveData['id'] = this.roleId == null ? 0 : Number(this.roleId);
        saveData['isSystemRole'] = this.isSystemRole;

        var modulePermissions = this.processPermissionDetails(saveData);
        saveData['rolePermissionDetails'] = modulePermissions;
        saveDataObj['roleDetails'] = saveData;

        return saveDataObj;
    }

    saveRolePermissions() {

        this.formHandlerService.formValidation(this.rolePermissionForm);
        if (this.rolePermissionForm.valid) {
            this.blockUIService.startBlockUILoader();
            var saveObj = this.rolePermissionForm.getRawValue();

            var dataToBeSaved = this.bindDataToBeSaved(saveObj);
            const url = this.configs.userRolesController + 'AssignRolePermissions';

            this._dataService.add<any>(url, dataToBeSaved)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();

                            this.roleId = data.returnObject?.id;
                            this.dialogRef.close(true);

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
