import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from "@angular/core";
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { ConfirmationDialogComponent } from '../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from '../../../../shared/services/global/storageuserdetailshandler';
import { Configuration } from '../../../../shared/utilities/configuration';
import { UserManageComponent } from "../manage/user-manage.component";
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import * as _ from 'underscore';
import { Subject, Subscription } from "rxjs";
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { GlobalFilters, UserType } from "src/shared/constants/constant";
import { ClientOffBoardingDialogComponent } from "../../client/manage/client-off-boarding-dialog/client-off-boarding-dialog.component";
import moment from "moment";

@Component({
    selector: "user-landing-component",
    templateUrl: "./user-landing.component.html",
    styleUrls: ["./user-landing.component.scss"]
})
export class UserLandingComponent implements OnInit, OnDestroy {

    public state: State;
    public paginationConfig: PagerSettings;
    public gridData: GridDataResult;
    private userList: any[];
    private authServerUrl: string;
    public isLoading: boolean;
    public referenceData: any;
    public userData: any;
    public isStatusChangePermission: boolean = false;
    public allSubsidiariesPermission: boolean = false;
    public filterFormGroup: UntypedFormGroup;
    public userTypeArray= [];
    public defaultUserType = {
        name: '------ Select User Type -------',
        value: null
    };
    public defaultAssignedRole = {
        name: '------ Select Assigned Role -------',
        value: null
    };
    public subsidiaryPlaceholder = '------ Select Subsidiary -------';
    public subsidiaries = [];
    public assignedRolesArray = [];
    public globalSearchPlaceholder = '';
    public userTypes = UserType;

