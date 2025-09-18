import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from "@angular/core";
import { UntypedFormGroup, UntypedFormBuilder, UntypedFormControl, Validators } from "@angular/forms";
import { DataStateChangeEvent, GridDataResult, PagerSettings, RowClassArgs } from "@progress/kendo-angular-grid";
import { State } from "@progress/kendo-data-query";
import { debounceTime, distinctUntilChanged, finalize } from "rxjs/operators";
import { DataService } from "../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../shared/services/global/pagination-config.service";
import { UILoaderService } from "../../../../shared/services/global/ui-loader.service";
import { Configuration } from "../../../../shared/utilities/configuration";
import * as _ from 'underscore';
import { MatDialog } from "@angular/material/dialog";
import { ShiftPublishConfirmationDialogComponent } from "../roster-view/base-components/scheduler/shift-publish-confirmation-dialog/shift-publish-confirmation-dialog.component";
import { Router } from "@angular/router";
import * as _lodash from 'lodash';
import { DefaultClientBillingSleepoverTemplates, FiltrationCategory, EventScheduleStatus } from '../roster-view/base-components/scheduler/constants';
import moment from 'moment';
import { Observable, Subject, Subscription } from 'rxjs';
import { FormHandlerService } from "../../../../shared/services/global/form-handler.service";
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import { StorageHandlerService } from "../../../../shared/services/global/storagehandler.service";
import { Constants, ClientTypes, GlobalFilters } from '../../../../shared/constants/constant'
import { ShiftInformationDialogComponent } from "./shift-information-dialog/shift-information-dialog.component";
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { NgxPermissionsService } from "ngx-permissions";

@Component({
    selector: 'review-approval-view',
    templateUrl: './review-approval.component.html',
    styleUrls: ['./review-approval.component.scss']
})

export class ReviewApprovalComponent implements OnInit, OnDestroy {

    public filtrationFormGroup: UntypedFormGroup;
    public languageFile: any;
    public eventSchuleDetails: any;
    public gridData: GridDataResult;
    public state: State;
    public paginationConfig: PagerSettings;
    public selectedShiftsToBeApproved: any[] = [];
    public selectedResourcesToBeApproved: any[] = [];
    public selectedClientsToBeApproved: any[] = [];
    public selectedLineItemsToBeApproved: any[] = [];
    public maxDate: any;
    public minDate: any;
    public isAllChecked: boolean;
    public allClientList: any[] = [];
    public clientList: any[] = [];
    public allResourceList: any[] = [];
    public resourceList: any[] = [];
    public subsidiaryList: any[] = [];
    public allSubsidiaryList: any[] = [];
    public filterCriterion: any = { resourceDetails: [] = [], clientDetails: [] = [], subsidiaryDetails: [] = [], shiftFilteringStatus: [] = [], resourceFilteringStatus: [] = [] };
    public shiftStatusList: any[] = [];
    private pageSize: number = 10;
    private skip: number = 0;
    public view: Observable<GridDataResult>;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public isFilterHeaderPanelExpanded: boolean;
    public dataCount: any;
    public selectedStatusList: any = [];
    public lastElement: any;
    public compareArr: any = [];
    public isFilterMarked: boolean = false;
    public globalSearchPlaceholder = '';
    public allApprovableShifts = [];
    public clientTypes = ClientTypes;
    public agedCareString;
    public otherString;
    public nonBillableString;

    private readonly allStatus = -1;
    private readonly approvedStatus = 13;
    private readonly invoicedStatus = -11;
    private readonly unInvoicedStatus = -10;
    private readonly unApprovedStatus = 8;
    private readonly unClockedOutStatus = 7;
    private readonly awaitingAcceptanceStatus = 4;
    private readonly acceptanceStatus = 5;
    private readonly rejectedStatus = 6;
    private readonly published = 11;
    private readonly clientApproved = 21;
    private readonly payrollApproved = 9;
    private readonly manualClockOut = 28;
    private readonly cancelledStatus = 49;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;

    @ViewChild('searchField') searchField: ElementRef;

    constructor(private configs: Configuration, private blockUIService: UILoaderService,
        private router: Router, private paginationService: PaginationConfigService,
        private _dataService: DataService, private notificationService: NotificationHandlerService,
        private rosterDialogComponent: MatDialog, private formBuilder: UntypedFormBuilder, private formHandlerService: FormHandlerService,
        private confirmationDialog: MatDialog, private storageService: StorageHandlerService, private permissionsService: NgxPermissionsService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.languageFile = configs.languageFileObject;
        this.state = _lodash.cloneDeep(this.paginationService.state);
        this.shiftStatusList = [{ text: FiltrationCategory.all, eventScheduleStatusName: this.allStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel, eventScheduleStatusName: this.approvedStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.InvoicedStatusLabel, eventScheduleStatusName: this.invoicedStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.UnInvoicedStatusLabel, eventScheduleStatusName: this.unInvoicedStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.UnApprovedStatusLabel, eventScheduleStatusName: this.unApprovedStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.UnClockedOutStatusLabel, eventScheduleStatusName: this.unClockedOutStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.AwaitingAcceptanceStatusLabel, eventScheduleStatusName: this.awaitingAcceptanceStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.AcceptedStatusLabel, eventScheduleStatusName: this.acceptanceStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.RejectedStatusLabel, eventScheduleStatusName: this.rejectedStatus },
        { text: this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.CancelledStatusLabel, eventScheduleStatusName: this.cancelledStatus }];
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ReviewApprovalLanding.join(', ');
        this.agedCareString = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.AgedCare;
        this.nonBillableString = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.NonBillable;
        this.otherString = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.Other;

    }

    ngOnDestroy(): void {
        const url = this.router.routerState.snapshot.url;
        if (!(url.includes('resource-amendment-request') || url.includes('client-amendment-request') || url.includes('shift-adjustment-original-view') || url.includes('shift-adjustment-latest-view') || url.includes('roster-review-detail') || url.includes('roster-view-by-resource'))) {
            this.storageService.removeSessionStorage('rosterReviewSearch');
        }
        this.searchSubscription?.unsubscribe();
        this.isFilterMarked = false;
    }

