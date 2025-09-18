import { Component, Input, OnInit, ViewChild, OnDestroy, ElementRef } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import * as _ from 'underscore';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { GridDataResult, DataStateChangeEvent, PagerSettings, DataBindingDirective, ColumnMenuSettings, GridComponent } from '@progress/kendo-angular-grid';
import { process, State } from '@progress/kendo-data-query';
import { ClientAdjustmentsCreateDialogComponent } from '../client-adjustments-create-dialog/client-adjustments-create-dialog.component';
import { ActivatedRoute } from '@angular/router';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { AdjustmentType, Constants, GlobalFilters, SubsidySupplement } from 'src/shared/constants/constant';
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import moment from 'moment';
import { ClientLoaderService } from 'src/shared/services/global/client-loader.service';
import { ReferenceDataTypes, IReferenceData } from 'src/shared/models/reference-data.model';
import { Subject, Subscription } from "rxjs";
import { MatSlideToggleChange } from '@angular/material/slide-toggle';

@Component({
    selector: 'app-client-adjustments-landing',
    templateUrl: './client-adjustments-landing.component.html',
    styleUrls: ['./client-adjustments-landing.component.scss']
})
export class ClientAdjustmentsLandingComponent implements OnInit, OnDestroy {

    @Input() clientTypeId: number;
    @Input() clientData: any;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public paginationConfig: PagerSettings;
    public state: State;
    public gridData: GridDataResult;
    public detailGridData: GridDataResult;
    @ViewChild(GridComponent) grid: GridComponent;
    private activeRow = 0;

    public isOpened: boolean = false;
    public date = new Date(2023, 1, 1, 0, 0, 0);
    public adjustmentTypesArray = ['Shift Adjustment', 'Billing Adjustment'];
    public adjustmentType = AdjustmentType;
    clientObjId: number = 0;
    formHeaderId: number = 0;
    formHeaderAnswersId: number = 0;
    public isLoading: boolean;
    showAll = false;
    typeDescription: string;
    public clientId: number = 0;
    public filterFormGroup: UntypedFormGroup;
    public referenceDataList = {
        homeCareSubsidyRatesLevel: [],
        dementiaCognitionAndVeteransSupplement: [],
        eachdTopUpSupplement: [],
        oxygenAndEnternalFeedingSupplements: [],
        homeCareViabilitySupplement: [],
        ariaRates: [],
        clientBillingTemplates: []
    };

    public defaultAdjustmemt = 'Select Adjustment';
    public isFilterApplied: boolean = false;
    public readonly searchSubject = new Subject<string | undefined>();
    public globalSearchPlaceholder = '';
    private searchSubscription: Subscription;
    @ViewChild('searchField') searchField: ElementRef;

    constructor(
        private dialog: MatDialog,
        private route: ActivatedRoute,
        public _paginationService: PaginationConfigService,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        private clientLoaderService: ClientLoaderService
    ) {
        this.state = _paginationService.state;
        this.paginationConfig = _paginationService.paginationConfig;
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientAdjustments.join(', ');
    }

