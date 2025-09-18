import { Component, Input, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { GridDataResult, DataStateChangeEvent, PagerSettings, DataBindingDirective, ColumnMenuSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import { NgxPermissionsService } from 'ngx-permissions';
import * as _ from 'underscore';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { ClientStatementsCreateComponent } from '../../client-statements/client-statements-create/client-statements-create.component';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { DataService } from 'src/shared/services/global/data.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import moment from 'moment';
import * as en from "../../../../../../assets/i18n/en.json";
import { Constants, GlobalFilters } from 'src/shared/constants/constant';
import { Subject, Subscription } from "rxjs";

@Component({
    selector: 'app-client-statements-landing',
    templateUrl: './client-statements-landing.component.html',
    styleUrls: ['./client-statements-landing.component.scss']
})
export class ClientStatementsLandingComponent implements OnInit, OnDestroy {

    @Input() clientId: number = 0;
    @Input() clientData: any;
    clientObjId: number = 0;
    public gridData: GridDataResult;
    public isFilterHeaderPanelExpanded: boolean = false;
    public state: State;
    public paginationConfig: PagerSettings;
    public isOpened: boolean = false;
    public isStatementModalOpened: boolean = false;
    public filterFormGroup: UntypedFormGroup;
    public reportGenerateForm: UntypedFormGroup;
    public fromDate = new Date(2023, 1, 1, 0, 0, 0);
    public endDate = new Date(2023, 1, 1, 0, 0, 0);
    public createdDate = new Date(2023, 1, 1, 0, 0, 0);
    public maxEndDate = new Date();
    public minEndDate = new Date();
    public limitExceeded: boolean = false;
    public isDisabled: boolean = true;
    public today = new Date();
    public languageFile;
    public isFilterApplied: boolean = false;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public globalSearchPlaceholder = '';
    @ViewChild('searchField') searchField: ElementRef;



    constructor(
        private dialog: MatDialog,
        private route: ActivatedRoute,
        private blockUIService: UILoaderService,
        private configs: Configuration,
        private dataService: DataService,
        private notificationService: NotificationHandlerService,
        public paginationService: PaginationConfigService,
    ) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.state = paginationService.state;
        this.paginationConfig = paginationService.paginationConfig;
        this.languageFile = en;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientStatementLanding.join(', ');
    }

    ngOnInit(): void {
        this.getCDCStatements();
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

    public initializeFormControls() {
        this.filterFormGroup = new UntypedFormGroup({
            fromDate: new UntypedFormControl(null),
            endDate: new UntypedFormControl(null),
            createdBy: new UntypedFormControl(null),
            createdDate: new UntypedFormControl(null)
        })

        this.reportGenerateForm = new UntypedFormGroup({
            startDate: new UntypedFormControl(null, [Validators.required]),
            endDate: new UntypedFormControl(null, [Validators.required])
        })
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getCDCStatements();
    }

    public toggleStatementModal() {
        this.isStatementModalOpened = !this.isStatementModalOpened;
    }

    openDialogClientStatementsCreateComponent() {
        const dialogRef = this.dialog.open(ClientStatementsCreateComponent, {
            data: {
                clientId: this.clientId
            },
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            disableClose: true,
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe(result => {
            this.getCDCStatements();
        });
    }

    onDateChange() {
        if (this.reportGenerateForm.controls.startDate.value && this.reportGenerateForm.controls.endDate.value) {
            let startDate = new Date(this.reportGenerateForm.controls.startDate.value);
            let endDate = new Date(this.reportGenerateForm.controls.endDate.value);
            let diffDate = Math.floor((Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate()) - Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate())) / (1000 * 60 * 60 * 24));
            if (diffDate > 45) {
                this.limitExceeded = true;
                this.isDisabled = true;
            }
            else {
                if (this.reportGenerateForm.controls.startDate.value > this.reportGenerateForm.controls.endDate.value) {
                    this.isDisabled = true;
                }
                else {
                    this.limitExceeded = false;
                    this.isDisabled = false;
                }
            }
        }
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 2) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "statementName",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "createdBy",
                    value: event,
                    operator: "contains"
                }

            ];
            this.getCDCStatements();
        } else if (event.length === 0) {
            this.getCDCStatements();
        }
    }

    public resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.isOpened=false;
        this.getCDCStatements();
    }

    public resetFields() {
        this.reportGenerateForm.get('startDate').setValue(null);
        this.reportGenerateForm.get('endDate').setValue(null);
    }

    public applyFilter() {
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        this.isOpened=false;
        if (this.filterFormGroup.controls.fromDate.value) {
            const filterFromDate = moment(this.filterFormGroup.controls.fromDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
            filters.push({ field: 'fromDate', value: filterFromDate, operator: "eq" })
        }
        if (this.filterFormGroup.controls.endDate.value) {
            const filterEndDate = moment(this.filterFormGroup.controls.endDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
            filters.push({ field: 'toDate', value: filterEndDate, operator: "eq" })
        }
        if (this.filterFormGroup.controls.createdBy.value) {
            filters.push({ field: 'createdBy', value: this.filterFormGroup.controls.createdBy.value, operator: "contains" })
        }
        if (this.filterFormGroup.controls.createdDate.value) {
            const filterCreatedDate = moment(this.filterFormGroup.controls.createdDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE);
            filters.push({ field: 'createdDate', value: filterCreatedDate, operator: "eq" })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getCDCStatements();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    getCDCStatements() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientController + this.configs.getCdcStatementGeneratedByClientId;

        var params: any = {
            ...this.state,
            clientId: this.clientId
        };
        this.dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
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

    viewStatement(url: string) {
        window.open(url, '_blank');
    }

    showConfirmationDialog() {
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
            data: {
                message: `Are you sure you want to generate the Client Statement for the client between ${moment(this.reportGenerateForm.controls.startDate.value).format("DD-MM-YYYY")} to ${moment(this.reportGenerateForm.controls.endDate.value).format("DD-MM-YYYY")}?`,
                buttonOne: "Confirm",
                buttonTwo: "Cancel"
            },
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if (result === true) {
                this.getClientStatement();
            }
        });
    }

    getClientStatement() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.clientController + this.configs.downloadClientStatement;
        var params: any = {
            "clientId": Number(this.clientId),
            "statementStartDate": moment(this.reportGenerateForm.controls.startDate.value).utcOffset(0, true).format(),
            "statementEndDate": moment(this.reportGenerateForm.controls.endDate.value).utcOffset(0, true).format()
        };

        this.dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    const msg = {
                        customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Title.SuccessfullyGenerated,
                        title: this.languageFile.default.Shared.ToastrMessages.Title.Success
                    };
                    this.notificationService.sucess(msg);
                    const fileURL = URL.createObjectURL(new Blob([data], { type: 'application/pdf' }));
                    window.open(data.returnObject, '_blank');
                    this.getCDCStatements();
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }
}