    public ngOnInit(): void {
        this.filtrationFormGroup = this.formBuilder.group({
            resourceDetails: new UntypedFormControl([]),
            clientDetails: new UntypedFormControl([]),
            subsidiaryDetails: new UntypedFormControl([]),
            startDate: new UntypedFormControl('', Validators.required),
            endDate: new UntypedFormControl('', Validators.required),
            shiftFilteringStatus: new UntypedFormControl(-1),
            amendedShiftOnly: new UntypedFormControl(),
            isIncludeOvernightShifts: new UntypedFormControl(true)
        });

        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(800),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
            ));

        this.getFilterValues();

        this.filtrationFormGroup.get('startDate').valueChanges.subscribe((value) => {
            this.minDate = value;
        })

        this.filtrationFormGroup.get('endDate').valueChanges.subscribe((value) => {
            this.maxDate = value;
        })

        this.setDefaultFilterList();
    }

    setDefaultFilterList() {
        this.selectedStatusList = [];
        this.shiftStatusList.map((item) => {
            this.selectedStatusList.push(item);
        })
    }

    setDefaultFiltrationValues() {
        this.state = _lodash.cloneDeep(this.paginationService.state);
        const today = moment();
        const startDate = today.clone().startOf('isoWeek').toDate();
        const endDate = today.clone().endOf('isoWeek').toDate();

        this.filtrationFormGroup.get('startDate').patchValue(startDate);
        this.filtrationFormGroup.get('endDate').patchValue(endDate);
        this.filterCriterion['startDate'] = startDate;
        this.filterCriterion['endDate'] = endDate;
        this.maxDate = endDate;
        this.minDate = startDate;

        this.skip = 0;
        this.pageSize = 10;
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        if (this.skip !== state.skip) {
            this.deselectAllShifts();
        }
        this.state = state;
        this.skip = state.skip;
        this.pageSize = state.take;

        if (this.state.filter.filters[0]) {
            if (this.searchField?.nativeElement?.value) {
                this.searchField.nativeElement.value = '';
                this.filterCriterion.globalFilterRequest = { 'clientIds': [], 'resourceIds': [], 'subsidiaryIds': [] };
            }
            this.lastElement = this.state.filter.filters[this.state.filter.filters.length - 1];
            if (this.lastElement.field != 'id' && this.lastElement.field != 'approvedDateWithoutTime') {
                if (this.lastElement.value.length < 3) {
                    let index = this.state.filter.filters.findIndex((elm: any) => elm.field == this.lastElement.field);
                    this.state.filter.filters.splice(index, 1);
                }
                else {
                    this.compareArr.push(this.lastElement);
                    this.loadEventScheduleApproveReviewDetails(false, false);
                }
            }
            if (this.compareArr[0] && !(this.lastElement.field == 'approvedDateWithoutTime' || this.lastElement.field == 'id')) {
                this.compareArr.map((elm) => {
                    if (!(this.state.filter.filters.some((item: any) => item.field == elm.field))) {
                        this.loadEventScheduleApproveReviewDetails(false, false);
                        this.compareArr = [];
                    }
                })
            }
            else if (this.lastElement.field == 'id' || this.lastElement.field == 'approvedDateWithoutTime') {
                this.loadEventScheduleApproveReviewDetails(false, false);
            }
        }
        else {
            this.filterCriterion.mainFilterRequest = {
                clientIds: Array.isArray(this.filtrationFormGroup.controls.clientDetails?.value) &&
                           this.filtrationFormGroup.controls.clientDetails.value[0] !== -1
                           ? this.filtrationFormGroup.controls.clientDetails.value
                           : [],
              
                resourceIds: Array.isArray(this.filtrationFormGroup.controls.resourceDetails?.value) &&
                             this.filtrationFormGroup.controls.resourceDetails.value[0] !== -1
                             ? this.filtrationFormGroup.controls.resourceDetails.value
                             : [],
              
                subsidiaryIds: Array.isArray(this.filtrationFormGroup.controls.subsidiaryDetails?.value) &&
                               this.filtrationFormGroup.controls.subsidiaryDetails.value[0] !== -1
                               ? this.filtrationFormGroup.controls.subsidiaryDetails.value
                               : []
              };              
            this.loadEventScheduleApproveReviewDetails(false, false);
        }
        this.checkIsAllSelected();
    }

    loadEventScheduleApproveReviewDetails(isReferencedDataOnly: boolean, isFilterApplied: boolean) {
        let isStartDateValid = this.filtrationFormGroup.get('startDate').valid;
        let isEndDateValid = this.filtrationFormGroup.get('endDate').valid;
        let filters = {};
        let clientIds: any = [];
        let resourceIds: any = [];
        let subsidiaryIds: any = [];
        let runApiFlag: boolean = true;
        if (isStartDateValid && isEndDateValid) {
            filters = {};
            this.filterCriterion.mainFilterRequest = {
                clientIds: this.filtrationFormGroup.controls.clientDetails.value?.[0] === -1 ? [] : this.filtrationFormGroup.controls.clientDetails.value || [],
                resourceIds: this.filtrationFormGroup.controls.resourceDetails.value?.[0] === -1 ? [] : this.filtrationFormGroup.controls.resourceDetails.value || [],
                subsidiaryIds: this.filtrationFormGroup.controls.subsidiaryDetails.value?.[0] === -1 ? [] : this.filtrationFormGroup.controls.subsidiaryDetails.value || []
            };
            if (isFilterApplied == true) {
                this.filterCriterion['pageSize'] = 10;
                this.filterCriterion['skip'] = 0;
                this.state.skip = this.paginationService.state.skip;
                this.state.take = this.paginationService.state.take;
                this.state.filter = { logic: 'and', filters: [] };
                filters = {};
                this.state.sort = [];
                delete this.filterCriterion.sortColumnName;
                delete this.filterCriterion.sortOrder;                  
            }
            else if (!isFilterApplied) {
                this.filterCriterion['pageSize'] = this.state.take;
                this.filterCriterion['skip'] = this.state.skip;
            }
            if (this.state.sort) {
                this.state.sort.map((item) => {
                    if (item.field == 'id') {
                        this.filterCriterion['sortColumnName'] = 'id';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'shiftManagerName') {
                        this.filterCriterion['sortColumnName'] = 'shiftManagerName';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'caseManagerName') {
                        this.filterCriterion['sortColumnName'] = 'caseManagerName';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'clientType') {
                        this.filterCriterion['sortColumnName'] = 'clientType';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'resources') {
                        this.filterCriterion['sortColumnName'] = 'resourceName';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'clients') {
                        this.filterCriterion['sortColumnName'] = 'clientName';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'subsidiaryName') {
                        this.filterCriterion['sortColumnName'] = 'subsidiaryName';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'approvedDateWithoutTime') {
                        this.filterCriterion['sortColumnName'] = 'approvedDate';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'eventScheduleStartDate') {
                        this.filterCriterion['sortColumnName'] = 'eventScheduleStartDate';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                    if (item.field == 'eventScheduleEndDate') {
                        this.filterCriterion['sortColumnName'] = 'eventScheduleEndDate';
                        this.filterCriterion['sortOrder'] = item.dir;
                    }
                })
            }
            if (this.state.filter.filters[0]) {
                this.state.filter.filters.map((event: any) => {
                    if (event.field === 'subsidiaryName') {
                        runApiFlag = false;
                        let arrayList = [];
                        const subsidiaryValues = this.filtrationFormGroup.controls.subsidiaryDetails?.value;
                        if (Array.isArray(subsidiaryValues) && subsidiaryValues[0] != null && subsidiaryValues[0] !== -1) {
                          subsidiaryValues.forEach(val => {
                            const subsidiary = this.subsidiaryList.find(el => el.subsidiaryId === val);
                            arrayList.push(subsidiary);
                          });
                        }                        
                        const subsidiaries = this.filterObjectsByString((arrayList.length > 0 ? arrayList : this.subsidiaryList), event.value, true);
                        subsidiaryIds = subsidiaries.map(val => val.subsidiaryId);
                        if (subsidiaryIds.length > 0) {
                            runApiFlag = true;
                        } else {
                            runApiFlag = false;
                            this.gridData = { data: [], total: 0 };
                        }
                    }
                    if (event.field === 'clients') {
                        runApiFlag = false;
                        let arrayList = [];
                        const clientValues = this.filtrationFormGroup.controls.clientDetails?.value;
                        if (Array.isArray(clientValues) && clientValues[0] != null && clientValues[0] !== -1) {
                            clientValues.forEach(val => {
                                const client = this.clientList.find(el => el.userId === val);
                                arrayList.push(client);
                            });
                        }
                        const clients = this.filterObjectsByString((arrayList.length > 0 ? arrayList : this.clientList), event.value);
                        clientIds = clients.map(val => val.userId);
                        if (clientIds.length > 0) {
                            runApiFlag = true;
                        } else {
                            runApiFlag = false;
                            this.gridData = { data: [], total: 0 };
                        }
                    }
                    if (event.field === 'resources') {
                        runApiFlag = false;
                        let arrayList = [];
                        const resourceValues = this.filtrationFormGroup.controls.resourceDetails?.value;
                        if (Array.isArray(resourceValues) && resourceValues[0] != null && resourceValues[0] !== -1) {
                            resourceValues.forEach(val => {
                                const resource = this.resourceList.find(el => el.userId === val);
                                arrayList.push(resource);
                            });
                        }
                        const resources = this.filterObjectsByString((arrayList.length > 0 ? arrayList : this.resourceList), event.value);
                        resourceIds = resources.map(val => val.userId);
                        if (resourceIds.length > 0) {
                            runApiFlag = true;
                        } else {
                            runApiFlag = false;
                            this.gridData = { data: [], total: 0 };
                        }
                    }
                    if (event.field === 'id') {
                        filters['shiftId'] = event.value;
                    }
                    if (event.field === 'shiftManagerName') {
                        filters['shiftManagerName'] = event.value;
                    }
                    if (event.field === 'caseManagerName') {
                        filters['caseManagerName'] = event.value;
                    }
                    if (event.field === 'clientType') {
                        runApiFlag = false;
                        for (const key in this.clientTypes) {
                            if (this.agedCareString.toLowerCase().startsWith(event.value.trim().toLowerCase())) {
                                filters['clientTypeIds'] = [this.clientTypes['cdc']];
                                runApiFlag = true;
                                return;
                            }
                            else if (this.otherString.toLowerCase().startsWith(event.value.trim().toLowerCase())) {
                                filters['clientTypeIds'] = [this.clientTypes.private];
                                runApiFlag = true;
                            }
                            else if (this.nonBillableString.toLowerCase().startsWith(event.value.trim().toLowerCase())) {
                                filters['clientTypeIds'] = [this.clientTypes['nonBillable']];
                                runApiFlag = true;
                                return;
                            }
                            else if (key.startsWith(event.value.trim().toLowerCase())) {
                                filters['clientTypeIds'] = [this.clientTypes[key]];
                                runApiFlag = true;
                                return;
                            } else {
                                this.gridData = { data: [], total: 0 };
                            }
                        }
                    }
                    if (event.field === 'resourceListJoined') {
                        filters['resourceName'] = event.value;
                    }
                    if (event.field === 'eventScheduleStatusName') {
                        filters['shiftFilteringStatus'] = [event.value];
                    }
                })
                this.filterCriterion['mainFilterRequest'] = {
                    clientIds: clientIds?.[0] != null
                      ? clientIds
                      : Array.isArray(this.filtrationFormGroup.controls.clientDetails?.value) &&
                        this.filtrationFormGroup.controls.clientDetails.value[0] === -1
                        ? []
                        : this.filtrationFormGroup.controls.clientDetails?.value || [],
                  
                    resourceIds: resourceIds?.[0] != null
                      ? resourceIds
                      : Array.isArray(this.filtrationFormGroup.controls.resourceDetails?.value) &&
                        this.filtrationFormGroup.controls.resourceDetails.value[0] === -1
                        ? []
                        : this.filtrationFormGroup.controls.resourceDetails?.value || [],
                  
                    subsidiaryIds: subsidiaryIds?.[0] != null
                      ? subsidiaryIds
                      : Array.isArray(this.filtrationFormGroup.controls.subsidiaryDetails?.value) &&
                        this.filtrationFormGroup.controls.subsidiaryDetails.value[0] === -1
                        ? []
                        : this.filtrationFormGroup.controls.subsidiaryDetails?.value || []
                  };                  
                this.processStatusFilter(filters);
            }
            if (runApiFlag) {
                this.blockUIService.startBlockUILoader();
                const url = this.configs.rosterController + this.configs.getEventScheduleApprovalGridData;
                delete this.filterCriterion.clientDetails;
                delete this.filterCriterion.resourceDetails;
                delete this.filterCriterion.subsidiaryDetails;
                this.filterCriterion['isReferencedDataOnly'] = isReferencedDataOnly;
                this.filterCriterion['startDate'] = moment(this.filtrationFormGroup.get('startDate').value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE)
                this.filterCriterion['endDate'] = moment(this.filtrationFormGroup.get('endDate').value).endOf('day').format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
                this.setStorage();
                if (!this.filterCriterion.globalFilterRequest) {
                    this.filterCriterion.globalFilterRequest = { clientIds: [], resourceIds: [], subsidiaryIds: [] };
                }
                if (!this.filterCriterion.mainFilterRequest) {
                    this.filterCriterion.mainFilterRequest = { clientIds: [], resourceIds: [], subsidiaryIds: [] };
                }
                let params: any = { ...this.filterCriterion, ...filters };
                this._dataService.getAllByPost<any>(url, params)
                    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                    .subscribe(data => {
                        if (data != null) {
                            if (!data.isError) {
                                const response = data.returnObject;
                                if (!_.isEmpty(response)) {
                                    if (!isReferencedDataOnly) {
                                        this.eventSchuleDetails = response.approveReviewPrimaryDetails;
                                        //Changing status name to 'Rejected' using resourceStatusId
                                        this.eventSchuleDetails.forEach(val => {
                                            if (val.approvedDate) {
                                                val.approvedDate = moment.utc(val.approvedDate).local().format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE); 
                                            }
                                            if (val.approveReviewResourceDetails[0]) {
                                                for (var i = 0; i < val.approveReviewResourceDetails.length; i++) {
                                                    if (val.approveReviewResourceDetails[i].resourceStatusId === 6) {
                                                        val.eventScheduleStatusName = val.approveReviewResourceDetails[i].resourceStatusName;
                                                        break;
                                                    }
                                                }
                                            }
                                        });
                                        this.dataCount = response.totalApproveReviewPrimaryCount;
                                        this.eventSchuleDetails.forEach((d) => {
                                            if (d.approvedDate) {
                                                d.approvedDateWithoutTime = new Date(d.approvedDate);
                                                d.approvedDateWithoutTime.setHours(0, 0, 0, 0)
                                            }
                                            if (d.clients) {
                                                d.clientListJoined = (d.clients || []).join(', ');
                                            }
                                            if (d.resources) {
                                                d.resourceListJoined = (d.resources || []).join(', ');
                                            }
                                            d.isApprovable = d.isApprovable == true ? (d.eventScheduleStatusId !== 49 ? this.isShiftApprovable(d) : false) : d.isApprovable;
                                        });
                                        this.allApprovableShifts = this.eventSchuleDetails.filter(val => val.isApprovable);
                                        this.gridData = { data: data.returnObject.approveReviewPrimaryDetails ? this.eventSchuleDetails : [], total: response.totalApproveReviewPrimaryCount };
                                    }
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
        }
    }

    deselectAllShifts() {
        _.each(this.eventSchuleDetails, function (field) {
            field.isSelected = false;
            if (field.approveReviewClientDetails) {
                _.each(field.approveReviewClientDetails, function (client) {
                    client.isSelected = false;
                    if (client.eventScheduleClientApprovedBillingDetails) {
                        _.each(client.eventScheduleClientApprovedBillingDetails, function (item) {
                            item.isSelected = false;
                        }, this)
                    }
                }, this)
            }
            if (field.approveReviewResourceDetails) {
                _.each(field.approveReviewResourceDetails, function (item) {
                    item.isSelected = false;
                }, this)
            }
        }, this)
        this.selectedShiftsToBeApproved = [];
    }

    isShiftApprovable(data) {
        const isUserHasOverridePermission = this.permissionsService.getPermission(PermissionList.OverrideShiftApproval) ? true : false;
        const isValid = isUserHasOverridePermission && data.approveReviewResourceDetails.some(val => (val.resourceStatusId === 5 || val.resourceStatusId === 7));
        if(data.isAllResourceAndClientApproved === true && data.eventScheduleStatusId != 13)
            return true;
        if(data.eventScheduleEndDate > moment(new Date()).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE))
            return false;
        return (isValid ? ((data.eventScheduleEndDate > moment(new Date()).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE)) ? false : data.isApprovable) : data.isApprovable);
    }

    public selectShifts(evnt: any, data: any) {
        if (event.target['checked']) {
            const isShiftAvailable = this.selectedShiftsToBeApproved.find(val => val.id === data.id);
            if (!isShiftAvailable)
                this.selectedShiftsToBeApproved.push(data);
            if (data.approveReviewClientDetails) {
                _.each(data.approveReviewClientDetails, function (client) {
                    client.isSelected = true;
                    if (client.eventScheduleClientApprovedBillingDetails) {
                        _.each(client.eventScheduleClientApprovedBillingDetails, function (item) {
                            item.isSelected = true;
                        }, this)
                    }
                }, this)
            }
            if (data.approveReviewResourceDetails) {
                _.each(data.approveReviewResourceDetails, function (item) {
                    item.isSelected = true;
                }, this)
            }
        }
        else {
            this.selectedShiftsToBeApproved = _.reject(this.selectedShiftsToBeApproved, function (s) { return s.id == data.id; });
            if (data.approveReviewClientDetails) {
                _.each(data.approveReviewClientDetails, function (client) {
                    client.isSelected = false;
                    if (client.eventScheduleClientApprovedBillingDetails) {
                        _.each(client.eventScheduleClientApprovedBillingDetails, function (item) {
                            item.isSelected = false;
                        }, this)
                    }
                }, this)
            }
            if (data.approveReviewResourceDetails) {
                _.each(data.approveReviewResourceDetails, function (item) {
                    item.isSelected = false;
                }, this)
            }
        }
        this.checkIsAllSelected();
    }

    checkIsAllSelected() {
        this.isAllChecked = (this.allApprovableShifts.length !== 0 && this.allApprovableShifts.length === this.selectedShiftsToBeApproved.length) ? true : false;
    }

    public selectSubItems(evnt: any, data: any, selectionTypeId) {
        if (event.target['checked']) {
            if (selectionTypeId == 1)
                this.selectedResourcesToBeApproved.push(data);
            else if (selectionTypeId == 2) {
                this.selectedClientsToBeApproved.push(data);
                if (data.eventScheduleClientApprovedBillingDetails) {
                    _.each(data.eventScheduleClientApprovedBillingDetails, function (item) {
                        item.isSelected = true;
                    }, this)
                }
            }
            else
                this.selectedLineItemsToBeApproved.push(data);
        }
        else {
            if (selectionTypeId == 1)
                this.selectedResourcesToBeApproved = _.reject(this.selectedResourcesToBeApproved, function (s) { return s.eventScheduleResourceId == data.eventScheduleResourceId; });
            else if (selectionTypeId == 2) {
                this.selectedClientsToBeApproved = _.reject(this.selectedClientsToBeApproved, function (s) { return s.eventScheduleClientId == data.eventScheduleClientId; });
                if (data.eventScheduleClientApprovedBillingDetails) {
                    _.each(data.eventScheduleClientApprovedBillingDetails, function (item) {
                        item.isSelected = false;
                    }, this)
                }
            }
            else
                this.selectedLineItemsToBeApproved = _.reject(this.selectedLineItemsToBeApproved, function (s) { return s.lineItemId == data.lineItemId; });
        }
    }

    selectAllFields(data: any) {
        if (this.allApprovableShifts?.length > 0) {
            if (data && data.target.checked) {
                data.isSelected = true;
                let unApprovedShifts = this.eventSchuleDetails.filter(val => val.isApprovable == true ?
                    (val?.eventScheduleStatusId !== 49 && this.isShiftApprovable(val) ? true : val.isApprovable) : false);
                if (unApprovedShifts && unApprovedShifts.length > 0) {
                    _.each(unApprovedShifts, function (field) {
                        field.isSelected = true;
                        const isShiftAvailable = this.selectedShiftsToBeApproved.find(val => val.id === field.id);
                        if (!isShiftAvailable)
                            this.selectedShiftsToBeApproved.push(field);
                        if (field.approveReviewClientDetails) {
                            _.each(field.approveReviewClientDetails, function (client) {
                                client.isSelected = true;
                                if (client.eventScheduleClientApprovedBillingDetails) {
                                    _.each(client.eventScheduleClientApprovedBillingDetails, function (item) {
                                        item.isSelected = true;
                                    }, this)
                                }
                            }, this)
                        }
                        if (field.approveReviewResourceDetails) {
                            _.each(field.approveReviewResourceDetails, function (item) {
                                item.isSelected = true;
                            }, this)
                        }
                    }, this)
                }
            }
            else {
                data.isSelected = false;
                this.deselectAllShifts();
            }
            this.checkIsAllSelected();
        }
    }

    shiftStatusUpdateDynamically() {
        if (this.selectedShiftsToBeApproved.length > 0) {
            _.each(this.selectedShiftsToBeApproved, function (event) {
                event.isApprovable = false;
                event.eventScheduleStatusId = 13;
                event.eventScheduleStatusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                if (event.approveReviewResourceDetails && event.approveReviewResourceDetails.length > 0) {
                    _.each(event.approveReviewResourceDetails, function (resource) {
                        resource.isApprovable = false;
                        resource.resourceStatusId = 9;
                        resource.resourceStatusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                    }, this)
                }
                _.each(event.approveReviewClientDetails, function (item) {
                    item.isApprovable = false;
                    item.clientStatusId = 21;
                    item.clientStatusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                    if (item.eventScheduleClientApprovedBillingDetails) {
                        _.each(item.eventScheduleClientApprovedBillingDetails, function (lineItem) {
                            lineItem.isLineItemApproved = true;
                            lineItem.isApprovable = false;
                            lineItem.statusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                        }, this)
                    }
                }, this)
            }, this)
        }
        if (this.selectedResourcesToBeApproved.length > 0) {
            _.each(this.selectedResourcesToBeApproved, function (resource) {
                resource.isApprovable = false;
                resource.resourceStatusId = 9;
                resource.resourceStatusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
            }, this)
        }
        if (this.selectedClientsToBeApproved) {
            _.each(this.selectedClientsToBeApproved, function (item) {
                item.isApprovable = false;
                item.clientStatusId = 21;
                item.clientStatusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                if (item.eventScheduleClientApprovedBillingDetails) {
                    _.each(item.eventScheduleClientApprovedBillingDetails, function (lineItem) {
                        lineItem.isLineItemApproved = true;
                        lineItem.isApprovable = false;
                        lineItem.statusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
                    }, this)
                }
            }, this)
        }
        if (this.selectedLineItemsToBeApproved.length > 0) {
            _.each(this.selectedLineItemsToBeApproved, function (lineItem) {
                lineItem.isLineItemApproved = true;
                lineItem.isApprovable = false;
                lineItem.statusName = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ApprovedStatusLabel;
            }, this)
        }

        this.selectedShiftsToBeApproved = [];
        this.selectedResourcesToBeApproved = [];
        this.selectedClientsToBeApproved = [];
        this.selectedLineItemsToBeApproved = [];
        this.isAllChecked = false;
    }

    bindData() {
        let shifts = [];
        let resources = [];
        let clients = [];
        let lineItems = [];
        _.each(this.selectedShiftsToBeApproved, function (event) {
            shifts.push(event.id);
        })
        _.each(this.selectedResourcesToBeApproved, function (resource) {
            resources.push(resource.eventScheduleResourceId);
        })
        _.each(this.selectedClientsToBeApproved, function (client) {
            clients.push(client.eventScheduleClientId);
        })
        _.each(this.selectedLineItemsToBeApproved, function (lineItem) {
            lineItems.push({ eventScheduleClientAmendedBillingId: lineItem.eventScheduleClientAmendedBillingId, eventScheduleClientBillingId: lineItem.eventScheduleClientBillingId });
        })
        return { eventSchedules: shifts, eventSchedulesResources: resources, eventSchedulesClients: clients, evenScheduleBillingItems: lineItems };
    }

    getUserConfirmationForApproval() {
        if (this.selectedShiftsToBeApproved.length == 0) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.NoShiftSelectedErrorMsg);
        }
        else {
            const params = this.bindData();
            const dialogRef = this.rosterDialogComponent.open(ShiftPublishConfirmationDialogComponent, { disableClose: true, width: "430px", panelClass: "hcc-cd" });
            dialogRef.componentInstance.statement1 = this.languageFile.default.App.Dashboard.Roster.ApprovalNotice.replace("<RECORDCOUNT>", params.eventSchedules.length);
            dialogRef.componentInstance.statement2 = this.languageFile.default.App.Dashboard.Roster.ApprovalConfirmationLabel;
            dialogRef.afterClosed().toPromise().then((res) => {
                if (res) {
                    this.validateEventSchedulesBeforeApproval(params);
                }
            });
        }
    }

    validateEventSchedulesBeforeApproval(requestPayload: any) {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'IsEventSchedulesApprovalApproved';
        this._dataService.getAllByPost<any>(url, requestPayload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        const response = data.returnObject;
                        if (response.isConflictFree) {
                            this.approveShifts(requestPayload);
                        }
                        else {
                            if (response.isApprovalBeAllowed) {
                                const dialogRef = this.rosterDialogComponent.open(ShiftPublishConfirmationDialogComponent, { disableClose: true, width: "430px", panelClass: "hcc-cd" });
                                dialogRef.componentInstance.statement1 = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ResourceConflictWarning;
                                dialogRef.componentInstance.statement2 = this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.ResourceConflictProceedMsg;
                                dialogRef.afterClosed().toPromise().then((res) => {
                                    if (res) {
                                        this.approveShifts(requestPayload);
                                    }
                                });
                            }
                            else {
                                this.notificationService.error(this.languageFile.default.App.Dashboard.Roster.ReviewApprovalView.EventScheduleApprovalTerminationMsg);
                            }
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

    approveShifts(requestPayload: any) {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + 'EventScheduleBulkApprove';

        let request = {};
        request['eventSchedules'] = requestPayload.eventSchedules;

        this._dataService.add<any>(url, request)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Message.ApproveMessage, title: "" });
                        this.shiftStatusUpdateDynamically();
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                        if (data.messages[0].code = 94) { // 94 - Error code for Inactive debtor.
                            setTimeout(() => {
                                window.location.reload();
                            }, 1000);
                        }
                    }
                }
            },
                error => () => {
                    this.notificationService.error(null);
                });
    }

    conditionalTemplateDisplay(dataItem: any) {
        return dataItem.eventScheduleClientApprovedBillingDetails?.length > 0;
    }

    conditionalSegmentWiseQuantityTemplateDisplay(dataItem: any) {
        return dataItem.eventScheduleSlotWiseQuantityDetails?.length > 0;
    }

    reviewAmendmentRequest(data: any, isResourceAmendmentRequest: boolean) {
        if (isResourceAmendmentRequest) {
            this.router.navigate(['./dashboard/roster/resource-amendment-request', data.amendmentRequestId, data.eventScheduleResourceId, data.clientTypeId]);
        }
        else {
            this.router.navigate(['./dashboard/roster/client-amendment-request', data.amendmentRequestId, data.eventScheduleClientId, data.clientTypeId]);
        }
    }

    public setStorage() {
        const rosterSearched = { filtrationFormGroupValues: this.filtrationFormGroup.getRawValue(), state: this.state };
        this.storageService.setSessionStorage('rosterReviewSearch', JSON.stringify(rosterSearched));
    }

    public readStorage() {
        const searchedValues = this.storageService.getSessionStorage('rosterReviewSearch');
        if (searchedValues !== undefined && searchedValues !== null && searchedValues !== '') {
            const searchedData = JSON.parse(searchedValues);
            if (searchedData.state !== undefined && searchedData.state !== null) this.state = searchedData.state;
            const formGroupValues = searchedData.filtrationFormGroupValues;

            if (formGroupValues !== undefined && formGroupValues !== null) {
                formGroupValues.endDate = new Date(formGroupValues.endDate);
                formGroupValues.startDate = new Date(formGroupValues.startDate);
                this.filtrationFormGroup.setValue(formGroupValues);
                this.getFilteredShifts(false);
            }
            else {
                this.setDefaultFiltrationValues();
                this.loadEventScheduleApproveReviewDetails(false, false);
            }
        }
        else {
            this.setDefaultFiltrationValues();
            this.loadEventScheduleApproveReviewDetails(false, false);
        }

    }

    public resetFiltrationParams() {
        this.isFilterMarked = false;
        this.state = _lodash.cloneDeep(this.paginationService.state);
        const today = moment();
        const startDate = today.clone().startOf('isoWeek').toDate();
        const endDate = today.clone().endOf('isoWeek').toDate();
        this.filtrationFormGroup.get('startDate').patchValue(startDate);
        this.filtrationFormGroup.get('endDate').patchValue(endDate);
        this.filtrationFormGroup.get('clientDetails').reset();
        this.filtrationFormGroup.get('resourceDetails').reset();
        this.filtrationFormGroup.get('subsidiaryDetails').reset();
        this.filterCriterion.invoicedShiftOnly = false;
        this.setDefaultFilterList();
        this.filtrationFormGroup.get('shiftFilteringStatus').setValue(-1);
        this.filtrationFormGroup.get('amendedShiftOnly').setValue(false);
        this.filtrationFormGroup.get('isIncludeOvernightShifts').setValue(true);
        this.filterCriterion.startDate = startDate;
        this.filterCriterion.endDate = endDate;
        this.filterCriterion.subsidiaryDetails = [];
        this.filterCriterion.resourceDetails = [];
        this.filterCriterion.clientDetails = [];
        this.filterCriterion.shiftFilteringStatus = [];
        this.filterCriterion.amendedShiftOnly = false;
        this.filterCriterion.isIncludeOvernightShifts = true;
        this.isFilterHeaderPanelExpanded = false;
        this.searchField.nativeElement.value = '';
        this.filterCriterion.mainFilterRequest = { 'clientIds': [], 'resourceIds': [], 'subsidiaryIds': [] };
        this.filterCriterion.globalFilterRequest = { 'clientIds': [], 'resourceIds': [], 'subsidiaryIds': [] };

        this.loadEventScheduleApproveReviewDetails(false, false);
    }

    public getFilteredShifts(check: boolean) {
        if (this.searchField?.nativeElement?.value) {
            this.searchField.nativeElement.value = '';
        }
        this.selectedStatusList = [];

        if ((this.filtrationFormGroup.controls.shiftFilteringStatus.value == -1) || (this.filtrationFormGroup.controls.shiftFilteringStatus.value && this.filtrationFormGroup.controls.shiftFilteringStatus.value.eventScheduleStatusName == -1)) {
            this.setDefaultFilterList();
        }

        else if ((this.filtrationFormGroup.controls.shiftFilteringStatus.value && this.filtrationFormGroup.controls.shiftFilteringStatus.value != -1) || (this.filtrationFormGroup.controls.shiftFilteringStatus.value && this.filtrationFormGroup.controls.shiftFilteringStatus.value.eventScheduleStatusName != undefined && this.filtrationFormGroup.controls.shiftFilteringStatus.value.eventScheduleStatusName != -1)) {
            let index = this.shiftStatusList.findIndex(element => element.eventScheduleStatusName == this.filtrationFormGroup.controls.shiftFilteringStatus.value || element.eventScheduleStatusName == this.filtrationFormGroup.controls.shiftFilteringStatus.value.eventScheduleStatusName);
            this.selectedStatusList.push(this.shiftStatusList[index]);
        }

        let filteredValues = this.filtrationFormGroup.getRawValue();
        let mainFilterRequest: any = {};
        if (filteredValues) {
            let filteredValueClientDetails = _.filter(filteredValues['clientDetails'], function (option) {
                return option === -1;
            });

            if (filteredValueClientDetails && filteredValueClientDetails.length > 0) {
                filteredValues['clientDetails'] = [];
                mainFilterRequest.clientIds = [];
            }

            let filteredValueResourceDetails = _.filter(filteredValues['resourceDetails'], function (option) {
                return option === -1;
            });

            if (filteredValueResourceDetails && filteredValueResourceDetails.length > 0) {
                filteredValues['resourceDetails'] = [];
                mainFilterRequest.resourceIds = [];
            }

            let filteredValueSubsidiaryDetails = _.filter(filteredValues['subsidiaryDetails'], function (option) {
                return option === -1;
            });

            if (filteredValueSubsidiaryDetails && filteredValueSubsidiaryDetails.length > 0) {
                filteredValues['subsidiaryDetails'] = [];
                mainFilterRequest.subsidiaryIds = [];
            }

            let shiftFilteringStatusDetail = filteredValues['shiftFilteringStatus']

            if (shiftFilteringStatusDetail) {
                filteredValues['shiftFilteringStatus'] = shiftFilteringStatusDetail?.text != undefined ? [shiftFilteringStatusDetail.eventScheduleStatusName] : shiftFilteringStatusDetail?.length > 0 ? shiftFilteringStatusDetail : [shiftFilteringStatusDetail];
            }

            if (filteredValues.clientDetails) {
                mainFilterRequest.clientIds = filteredValues.clientDetails;
            }

            if (filteredValues.resourceDetails) {
                mainFilterRequest.resourceIds = filteredValues.resourceDetails;
            }

            if (filteredValues.subsidiaryDetails) {
                mainFilterRequest.subsidiaryIds = filteredValues.subsidiaryDetails;
            }

            filteredValues.mainFilterRequest = mainFilterRequest;

            filteredValues = this.processStatusFilter(filteredValues);
        }

        this.filterCriterion = filteredValues;
        this.loadEventScheduleApproveReviewDetails(false, check);
        this.isFilterHeaderPanelExpanded = false;
        const today = moment();
        const startDate = today.clone().startOf('isoWeek').toDate();
        const endDate = today.clone().endOf('isoWeek').toDate();
        if (
            (Array.isArray(this.filtrationFormGroup.controls.clientDetails?.value) &&
                this.filtrationFormGroup.controls.clientDetails.value[0] !== -1) ||

            (Array.isArray(this.filtrationFormGroup.controls.resourceDetails?.value) &&
                this.filtrationFormGroup.controls.resourceDetails.value[0] !== -1) ||

            (Array.isArray(this.filtrationFormGroup.controls.subsidiaryDetails?.value) &&
                this.filtrationFormGroup.controls.subsidiaryDetails.value[0] !== -1) ||

            (Array.isArray(filteredValues?.shiftFilteringStatus) &&
                filteredValues.shiftFilteringStatus[0]) ||

            filteredValues?.amendedShiftOnly ||

            filteredValues?.startDate !== moment(startDate).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) ||

            filteredValues?.endDate !== moment(endDate).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE) ||

            (Array.isArray(filteredValues?.resourceFilteringStatus) &&
                filteredValues.resourceFilteringStatus[0])
        ) {
            this.isFilterMarked = true;
        } else {
            this.isFilterMarked = false;
        }
    }

    public conditionalSplitShiftTemplateDisplay(dataItem: any) {
        return dataItem.splitShiftDetails?.length > 0;
    }

    deleteShift(dataItem: any) {
        const shiftId = dataItem.id;
        const modelObject = {
            message: "Are you sure you want to delete this shift?",
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.markShiftAsDeleted(shiftId);
            }
        });
    }

    markShiftAsDeleted(shiftId) {
        this.blockUIService.startBlockUILoader();

        const actionUrl = this.configs.rosterController + "MarkShiftAsDeleted";

        this._dataService.getAllByPost<any>(actionUrl, shiftId)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.loadEventScheduleApproveReviewDetails(false, true);
                    }
                    else {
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

    warningPopup(dataItem: any) {
        this.rosterDialogComponent.open(ShiftInformationDialogComponent, { data: { 'id': dataItem.id }, width: '400px' });
    }

    redirectToShiftAdjustments(shiftId: number) {
        this.setStorage();
        this.router.navigate(['./dashboard/roster/shift-adjustment-latest-view', shiftId, 0]);
    }

    redirectToOriginalShiftView(shiftId: number) {
        this.setStorage();
        this.router.navigate(['./dashboard/roster/shift-adjustment-original-view', shiftId, 0]);
    }

    onSliderEvent() {
        this.isFilterHeaderPanelExpanded = !this.isFilterHeaderPanelExpanded;
    }

    getStatusList() {
        return this.selectedStatusList.filter(val => val.eventScheduleStatusName != -1);
    }

    private processStatusFilter(filterValues: any): any {
        if (filterValues['shiftFilteringStatus']?.length > 0) {
            filterValues['resourceFilteringStatus'] = [];
            let filteredShiftStatusDetails = filterValues['shiftFilteringStatus'].filter(s => s === this.allStatus);
            filterValues['invoicedShiftOnly'] = null;
            if (filteredShiftStatusDetails && filteredShiftStatusDetails.length > 0) {
                filterValues['shiftFilteringStatus'] = [];
                filterValues['invoicedShiftOnly'] = null;
            }
            else if (filterValues['shiftFilteringStatus'].filter(s => s === this.unInvoicedStatus).length > 0) {
                filterValues['shiftFilteringStatus'] = filterValues['shiftFilteringStatus']
                    .filter(s => s !== this.unInvoicedStatus);
                filterValues['shiftFilteringStatus'] = _.union(filterValues['shiftFilteringStatus'],
                    [this.approvedStatus, this.published, this.unApprovedStatus, this.unClockedOutStatus, this.payrollApproved,
                    this.acceptanceStatus, this.awaitingAcceptanceStatus, this.manualClockOut, this.cancelledStatus]);
            }
            else if (filterValues['shiftFilteringStatus'].filter(s => s === this.invoicedStatus).length > 0) {
                filterValues['invoicedShiftOnly'] = true;
                filterValues['shiftFilteringStatus'] = filterValues['shiftFilteringStatus']
                    .filter(s => s !== this.invoicedStatus);
                filterValues['shiftFilteringStatus'] = _.union(filterValues['shiftFilteringStatus'], [this.approvedStatus], [this.cancelledStatus]);
            }
            else if (filterValues['shiftFilteringStatus'].filter(s => s === this.cancelledStatus).length > 0) {
                filterValues['shiftFilteringStatus'] = filterValues['shiftFilteringStatus']
                    .filter(s => s === this.cancelledStatus);
                filterValues['shiftFilteringStatus'] = _.union(filterValues['shiftFilteringStatus'], [this.cancelledStatus]);
                filterValues['invoicedShiftOnly'] === null;
            }
            else if (filterValues['shiftFilteringStatus'].filter(s => s === this.unApprovedStatus).length > 0) {
                filterValues['shiftFilteringStatus'] = filterValues['shiftFilteringStatus']
                    .filter(s => s !== this.approvedStatus);
                filterValues['shiftFilteringStatus'] = _.union(filterValues['shiftFilteringStatus'],
                    [this.unApprovedStatus, this.unClockedOutStatus, this.payrollApproved,
                    this.acceptanceStatus, this.awaitingAcceptanceStatus, this.manualClockOut]);
            }
            if (filterValues['invoicedShiftOnly'] === null &&
                filterValues['shiftFilteringStatus'].filter(s => s === this.approvedStatus).length > 0) {
                filterValues['invoicedShiftOnly'] = false;

            }

            if (filterValues['shiftFilteringStatus'].filter(s => s === this.cancelledStatus).length === 0) {
                filterValues['resourceFilteringStatus'] = filterValues['shiftFilteringStatus'].filter(s => s !== this.approvedStatus);
            }

            let filteredStatus = filterValues['shiftFilteringStatus'].filter(s => s === this.approvedStatus);

            if (filteredStatus && filteredStatus.length > 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.published).length > 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.approvedStatus).length > 0) {
                filterValues['shiftFilteringStatus'] = [this.published, this.approvedStatus, this.cancelledStatus];
            }

            else if (filteredStatus && filteredStatus.length > 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.published).length == 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.approvedStatus).length > 0
                && filterValues['invoicedShiftOnly'] == false) {

                filterValues['shiftFilteringStatus'] = [this.approvedStatus];
            }
            else if (filteredStatus && filteredStatus.length > 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.published).length == 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.approvedStatus).length > 0
                && filterValues['shiftFilteringStatus'].filter(s => s === this.cancelledStatus).length > 0
                && filterValues['invoicedShiftOnly'] == true) {

                filterValues['shiftFilteringStatus'] = [this.approvedStatus, this.cancelledStatus];
            }
            else {

                if (filterValues['shiftFilteringStatus'].filter(s => s === this.unApprovedStatus).length > 0) {

                    filterValues['shiftFilteringStatus'] = [this.published];
                } else if (filterValues['shiftFilteringStatus'].filter(s => s === this.cancelledStatus).length > 0) {
                    filterValues['shiftFilteringStatus'] = [this.cancelledStatus];

                } else {
                    filterValues['shiftFilteringStatus'] = [];
                }

            }
        }
        return filterValues;
    }


    openEditView(id) {
        this.router.navigate(['./dashboard/roster/roster-review-detail/' + id]);
    }

    onCellClick(event: any): void {
        const target = event.target;
        // Check if the clicked element is a checkbox
        if (target && target.tagName.toLowerCase() === 'input' && target.type === 'checkbox') {
            // If it's a checkbox, do nothing (skip the action)
            return;
        }

        const dataItem = event.dataItem;

        if (event.column.field === 'id') {
            // If it is the "ShiftId" column, do nothing (skip the action)
            return;
        }

        //Non-billable client, do nothing (skip the action)          
        if (event.dataItem.clientTypeId === 6) {
            return;
        }

        this.openEditView(dataItem.id);
    }

    openRosterViewByResource(id) {
        // Open a new tab with the route and query parameters
        this.storageService.removeLocalStorage('is1stTimeComeFromRAppro');
        const url = this.router.createUrlTree(['./dashboard/roster/roster-view-by-resource'], { queryParams: { id: id } }).toString();
        window.open(url, '_blank');
    }

    isOvernightShifts(start, end) {

        var startDate = new Date(start).getDate();
        var endDate = new Date(end).getDate();

        if (startDate != endDate) {
            return true;
        }
        return false;
    }

    public rowCallback = (context: RowClassArgs) => {
        const clientAmendmentRequested = context?.dataItem?.approveReviewClientDetails?.filter(r => r.amendmentRequestId > 0);

        const defaultSleepoverTemplate = DefaultClientBillingSleepoverTemplates[context?.dataItem?.clientTypeId];
        const isSleepover = (defaultSleepoverTemplate && (context?.dataItem?.eventScheduleClientBillingTemplateId === Number(defaultSleepoverTemplate))) ? true : false;
        const isOverNight = this.isOvernightShifts(context?.dataItem?.eventScheduleStartDate, context?.dataItem?.eventScheduleEndDate)

        if (isOverNight) {
            return { overnight: true };
        }
        else if (context?.dataItem?.eventScheduleStatusId === EventScheduleStatus.published &&
            (context?.dataItem?.isExceededTravelBudget
                || context?.dataItem?.isShiftTimeExceeded
                || clientAmendmentRequested?.length > 0)) {
            return { warning: true };
        }
        else if (context?.dataItem?.isBroken) {
            return { broken: true };
        }
        else if (context?.dataItem?.isOverTime) {
            return { overtime: true };
        }
    }

    public invokeGlobalSearch(event) {
        this.isFilterHeaderPanelExpanded = false;
        if (event !== '') {
            this.filterCriterion['globalFilterRequest'] = {
                clientIds: this.returnFilteredIds(event, this.clientList, this.filtrationFormGroup.controls.clientDetails.value) ? this.returnFilteredIds(event, this.clientList, this.filtrationFormGroup.controls.clientDetails.value) : [],
                resourceIds: this.returnFilteredIds(event, this.resourceList, this.filtrationFormGroup.controls.resourceDetails.value) ? this.returnFilteredIds(event, this.resourceList, this.filtrationFormGroup.controls.resourceDetails.value) : [],
                subsidiaryIds: this.returnFilteredIds(event, this.subsidiaryList, this.filtrationFormGroup.controls.subsidiaryDetails.value, true) ? this.returnFilteredIds(event, this.subsidiaryList, this.filtrationFormGroup.controls.subsidiaryDetails.value, true) : [],
            };
            if (this.filterCriterion['globalFilterRequest']['clientIds'][0] || this.filterCriterion['globalFilterRequest']['resourceIds'][0] || this.filterCriterion['globalFilterRequest']['subsidiaryIds'][0]) {
                this.loadEventScheduleApproveReviewDetails(false, true);
            } else {
                this.gridData = { data: [], total: 0 };
            }
        }
        else {
            this.filterCriterion.globalFilterRequest = { 'clientIds': [], 'resourceIds': [], 'subsidiaryIds': [] };
            this.loadEventScheduleApproveReviewDetails(false, true);
        }
    }

    public returnFilteredIds(value, array, controlValue, isSubsidiary?: boolean) {
        let arrayList = [];
    
        if (Array.isArray(controlValue) && controlValue.length > 0 && controlValue[0] !== -1) {
            controlValue.forEach(val => {
                let objects;
                if (isSubsidiary) {
                    objects = array.find(el => el.subsidiaryId === val);
                } else {
                    objects = array.find(el => el.userId === val);
                }
                if (objects) {
                    arrayList.push(objects);
                }
            });
        }
    
        const filters = this.filterObjectsByString((arrayList.length > 0 ? arrayList : array), value, isSubsidiary);
    
        return filters.map(val => isSubsidiary ? val.subsidiaryId : val.userId);
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public getFilterValues() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.rosterController + this.configs.getRosterViewApprovalFilters;

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        let response = data.returnObject;
                        this.subsidiaryList = response.subsidiaryDetails;
                        this.clientList = response.clientDetails;
                        this.resourceList = response.resourceDetails;
                        this.clientList.unshift({ userName: FiltrationCategory.all, userId: -1 });
                        this.resourceList.unshift({ userName: FiltrationCategory.all, userId: -1 });
                        this.subsidiaryList.unshift({ name: FiltrationCategory.all, subsidiaryId: -1 });
                        this.readStorage();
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

    public filterObjectsByString(list: any[], string: string, isSubsidiary?: boolean) {
        if (isSubsidiary) {
            const lowercaseSearchString = string.toLowerCase();
            return list.filter(obj => obj.name.toLowerCase().includes(lowercaseSearchString));
        } else {
            const lowercaseSearchString = string.toLowerCase();
            return list.filter((obj) => {
                if (obj?.firstName || obj?.lastName) {
                    return obj?.firstName.toLowerCase().startsWith(lowercaseSearchString) || obj?.lastName.toLowerCase().startsWith(lowercaseSearchString) || obj.userName.toLowerCase().startsWith(lowercaseSearchString)
                }
            })
        }
    }

    public valueChange(event, formControlName) {
        if (event.length > 1 && event[0] === -1) {
            const data = event.filter(val => val !== -1)
            this.filtrationFormGroup.controls[formControlName].patchValue(data);
        } else if ((event[0] !== -1 && event.includes(-1)) || (event.length === 1 && event[0] === -1)) {
            this.filtrationFormGroup.controls[formControlName].patchValue([-1]);
        }
    }
}