    ngOnInit(): void {
        this.getReferenceData();
        this.getAdjustments();

        this.initializeFormControls();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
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

    public getReferenceData() {
        this.mapReferenceData(_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.SUPPLEMENT_DETAILS }) as IReferenceData[]);
        let clientBillingTemplates = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.EVENTSCHEDULE_CLIENT_BILLING_TEMPLATES }) as IReferenceData[];
        clientBillingTemplates.map((item) => { this.referenceDataList.clientBillingTemplates.push(item) })
    }

    public initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
            adjustmentType: new UntypedFormControl(null),
            fullId: new UntypedFormControl(null),
            date: new UntypedFormControl(null),
            shiftId: new UntypedFormControl(null),
        });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getAdjustments();
    }

    openDialogClientAdjustmentsCreateComponent(): void {
        const dialogRef = this.dialog.open(ClientAdjustmentsCreateDialogComponent, {
            data: {
                title: "Create Adjustment",
                clientTypeId: this.clientTypeId,
                clientId: this.clientId,
                referenceDataList: this.referenceDataList,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper','responsive-dialog'],
            disableClose: true,
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result) {

                this.getAdjustments();
                this.clientLoaderService.onUpdateClientData();

            }
        });
    }

    postUpdateAction(result) {

        this.showAll = false;
        this.getAdjustments();
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    showAllChange(event: MatSlideToggleChange) {

        this.showAll = !this.showAll;
        this.getAdjustments();
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }
   
    public invokeGlobalSearch(event){
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.length >= 2) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "adjustmentTypeName",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "fullId",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "hccTEventScheduleId",
                    value: event,
                    operator: "eq"
                },
                {
                    field: "resourceNames",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "createdBy",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "description",
                    value: event,
                    operator: "contains"
                    
                }
            ];
            this.getAdjustments();
        }

        if(event.length == 0){
            this.getAdjustments();
        }
    }

    getAdjustments() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientAdjustmentController + this.configs.getClientAdjustments;      

        const payload = {
            clientId: this.clientId,
            showAll: this.showAll,
            ...this.state
        }
        this.dataService.getAllByPost<any>(url, payload)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if(data.returnObject.data) {
                            this.gridData = {data: data.returnObject.data, total: data.returnObject.total}
                        } else {
                            this.gridData = {data: [], total: 0};
                        }
                    }
                    else {
                        this.notificationService.error(null);
                    }
                }
                else {
                    this.notificationService.error(null);
                }
            })
    }

    onExpand(e) {
        this.isLoading = true;
        this.grid.collapseRow(this.activeRow);
        this.grid.expandRow(e.index);
        this.activeRow = e.index;
        this.detailGridData = process([], this.state);
        this.typeDescription = e.dataItem.typeDescription;
        if(e.dataItem.hccTAdjustmentTypeId == this.adjustmentType.Shift) {
            if (this.typeDescription == 'Delete') {

                this.getShiftDeatils(e.dataItem.id);
            } else {
                this.getAdjustmentDetails(e.dataItem.id);
            }
        }
    }

    getAdjustmentDetails(shiftid: number) {

        const url = this.configs.clientAdjustmentController + this.configs.getClientAdjustmentDetails;

        var params: any = {
            id: shiftid

        };
        this.dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.detailGridData = process(data.returnObject, this.state);
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    getShiftDeatils(shiftid: number) {

        const url = this.configs.rosterController + "GetEventById";

        var params: any = { eventId: shiftid, isDataRefresh: false };
        this.dataService
            .getAllByGet<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(
                (data) => {
                    if (data != null) {
                        if (!data.isError) {
                            //Bind grid data
                            const response = data.returnObject;
                            if (!_.isEmpty(response)) {

                                let clientEvent = response.eventClients.find(r => r.userId == this.clientId);

                                // set billing template default value 

                                let clientPriceGuideDetails = clientEvent.agedCareClientBillingDetails.length > 0 ? clientEvent.agedCareClientBillingDetails :
                                    (clientEvent.clientBillingDetails.length > 0 ? clientEvent.clientBillingDetails : clientEvent.iCareClientBillingDetails);

                                if (clientPriceGuideDetails) {

                                    this.detailGridData = process(clientPriceGuideDetails, this.state);
                                }
                            }
                        } else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                (error) => () => {
                    console.log("error");
                    this.notificationService.error(null);
                }
            );
    }

    mapReferenceData(res) {
        res.map((data) => {
            switch (data.groupCode) {
                case SubsidySupplement.HomeCareSubsidyRatesLevel:
                    this.referenceDataList.homeCareSubsidyRatesLevel.push(data);
                    break;
                case SubsidySupplement.DementiaCognitionAndVeteransSupplement:
                    this.referenceDataList.dementiaCognitionAndVeteransSupplement.push(data);
                    break;
                case SubsidySupplement.EACHDTopUpSupplement:
                    this.referenceDataList.eachdTopUpSupplement.push(data);
                    break;
                case SubsidySupplement.OxygenAndEnternalFeedingSupplements:
                    this.referenceDataList.oxygenAndEnternalFeedingSupplements.push(data);
                    break;
                case SubsidySupplement.HomeCareViabilitySupplement:
                    this.referenceDataList.homeCareViabilitySupplement.push(data);
                    break;
                case SubsidySupplement.ARIARates:
                    this.referenceDataList.ariaRates.push(data);
                    break;
                default:
            }
        })
    }

    public resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        this.isOpened=false;
        this.getAdjustments();
    }

    public applyFilter() {
        let filters = [];
        this.isOpened=false;
        this.searchField.nativeElement.value = '';
        this.state.skip = this._paginationService.state.skip;
        this.state.take = this._paginationService.state.take;
        if (this.filterFormGroup.controls.adjustmentType.value && this.filterFormGroup.controls.adjustmentType.value != 'Select Adjustment') {
            filters.push({ field: 'AdjustmentTypeName', value: this.filterFormGroup.controls.adjustmentType.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.fullId.value) {
            filters.push({ field: 'fullId', value: this.filterFormGroup.controls.fullId.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.date.value) {
            filters.push({ field: 'AdjustmentDate', value: moment(this.filterFormGroup.controls.date.value).utcOffset(0, true).format('YYYY-MM-DD') , operator: "eq" })
        }
        if (this.filterFormGroup.controls.shiftId.value) {
            filters.push({ field: 'HccTEventScheduleId', value: this.filterFormGroup.controls.shiftId.value, operator: "eq" })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getAdjustments();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }
}
