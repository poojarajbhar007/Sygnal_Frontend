import { Component, Input, OnInit, OnDestroy, ElementRef, ViewChild, Output, EventEmitter } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { UntypedFormGroup, UntypedFormControl } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import * as _ from "underscore";
import {
    GridDataResult,
    DataStateChangeEvent,
    PagerSettings,

} from "@progress/kendo-angular-grid";
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { FormHandlerService } from "src/shared/services/global/form-handler.service";
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { PaginationConfigService } from "src/shared/services/global/pagination-config.service";
import { StorageUserDetailsHandlerService } from "src/shared/services/global/storageuserdetailshandler";
import { Configuration } from "src/shared/utilities/configuration";
import { CreateAgreementComponent } from "../create-agreement/create-agreement.component";
import { DataService } from 'src/shared/services/global/data.service';
import { State } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { HttpResponse } from "@angular/common/http";
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import moment from 'moment';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { AgreementStatusNameType, GlobalFilters } from "src/shared/constants/constant";
import { IReferenceData, ReferenceDataTypes } from "src/shared/models/reference-data.model";
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';
import { Subject, Subscription } from "rxjs";

@Component({
    selector: "app-client-agreements",
    templateUrl: "./client-agreement-landing.component.html",
    styleUrls: ["./client-agreement-landing.component.scss"],
})
export class ClientAgreementLandingComponent implements OnInit, OnDestroy {
    @Input() clientId: number = 0;
    @Input() clientType: number = 0;
    @Input() clientData: any;
    public paginationConfig: PagerSettings;
    public gridData: GridDataResult;
    public isBack: boolean;
    public state: State = {}
    filterFormGroup: UntypedFormGroup;
    isOpened: boolean;
    languageFileObject: any;
    public agreementStatusTypes = ['Active', 'Inactive'];
    public docTypesArray = ['Physical Agreement', 'Digital Agreement'];
    isAgreementManageAllowed: boolean;
    public defaultAgreementStatusTemplate = '----- Select Status -----';
    public defaultAgreementTypeTemplate = '----- Select Type -----';
    agreementLocations: any;
    states: any;
    public digitalAgreementDocTypeId = 2;//Digital Agreement = 2
    public isAgreementSubmitted = false;
    public DraftAgreementStatusId = 1;
    public doctypeId: any;
    public isFilterApplied: boolean = false;
    public readonly searchSubject = new Subject<string | undefined>();
    public globalSearchPlaceholder = '';
    private searchSubscription: Subscription;
    public agreementId: any;
    @ViewChild('searchField') searchField: ElementRef;
    @Output() isClientEdited: EventEmitter<boolean> = new EventEmitter<any>();