    private languageFileObject: any;
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public filterCriterion: any = {};
    public offBoardingDate;
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog, public _paginationService: PaginationConfigService,
        private _dataService: DataService,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private router: Router,
        private confirmationDialog: MatDialog,
        private storageUserDeailsHandler: StorageUserDetailsHandlerService,
        private route: ActivatedRoute,
        private blockUIService: UILoaderService,
        private permissionsService: NgxPermissionsService
    ) {
        this.languageFileObject = this.configService.languageFileObject;
        this.authServerUrl = configService.authServerAPIURL;
        this.state = _paginationService.state;
        this.paginationConfig = _paginationService.paginationConfig;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.UserLanding.join(', ');
    }

    ngOnInit() {
        this.getRefferenceData();
        this.isStatusChangePermission = this.permissionsService.getPermission(PermissionList.UserEdit) ? true : false;
        this.allSubsidiariesPermission = this.permissionsService.getPermission(PermissionList.ViewAllSubsidiaryAssignedUsers) ? true : false;
        this.referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        this.assignedRolesArray = _.sortBy(_.where(this.referenceData, { typeId: ReferenceDataTypes.ROLES }) as IReferenceData[]);
        this.intializeComponents();
        this.getUsers();
        this.initializeFormData();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));
    }

    public invokeGlobalSearch(event){
        this.filterCriterion = {};
        this.isOpened = false;
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.length > 0) {
            this.filterCriterion.filterGlobalSearch = event;
        } else {
            delete this.filterCriterion.filterGlobalSearch;
        }
        this.getUsers();
    }

    public initializeFormData(){
        this.filterFormGroup = new UntypedFormGroup({
            name: new UntypedFormControl(null),
            userType: new UntypedFormControl(null),
            assignedRoles: new UntypedFormControl(null),
            assignedSubsidiaries: new UntypedFormControl(null),
        })
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        if(this.state?.sort[0]?.dir){
            let sort = this.state.sort[0];
            this.filterCriterion.orderByColumnName = sort.field;
            this.filterCriterion.sortOrder = sort.dir;
        } else {
            delete this.filterCriterion.orderByColumnName;
            delete this.filterCriterion.sortOrder;
        }
        this.getUsers();
    }

    intializeComponents() {
        this.paginationConfig = this._paginationService.updatePagination();
        this.state = this._paginationService.state;

    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public resetFilterForm() {
        this.filterCriterion = {};
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.getUsers();
        this.isOpened = false;
    }

    public applyFilter() {
        let subsidiaryArray = [];
        this.isOpened = false;
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.searchField.nativeElement.value = '';
        if(this.filterFormGroup.controls.name.value){
            this.filterCriterion.filterUserName = this.filterFormGroup.controls.name.value;
        }
        if(this.filterFormGroup.controls.userType.value){
            this.filterCriterion.filterUserType = Number(this.filterFormGroup.controls.userType.value);
        }
        if(this.filterFormGroup.controls.assignedRoles.value){
            this.filterCriterion.filterUserRole = Number(this.filterFormGroup.controls.assignedRoles.value);
        }
        if(this.filterFormGroup.controls.assignedSubsidiaries.value && this.filterFormGroup.controls.assignedSubsidiaries.value.length > 0){
            this.filterFormGroup.controls.assignedSubsidiaries.value.map((item) => {
                subsidiaryArray.push(Number(item.value));
            })
            this.filterCriterion.filterUserSubsidiary = subsidiaryArray;
        }
        this.getUsers();
        if (this.filterCriterion?.filterUserSubsidiary || this.filterCriterion?.filterUserRole || this.filterCriterion?.filterUserType || this.filterCriterion?.filterUserName) {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    getUsers() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.userController + 'GetAllUsers';
        let params : any = {
            skip: this.state.skip,
            take: this.state.take,
            ...this.filterCriterion
        }
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {

                    if (!data.isError) {
                        this.userList = data.returnObject;
                        this.gridData = { data: [], total: 0 };
                        setTimeout(() => {
                            this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total }
                        });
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

    navigateToPreviousStage() {

    }

    navigateToLink() {

    }

    // edit(data: any) {
    //     this.router.navigate(['./dashboard/user/user-manage', { uniqueUserId: data.uniqueId }]);
    // }

    // redirectToManage() {
    //     this.router.navigate(['./dashboard/user/user-manage']);
    // }

    resetPassword(useremail) {
        this.isLoading = true;


        const params: any = {
            "email": useremail,
            "createdBy": this.storageUserDeailsHandler.getLoggedInUserUniqueUserId()
        };

        const url: string = this.configService.authAccountController + 'ResetPassword';

        this._dataService
            .getAllByPost(url, params, this.authServerUrl)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe((data: any) => {
                if (data != null) {
                    if (data.isError) {
                        //error messages here
                        this.notificationService.error(data.messages[0].description);
                        this.isLoading = false;
                    }
                    else {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.PasswordResetSuccessfully, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                    }
                }
            }, error => () => {
                this.isLoading = false;

            });

    }

    publishConfirmation(useremail) {

        const modelObject = {
            message: this.languageFileObject.default.App.Dashboard.User.ResetPasswordConfirmation,
            buttonOne: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, {
            data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd"
        });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.resetPassword(useremail);
            }
        });
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    closeModal() {
        this.isOpened = false;
    }

    openDialogUserSettings(item: any = null): void {
        const dialogRef = this.dialog.open(UserManageComponent, {
            data: {
                title: "Create Client",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                submitCallback: (result) => this.postUpdateAction(result),
                referenceData: this.referenceData,
                id: item.userUniqueId
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.getUsers();
            }
        });
    }

    public onCellClick(event: any): void {
        const clickedColumnName = event.column.field;

        if (clickedColumnName === "isActive") {
            return;
        }
        const lastColumnIndex = event.sender.columns.length - 1;
        const clickedColumnIndex = event.columnIndex;

        if (clickedColumnIndex === lastColumnIndex) {
            return;
        }
        if (event.columnIndex != 0) {
            this.openDialogUserSettings(event.dataItem);
        }
    }

    postUpdateAction(result: any) {
        throw new Error("Method not implemented.");
    }

    changeStatusToggle(event: any, userUniqueId: string, dataItem: any) {
        const modelObject = {
            message: dataItem.userType === "Employee"
                ? event.source.checked ? this.languageFileObject.default.App.Dashboard.User.StatusChangeConfirmation : this.languageFileObject.default.Shared.ConfirmationPopupMessage.DeactivateMessage
                : event.source.checked ? this.languageFileObject.default.App.Dashboard.User.StatusChangeConfirmation : this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.DeactivateMessage,
            alertMsg: dataItem.userType != "Employee" && event.source.checked ? this.languageFileObject.default.App.Dashboard.ClientManage.AlertMsg : "",
            buttonOne: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.Yes,
            buttonTwo: this.languageFileObject.default.App.Dashboard.FormBuilder.PublishiForm.No
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, {
            data: modelObject, disableClose: true, width: "500px", panelClass: "hcc-cd"
        });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                if (dataItem.userType === "Employee") {
                    this.updateUserStatus(dataItem);
                }
                else {
                    if (!event.checked) {
                        const dialogRef = this.dialog.open(ClientOffBoardingDialogComponent, {
                            width: '40%',
                            maxWidth: '500px',
                            height: 'auto',
                            panelClass: 'client-offboarding-dialog',
                            data: {
                                clientName: dataItem.name,
                                clientId: dataItem.id,
                                onboardingDate: dataItem.onboardingDate,
                                offboardingDate: dataItem.offboardingDate
                            }
                        });

                        dialogRef.componentInstance.onAdd.subscribe((result) => {
                            if (result) {
                                this.updateUserStatus(dataItem);
                                this.offBoardingDate = moment(result).utcOffset(0, true).format();
                                dialogRef.close();
                            }
                            else {
                                event.source.checked = !event.source.checked; 
                            }
                        });
                    }
                    else {
                        this.updateUserStatus(dataItem);
                    }
                }
            } else {
                event.source.checked = !event.source.checked; 
            }
        });
    }
    

    updateStatus(status: boolean) {
        this.blockUIService.startBlockUILoader();
        this.userData.isActive = !status;
        this.userData.offBoardingDate = !status ? null : this.offBoardingDate ?? null;

        const url = this.configService.userController + 'SaveLocalUser';

        this._dataService.add<any>(url, this.userData)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess();
                        this.getUsers();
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

    public getRefferenceData() {
        var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            this.userTypeArray = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USER_TYPES }) as IReferenceData[]);
            this.subsidiaries = this.allSubsidiariesPermission? _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[]) :_.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[]);
        }
    }

    public ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.filterCriterion = {};
        this.isFilterApplied = false;
    }

    public updateUserStatus(dataItem) {
        this.blockUIService.startBlockUILoader();
        const url = this.configService.userController + 'FindLocalUserByUniqueId';
        var params: any = {
            UniqueId: dataItem.userUniqueId
        };

        this._dataService.getAllByPost<any>(url, params)
            .pipe()
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (data.returnObject) {
                            this.userData = data.returnObject;
                            this.updateStatus(dataItem.isActive);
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
}
