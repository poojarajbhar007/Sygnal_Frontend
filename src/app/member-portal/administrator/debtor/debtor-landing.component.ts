import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { AgreementPaymentMethod } from '../../../../shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import * as _ from 'underscore';
import { MatDialog} from '@angular/material/dialog';
import { DebtorCreateComponent } from './create/debtor-create.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormControl, UntypedFormGroup } from '@angular/forms';
import { GlobalFilters } from '../../../../shared/constants/constant';

@Component({
    selector: 'debtor-landing-component',
    templateUrl: './debtor-landing.component.html'
})

export class DebtorLandingComponent implements OnInit, OnDestroy {

    public debtorTypeId: number = AgreementPaymentMethod.PlanManaged;

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private data = [];
    public debtorTypes = [];
    public debtorTypesName = [];        
    public formStatus = [{ name: 'Active', isActive: true }, { name: 'Inactive', isActive: false }];
    public statusTypesarray: any[] = [{ name: 'Active', value: true }, { name: 'Inactive', value: false }];
    isOpened: boolean;
    formHeaderId: any;
    formHeaderAnswersId: any;
    public filterFormGroup: UntypedFormGroup;
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private dialog: MatDialog
        , private route: ActivatedRoute
        , private router: Router
        , public paginationService: PaginationConfigService
        , private _dataService: DataService
        , private configService: Configuration
        , private notificationService: NotificationHandlerService
        , private blockUIService: UILoaderService) {
        this.state = paginationService.state;
        this.paginationConfig = this.paginationService.updatePagination();
        this.debtorTypes = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.CUSTOM_FLAGS }) as IReferenceData[];
        this.debtorTypes.map(a => a.debtorTypeId = Number(a.value));
        this.debtorTypesName = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.AGREEMENT_PAYMENT_METHODS }) as IReferenceData[];
        this.debtorTypesName.map(a => a.debtorTypeId = Number(a.value));
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.DebtorLanding.join(', ')
    }

    ngOnInit(): void {
        this.retrieve();
        this.initializeFormGroup();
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

    public initializeFormGroup(){
        this.filterFormGroup = new UntypedFormGroup({
            name: new UntypedFormControl(null),
            debtorTypeName: new UntypedFormControl(null),
            isActive: new UntypedFormControl(null)
        })
    }

    retrieve() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.debtorController + 'GetDebtors';
        var params: any = {
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data !== null) {
                    if (!data.isError) {
                        this.data = data.returnObject.data;
                        this.gridData = {data: data.returnObject.data ? this.data : [], total: data.returnObject.total};
                    }
                }
                else { this.notificationService.error(null); }
            }, () => { this.notificationService.error(null); });
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.retrieve();
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.target.value.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "code",
                    value: event.target.value,
                    operator: "contains"
                },
                {
                    field: "name",
                    value: event.target.value,
                    operator: "contains"
                },
                {
                    field: "debtorTypeName",
                    value: event.target.value,
                    operator: "contains"
                },
                {
                    field: "email",
                    value: event.target.value,
                    operator: "contains"
                }
            ];
        }
        this.retrieve();
    }

    searchFilter(event) {
        this.searchSubject.next(event);
    }

    applyFilters(){
        this.isOpened = false;
        let filters = [];
        let nestedFiltersTypes = [];
        let nestedFiltersStatus = [];
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;

        if(this.filterFormGroup.controls.name.value){
            filters.push({field: 'name', value: this.filterFormGroup.controls.name.value, operator: 'contains'})
        }

        if (this.filterFormGroup.controls.debtorTypeName.value) {
            if (this.filterFormGroup.controls.debtorTypeName.value.length > 1) {
                this.filterFormGroup.controls.debtorTypeName.value.forEach((item) => {
                    nestedFiltersTypes.push({ field: 'debtorTypeName', value: item, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.debtorTypeName.value.length == 1) {
                nestedFiltersTypes.push({ field: 'debtorTypeName', value: this.filterFormGroup.controls.debtorTypeName.value[0], operator: 'eq' })
            }
        }

        if (this.filterFormGroup.controls.isActive.value) {
            if (this.filterFormGroup.controls.isActive.value.length > 1) {
                this.filterFormGroup.controls.isActive.value.forEach((item) => {
                    nestedFiltersStatus.push({ field: 'isActive', value: item, operator: 'eq' })
                })
            }
            else if (this.filterFormGroup.controls.isActive.value.length == 1) {
                nestedFiltersStatus.push({ field: 'isActive', value: this.filterFormGroup.controls.isActive.value[0], operator: 'eq' })
            }
        }

        if(nestedFiltersTypes[0]){
            filters.push({ logic: 'or', filters: nestedFiltersTypes })
        }

        if(nestedFiltersStatus[0]){
            filters.push({ logic: 'or', filters: nestedFiltersStatus })
        }

        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.retrieve();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }

    resetFilters(){
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.retrieve();
        this.isOpened = false;
    }

    navigate(dataItem, isView = true) {
        const dialogRef = this.dialog.open(DebtorCreateComponent, {
            data: {
                title: "Edit Debtor",
                formHeaderId: 25,
                formHeaderAnswersId: 0,
                id: dataItem.id,
                debtorTypeId: dataItem.debtorTypeId,
                isView: isView,
                clientId: 0,
                debtorTypes: this.debtorTypes,
                submitCallback: (result) => this.postUpdateAction(result)

            },
            width: '48%',
            height: '100%',
            panelClass: ['side-popup', 'responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.retrieve();
            }
        });
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    openDialogCreateDebtor(): void {
        const dialogRef = this.dialog.open(DebtorCreateComponent, {
            data: {
                title: "Create Debtor",
                formHeaderId: 25,
                formHeaderAnswersId: 0,
                debtorTypes: this.debtorTypes,
                submitCallback: (result) => this.postUpdateAction(result)
            },
            width: '48%',
            height: '100%',
            panelClass: ['side-popup','responsive-dialog'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            if(result){
                this.retrieve();
            }
        });
    }
    
    postUpdateAction(result: any) {
        throw new Error('Method not implemented.');
    }

}