    constructor(
        private route: ActivatedRoute,
        private configs: Configuration,
        private blockUIService: UILoaderService,
        private formHandlerService: FormHandlerService,
        private notificationService: NotificationHandlerService,
        private router: Router,
        private dataService: DataService,
        public paginationService: PaginationConfigService,
        private userService: StorageUserDetailsHandlerService,
        private dialog: MatDialog,
        private permissionsService: NgxPermissionsService,
        private configService: Configuration,
        public globalSharedService: GlobalSharedService
    ) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.isBack = this.route.snapshot.params['isBack']
        this.doctypeId = this.route.snapshot.params['doctypeId']
        this.agreementId = this.route.snapshot.params['agreementId']
        this.state = paginationService.state;
        this.paginationConfig = paginationService.paginationConfig;
        this.languageFileObject = this.configService.languageFileObject;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientAgreements.join(', ');
    }

    ngOnInit(): void {
        this.getAgreements();
        this.initializeFormGroup();
        this.getReferenceData();
        this.isAgreementManageAllowed = this.permissionsService.getPermission(PermissionList.ManageClientAgreement) ? true : false;
        if (this.isBack && this.clientData && this.isAgreementManageAllowed) {
            this.openDialogClientAgreementCreateComponent();
        }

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

    public initializeFormGroup() {
        this.filterFormGroup = new UntypedFormGroup({
            onBoardingDate: new UntypedFormControl(null),
            expiryDate: new UntypedFormControl(null),
            createdBy: new UntypedFormControl(null),
            status: new UntypedFormControl(null),
            docType: new UntypedFormControl(null),
            createdDate: new UntypedFormControl(null),
        })
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getAgreements();
    }
    getReferenceData() {
        var seekingSupportRefData = this.route.snapshot.data['referenceData']['returnObject'];
        if (seekingSupportRefData && seekingSupportRefData !== null) {

            this.agreementLocations = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.AGREEMENT_LOCATIONS }) as IReferenceData[], 'name');
            this.states = _.sortBy(_.where(seekingSupportRefData, { typeId: ReferenceDataTypes.STATES }) as IReferenceData[], 'name');
        }
    }
    getAgreements() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.agreementController + this.configs.getClientAgreements;

        var params: any = {
            ...this.state,
            userId: this.clientData?.userId
        };
        this.dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {

                        if (!_.isEmpty(data.returnObject)) {
                            this.gridData = { data: data.returnObject.data, total: data.returnObject.total }
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }
    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    openDialogClientAgreementCreateComponent(dataItem?: any): void {
        const dialogRef = this.dialog.open(CreateAgreementComponent, {
            data: {
                title: "Create Agreement",
                clientId: this.clientId,
                clientData: this.clientData,
                selectedTab: this.isBack ? 1 : 0,
                agreementLocations: this.agreementLocations,
                agreementStatusTypes: this.agreementStatusTypes,
                states: this.states,
                dataItem: (dataItem != undefined) ? dataItem : null,
                doctypeId: this.doctypeId,
                agreementId: dataItem ? dataItem.id : this.agreementId
            },
            width: "48%",
            height: "100%",
            panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
            disableClose: true,
            position: { right: "0", top: "0" },
        });

        dialogRef.afterClosed().toPromise().then((data) => {
            this.getAgreements();
             this.doctypeId = 0;  // set 0 for openDialogClientAgreementCreateComponent parameter
             this.isClientEdited.emit(true);
        })
    }

    public toggleAgreementStatus(event: any, dataItem: any) {
        if (this.clientData.clientStatus) {
            if (dataItem.agreementStatusId != this.DraftAgreementStatusId) {
                let params: any = {
                    clientId: Number(this.clientId),
                    agreementId: dataItem.id,
                    status: !dataItem.status,
                    docTypeId: dataItem.docTypeId,
                    userId: dataItem.userId
                }
                const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
                    data: {
                        message: event.source.checked ? this.languageFileObject.default.App.Dashboard.AgreementList.ConfirmationPopupMessage.UpdateMessage : this.languageFileObject.default.App.Dashboard.AgreementList.ConfirmationPopupMessage.DeactivateMessage,
                        buttonOne: "Confirm",
                        buttonTwo: "Cancel"
                    },
                });

                dialogRef.afterClosed().toPromise().then((result) => {
                    if (result === true) {
                        this.blockUIService.startBlockUILoader();
                        const actionUrl = this.configs.agreementController + 'UpdateAgreementStatus';
                        this.dataService
                            .getAllByPost<any>(actionUrl, params)
                            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                            .subscribe(
                                (data) => {
                                    if (data != null) {
                                        if (!data.isError) {
                                            this.notificationService.sucess();
                                            this.globalSharedService.initClientEdited(true);
                                            this.isClientEdited.emit(true);
                                            this.getAgreements();
                                        }
                                    } else {
                                        this.notificationService.error(null);
                                    }
                                },
                                (error) => {
                                    this.notificationService.error(null);
                                }
                            );
                    } else {
                        event.source.checked = !event.source.checked;
                    }
                });
            }
            else {
                event.preventDefault();
                this.notificationService.error(this.languageFileObject.default.Shared.CommonErrorMessage.DraftAgreementStatus);
            }
        }
    }

    downloadFile(originalFileName: any, id: any, docTypeId: any) {

        let params: any = {
            agreementId: id,
            statusId: true,
            docTypeId: docTypeId
        }
        const actionUrl = this.configs.agreementController + 'DownloadClientAttachment';
        this.blockUIService.startBlockUILoader();
        this.dataService
            .getDocByPost<any>(actionUrl, params,)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(
                (data: Blob) => {
                    const url = window.URL.createObjectURL(data);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = originalFileName;
                    document.body.appendChild(a);
                    a.click();
                    window.URL.revokeObjectURL(url);
                    document.body.removeChild(a);
                },
                (error) => {
                    this.notificationService.error("Sorry template is not available");
                    console.log('Error fetching the file:', error);

                }
            );

    }

    searchFilter(event) {
        this.searchSubject.next(event);
    }

    invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "srNo",
                    value: event,
                    operator: "contains"
                }
                , {
                    field: "clientName",
                    value: event,
                    operator: "contains"
                }
                , {
                    field: "clientType",
                    value: event,
                    operator: "contains"
                }
                , {
                    field: "docType",
                    value: event,
                    operator: "contains"
                }

                , {
                    field: "CreatedBy",
                    value: event,
                    operator: "contains"
                }
            ];
        }
        this.getAgreements();
    }

    applyFilter() {
        let filters = [];
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.isOpened = false;

        if (this.filterFormGroup.controls.onBoardingDate.value) {
            filters.push({ field: 'onBoardingDate', value: moment(this.filterFormGroup.controls.onBoardingDate.value).format('YYYY-MM-DD HH:mm:ss'), operator: "eq" })
        }
        if (this.filterFormGroup.controls.expiryDate.value) {
            filters.push({ field: 'expiryDate', value: moment(this.filterFormGroup.controls.expiryDate.value).format('YYYY-MM-DD HH:mm:ss'), operator: "eq" })
        }
        if (this.filterFormGroup.controls.createdBy.value) {
            filters.push({ field: 'createdBy', value: this.filterFormGroup.controls.createdBy.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.status.value) {
            if (this.filterFormGroup.controls.status.value == 'Active') {
                filters.push({ field: 'status', value: true, operator: "eq" })
            }
            else {
                filters.push({ field: 'status', value: false, operator: "eq" })
            }
        }
        if (this.filterFormGroup.controls.docType.value) {
            filters.push({ field: 'docType', value: this.filterFormGroup.controls.docType.value, operator: "eq" })
        }
        if (this.filterFormGroup.controls.createdDate.value) {
            filters.push({ field: 'createdDate', value: moment(this.filterFormGroup.controls.createdDate.value).format('YYYY-MM-DD HH:mm:ss'), operator: "eq" })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getAgreements();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    public resetFormGroup() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.isOpened = false;
        this.getAgreements();
    }

    onCellClick(event: any): void {
        const dataItem = event.dataItem;
        const columnName = event.column?.field;
        if (columnName === 'status' || columnName === "originalFileName" || !this.isAgreementManageAllowed) {
            return;
        }

        if (dataItem?.docType != undefined && dataItem?.docType == "Digital Agreement") {
            this.isBack = true;
            this.openDialogClientAgreementCreateComponent(dataItem);

        }
        else if (dataItem?.docType != undefined && dataItem?.docType == "Physical Agreement") {
            this.isBack = false;
            this.openDialogClientAgreementCreateComponent(dataItem);
        }
    }
}
