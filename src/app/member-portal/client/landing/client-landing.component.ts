import { Component, OnInit, ViewChild, OnDestroy, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { GridDataResult, DataStateChangeEvent, PagerSettings, DataBindingDirective, ColumnMenuSettings } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from '../../../../shared/services/global/storageuserdetailshandler';
import { ReviewStatus } from '../../agreement/agreement-forms-register/constants';
import { ClientCreateAndEditComponent } from '../manage/client-create-and-edit/client-create-and-edit.component';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { SubsidySupplement, ClientTypes } from 'src/shared/constants/constant';
import { trigger, state, style, transition, animate } from '@angular/animations';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { Subject, Subscription } from "rxjs";
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { GlobalFilters } from 'src/shared/constants/constant';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as en from "../../../../assets/i18n/en.json";
import { ClientOffBoardingDialogComponent } from '../manage/client-off-boarding-dialog/client-off-boarding-dialog.component';
import moment from 'moment';

@Component({
    selector: 'client-landing',
    templateUrl: './client-landing.component.html',
    styleUrls: ["./client-landing.component.scss"],
    animations: [
        trigger('expandCollapse', [
            state('void', style({ height: '0', opacity: 0 })),
            state('*', style({ height: '*', opacity: 1 })),
            transition('void <=> *', animate(300)),
        ]),
    ],
})
export class ClientLandingComponent implements OnInit, OnDestroy {
    public expanded = false;

    public items = [
        { text: "Subsidy Management", routerLink: "./dashboard/priceList/line-items" },
        { text: "Notifications", icon: "k-i-bell" },
        { text: "Favourites", icon: "k-i-star-outline" },
        { text: "Date", icon: "k-i-calendar" },
    ];
    isViewAllSubsidiaries: boolean;
    isViewAllClient:boolean;
    
    public switchExpanded(): void {
        this.expanded = !this.expanded;
    }
    public gridData: GridDataResult;
    public isFilterHeaderPanelExpanded: boolean = false;
    public state;
    public paginationConfig: PagerSettings;
    public loggedInUserName;
    readonly reviewStatus: typeof ReviewStatus = ReviewStatus;
    public agreementStatusTypes: any[] = [{ name: 'Passed', agreementStatus: true }, { name: 'Failed', agreementStatus: false }];
    public reviewStatusTypes: any[] = [{ name: 'Pending', reviewStatus: 0 }, { name: 'Review Not Required', reviewStatus: 3 }, { name: 'Reviewed', reviewStatus: 1 }];
    public isLoading: boolean;
    public opened: boolean = false;
    public isOpened: Boolean = false;
    public clientTypesArray = [];
    public agreementStatusTypesF = [{ label: 'Signed', value: true }, { label: 'Pending', value: false }];
    public defaultAgreement = {
        label: '----- Select Agreement Status -----',
        value: null
    }
    public defaultClientTypes = 'Select Client Type';
    public clientTypePlaceholder = '----- Select Client Type -----';
    public subsidiaryPlaceholder = '----- Select Subsidiary -----';
    public filterFormGroup: UntypedFormGroup;
    public formHeaderId: number;
    public formHeaderAnswersId: number;
    public userUniqueId: number = 0;
    public clientHeaderDetails: any;
    public subsidiaries = [];
    public filteredSubsidiaries = [];
    public referenceDataList = {
        homeCareSubsidyRatesLevel: [],
        dementiaCognitionAndVeteransSupplement: [],
        eachdTopUpSupplement: [],
        oxygenAndEnternalFeedingSupplements: [],
        homeCareViabilitySupplement: [],
        ariaRates: []
    };
    public headerEnabled: boolean = false;
    public isClientViewAllowed: boolean = false;
    public isFilterApplied: boolean = false;
    public clientTypes = ClientTypes;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public clientCategory = [];
    public genders = [];
    public maritalStatuses = [];
    public globalSearchPlaceholder = '';
    public filterCriterion: any = { clientTypeIds: [], subsidiaryIds: [], agreementStatus: null };
    public isAllowToChangeStatus:boolean = false;
    @ViewChild(DataBindingDirective) dataBinding: DataBindingDirective;
    @ViewChild('searchField') searchField: ElementRef;
    public languageFileObject;
    public offBoardingDate;
    public participatioContributionCategory;

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration, private blockUIService: UILoaderService,
        private formHandlerService: FormHandlerService, private notificationService: NotificationHandlerService, private router: Router, private permissionsService: NgxPermissionsService,
        public paginationService: PaginationConfigService, private userService: StorageUserDetailsHandlerService, private dialog: MatDialog
    ) {
        this.state = paginationService.state;
        this.paginationConfig = paginationService.paginationConfig;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.Clients.join(', ');
        this.languageFileObject = en;
    }

    ngOnInit(): void {
        this.isClientViewAllowed = this.permissionsService.getPermission(PermissionList.ClientView) ? true : false;        
        this.isViewAllSubsidiaries = this.permissionsService.getPermission(PermissionList.ViewAllInSubsidiaries) ? true : false;
        this.isViewAllClient= this.permissionsService.getPermission(PermissionList.ViewAllClient) ? true : false;
        this.isAllowToChangeStatus =this.permissionsService.getPermission(PermissionList.ClientStatusChange) ? true : false;
        this.getReferenceData();
        this.initializeFormControls();
        this.loggedInUserName = this.userService.getLoggedInDisplayName();
        this.loadClientDetails();
        this.getClientHeaderDetails();
        this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(800),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    }

    ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.filterCriterion.sortingParam = [];
        if (this.state.sort[0]?.dir) {
            this.filterCriterion.sortingParam.push({
                field: this.state.sort[0].field,
                dir: this.state.sort[0].dir
            })
        }
        this.loadClientDetails();
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.filterCriterion = { clientTypeIds: [], subsidiaryIds: [], agreementStatus: null, sortingParam: this.filterCriterion.sortingParam };
        this.state.skip = this.paginationService.state.skip
        this.state.take = this.paginationService.state.take;
        if (event.length > 0) {
            this.filterCriterion.globalSearch = event
        } else {
            delete this.filterCriterion.globalSearch;
        }
        this.loadClientDetails();
    }

    searchFilter(event) {
        this.searchSubject.next(event);
    }

    loadClientDetails() {
        this.blockUIService.startBlockUILoader();
        this.isLoading = true;
        const url = this.configs.clientController + this.configs.getClientGridData;

        var params: any = {
            ...this.filterCriterion,
            pageNo: (this.state.skip / this.state.take) + 1,
            pageSize: this.state.take
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.gridData = { data: [], total: 0 };
                            setTimeout(() => {
                                this.gridData = { data: data.returnObject.clientGridData ? data.returnObject.clientGridData : [], total: data.returnObject.totalCount }
                            });
                        }
                    } else {
                        this.notificationService.error(null);
                    }
                    this.isLoading = false;
                }
            },
                error => () => {
                    this.blockUIService.stopBlockUILoader();
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    getClientHeaderDetails() {
        const url = this.configs.clientController + this.configs.getClientDetailHeader;

        var params: any = {};
        this._dataService.getAllByPost<any>(url, params)
            .subscribe(data => {
                if (data != null) {
                    this.clientHeaderDetails = data.returnObject;
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    navigateToAgreements(clientId: number) {
        this.router.navigate(['./dashboard/agreement', { id: clientId }]);
    }

    navigateToManage(clientId?: number) {

        if (clientId != undefined && clientId > 0 && this.isClientViewAllowed) {
            this.router.navigate([`./dashboard/client/manage/${clientId}`]);
            return;
        }
        this.router.navigate(['./dashboard/client/manage']);
    }

    onSliderEvent() {
        this.isFilterHeaderPanelExpanded = !this.isFilterHeaderPanelExpanded;
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
            clientType: new UntypedFormControl([]),
            agreementStatus: new UntypedFormControl(null),
            subsidiary: new UntypedFormControl([])
        });
    }

    resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.filterCriterion = { clientTypeIds: [], subsidiaryIds: [], agreementStatus: null, sortingParam: this.filterCriterion.sortingParam };
        delete this.filterCriterion.globalSearch;
        this.loadClientDetails();
        this.isOpened = false;
    }

    applyFilter() {
        this.searchField.nativeElement.value = '';
        this.isOpened = false;
        this.state.skip = this.paginationService.state.skip
        this.state.take = this.paginationService.state.take;
        delete this.filterCriterion.globalSearch;
        this.filterCriterion = { clientTypeIds: [], subsidiaryIds: [], agreementStatus: null };

        if (this.filterFormGroup.controls.clientType.value) {
            if (this.filterFormGroup.controls.clientType.value.length > 1) {
                let array = [];
                this.filterFormGroup.controls.clientType.value.forEach((item) => {
                    array.push({ optionId: Number(item.value) })
                })
                this.filterCriterion.clientTypeIds = array;
            }
            else if (this.filterFormGroup.controls.clientType.value.length == 1) {
                this.filterCriterion.clientTypeIds = [{ optionId: Number(this.filterFormGroup.controls.clientType.value[0].value) }];
            } 
        }

        if (this.filterFormGroup.controls.subsidiary.value) {
            let array = [];
            if (this.filterFormGroup.controls.subsidiary.value.length > 1) {
                this.filterFormGroup.controls.subsidiary.value.forEach((item) => {
                    array.push({optionId: Number(item.value)});
                })
                this.filterCriterion.subsidiaryIds = array;
            }
            else if (this.filterFormGroup.controls.subsidiary.value.length == 1) {
                this.filterCriterion.subsidiaryIds = [{ optionId: Number(this.filterFormGroup.controls.subsidiary.value[0].value) }];
            }
        }

        if (this.filterFormGroup.controls.agreementStatus.value === true || this.filterFormGroup.controls.agreementStatus.value === false) {
            this.filterCriterion.agreementStatus = this.filterFormGroup.controls.agreementStatus.value;
        }

        if (this.filterFormGroup.controls.agreementStatus.value === null) {
            this.filterCriterion.agreementStatus = null;
        }

        this.loadClientDetails();
        if (this.filterCriterion.clientTypeIds[0] || this.filterCriterion.subsidiaryIds[0] || this.filterCriterion.agreementStatus !== null) {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    openDialogClientCreateAndEdit(): void {
        this.dialog.open(ClientCreateAndEditComponent, {
            data: {
                title: "Create Client",
                subsidiaries: this.subsidiaries,
                clientTypes: this.clientTypesArray,
                referenceDataList: this.referenceDataList,
                clientCategories: this.clientCategory,
                genders: this.genders,
                maritalStatuses: this.maritalStatuses,
                participatioContributionCategory: this.participatioContributionCategory
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            disableClose: true,
            position: { right: '0', top: '0' }
        });
    }

    getReferenceData(): void {
        var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        if (referenceData && referenceData !== null) {
            this.subsidiaries = _.sortBy(_.where(referenceData, { typeId: this.isViewAllClient ? ReferenceDataTypes.SUBSIDIARIES : ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[]);
            this.clientTypesArray = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_TYPES }) as IReferenceData[]).filter(elm => elm.value != this.clientTypes.groupHome && elm.value != this.clientTypes.nonBillable);
            this.clientCategory = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_CATEGORY }) as IReferenceData[]);
            this.genders = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.GENDER }) as IReferenceData[]);
            this.maritalStatuses = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.MARITAL_STATUS }) as IReferenceData[]);
            const result = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUPPLEMENT_DETAILS }) as IReferenceData[]);
            this.participatioContributionCategory = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.CLIENT_CONTRIBUTION_CATEGORY }) as IReferenceData[]);
            this.mapReferenceData(result);
        }
    }

    mapReferenceData(data) {
        this.referenceDataList.homeCareSubsidyRatesLevel = data.filter(val => val.groupCode === SubsidySupplement.HomeCareSubsidyRatesLevel);
        this.referenceDataList.dementiaCognitionAndVeteransSupplement = data.filter(val => val.groupCode === SubsidySupplement.DementiaCognitionAndVeteransSupplement);
        this.referenceDataList.eachdTopUpSupplement = data.filter(val => val.groupCode === SubsidySupplement.EACHDTopUpSupplement);
        this.referenceDataList.oxygenAndEnternalFeedingSupplements = data.filter(val => val.groupCode === SubsidySupplement.OxygenAndEnternalFeedingSupplements);
        this.referenceDataList.homeCareViabilitySupplement = data.filter(val => val.groupCode === SubsidySupplement.HomeCareViabilitySupplement);
        this.referenceDataList.ariaRates = data.filter(val => val.groupCode === SubsidySupplement.ARIARates);
    }

    toggleHeader() {
        this.headerEnabled = !this.headerEnabled;
    }

    onCellClick(event) {
        if (event.column.field !== "status") {
            if (this.isClientViewAllowed) {
                if (event.dataItem?.id != undefined && event.dataItem?.id > 0) {
                    this.router.navigate([`./dashboard/client/manage/${event.dataItem.id}`]);
                    return;
                }
                this.router.navigate(['./dashboard/client/manage']);
            }
        }
    }

    showConfirmationDialog(event, dataItem) {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: event.source.checked ? this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.UpdateMessage : this.languageFileObject.default.App.Dashboard.ClientHeader.ConfirmationPopupMessage.DeactivateMessage,
                alertMsg: event.source.checked ? this.languageFileObject.default.App.Dashboard.ClientManage.AlertMsg : "",
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {
                if (event.checked) {
                    this.toggleClientStatus(dataItem.status, dataItem.id);
                }
                else {
                    this.openOffBoardingDialog(dataItem);
                }
            } else {
                event.source.checked = !event.source.checked;
                this.getClientHeaderDetails();
            }
        });
    }

    public toggleClientStatus(status, id) {
        this.isLoading = true;

        let params: any = {
            clientStatus: !status,
            id: id,
            loginEnable: false,
            offboardingDate: !status ? null : this.offBoardingDate
        }

        const actionUrl =
            this.configs.clientController + this.configs.updateClientDetails;
        this._dataService
            .getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => (this.isLoading = false)))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            this.notificationService.sucess();
                            this.getClientHeaderDetails();
                            this.loadClientDetails();
                        }
                    } else {
                        this.notificationService.error(null);
                    }
                },
                (error) => {
                    this.notificationService.error(null);
                }
            );
    }

    openOffBoardingDialog(dataItem) {
        const dialogRef = this.dialog.open(ClientOffBoardingDialogComponent, {
            width: '40%',
            maxWidth: '500px',
            height: 'auto',
            panelClass: 'client-offboarding-dialog',
            data: {
                clientName: dataItem.client,
                clientId: dataItem.id,
                onboardingDate: dataItem.onboardingDate,
                offboardingDate: dataItem.offboardingDate
            }
        });

        dialogRef.componentInstance.onAdd.subscribe((result) => {
            if (result) {
                this.offBoardingDate = moment(result).utcOffset(0, true).format();
                this.toggleClientStatus(dataItem.status, dataItem.id);
                dialogRef.close();
            }
        });
    }
}