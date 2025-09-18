import { Component, OnInit } from '@angular/core';
import { MatDialog } from "@angular/material/dialog";
import { ActivatedRoute, Router } from "@angular/router";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State } from "@progress/kendo-data-query";
import { debounceTime, distinctUntilChanged, finalize } from "rxjs/operators";
import { ConfirmationDialogComponent } from "../../../../../shared/components/confirmation-dialog/confirmation-dialog.component";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
import { Configuration } from "../../../../../shared/utilities/configuration";
import * as _ from 'underscore';
import { DatePipe } from '@angular/common';
import { PrivateCreateComponent } from '../private-create/private-create.component';
import { Subject, Subscription } from "rxjs";
import { GlobalFilters } from 'src/shared/constants/constant';
import { IReferenceData,ReferenceDataTypes } from "src/shared/models/reference-data.model";

@Component({
    selector: 'app-private-landing',
    templateUrl: './private-landing.component.html',
    styleUrls: ['./private-landing.component.scss']
})
export class PrivateLandingComponent implements OnInit {

    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private details: any[];
    public unitListType: any[] = [{ name: 'Each', unitId: '1' }, { name: 'Hour', unitId: '2' }];
    public weekTypeList: any[] = [{ name: 'Saturday', weekTypeId: '5' }, { name: 'Sunday', weekTypeId: '6' }, { name: 'Public Holiday', weekTypeId: '7' }, { name: 'Weekdays', weekTypeId: '8' }, { name: 'Sleepover', weekTypeId: '4' }, { name: 'Afternoon', weekTypeId: '9' }, { name: 'Night', weekTypeId: '10' }];
    public reireStatusType: any[] = [{ name: 'Active', isActive: true }, { name: 'Retired', isActive: false }];
    public pricingType: any[] = [
        { name: 'Travel', pricingType: 'Travel' },
        { name: 'Accommodation', pricingType: 'Accommodation' },
        { name: 'Service', pricingType: 'Service' }
    ];
    public readonly searchSubject = new Subject<string | undefined>();
    public isLoading: boolean;
    public referenceData: any;
    formHeaderId: any;
    formHeaderAnswersId: any;
    filteredGridData: GridDataResult;
    private searchSubscription: Subscription;
    public globalSearchPlaceholder = '';
    private languageFileObject: any; 
    public userSubsidiaries : any; 
    public clientTypeName : "";

    constructor(private _dataService: DataService
        , private configs: Configuration
        , private notificationService: NotificationHandlerService
        , private router: Router
        , public paginationService: PaginationConfigService
        , private dialog: MatDialog
        , public datepipe: DatePipe
        , private route: ActivatedRoute
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.AgedCarePricelist.join(', ');
        this.languageFileObject = configs.languageFileObject;
        this.userSubsidiaries = (_.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[]).map(subsidiary =>subsidiary.value !=null ? Number(subsidiary.value):0);
    }

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.clientTypeName = params['type'];
            this.clientTypeName += " Price List";
        });
        this.referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        //get all private details        
        this.loadDetails();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.onSearchText(event)
            ));        
    }

    ngOnDestroy():void{
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
    }

    public dataStateChange(state: DataStateChangeEvent): void {                
        this.state = state;
        let filters = this.state.filter?.filters || [];
        filters = filters.filter(
            (f: any) => f.field !== 'isAddTravel' && f.field !== 'isAddAccommodation'
        );
    
        filters.forEach((childItem: any) => {
            if ('field' in childItem) {
                switch (childItem.field) {
                    case 'isActive':
                        childItem.value = 
                          (childItem.value).toString().toLowerCase() === 'active' || 
                          (childItem.value).toString().toLowerCase() === 'true';
                        break;
    
                    case 'amount':
                        childItem.operator = 'eq';
                        break;
                }
            }
        });
    
        const pricingTypeFilter = (this.state.filter?.filters || []).find((f: any) =>
            'field' in f && f.field === 'pricingType'
        );
    
        if (pricingTypeFilter && 'value' in pricingTypeFilter) {
            switch (pricingTypeFilter.value) {
                case 'Travel':
                    filters.push({ field: 'isAddTravel', operator: 'eq', value: true });
                    filters.push({ field: 'isAddAccommodation', operator: 'eq', value: false });
                    break;
                case 'Accommodation':
                    filters.push({ field: 'isAddTravel', operator: 'eq', value: false });
                    filters.push({ field: 'isAddAccommodation', operator: 'eq', value: true });
                    break;
                case 'Service':
                    filters.push({ field: 'isAddTravel', operator: 'eq', value: false });
                    filters.push({ field: 'isAddAccommodation', operator: 'eq', value: false });
                    break;
            }
    
            filters = filters.filter(f => !('field' in f && f.field === 'pricingType'));
        }
    
        this.state.filter.filters = filters;
    
        this.loadDetails();
    }      

    public searchFilter(event){
        this.searchSubject.next(event);
    }
    
    //confirmation box for private price item
    retireLineItemConfirmation(lintItem: any) {
        let modelObject = {
            message: this.languageFileObject.default.App.Dashboard.PriceList.PriceListRetireConfirmMsg,
            buttonOne: "Yes",
            buttonTwo: "No"
        }
        const dialogRef = this.dialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
        dialogRef.afterClosed().toPromise().then((res) => {
            if (res) {
                this.retireLineItem(lintItem);
            }
        });
    }

    //retire private price item
    retireLineItem(item: any) {

        this.isLoading = true;
        const url = this.configs.privateController + "Retire";

        this._dataService.add<any>(url, item)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.updateGrid(item);
                        this.notificationService.sucess({ customDisplayMsg: "Line Item is Successfully Retired.", title: "Success" });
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

    updateGrid(item: any) {
        this.loadDetails();
    }

    loadDetails() {
        this.isLoading = true;
        const url = this.configs.privateController + this.configs.getPriceListGridBySubsidiary;
        var params: any = { ...this.state, subsidiaries: this.userSubsidiaries };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {                                                
                            this.details = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.details : [], total: data.returnObject.total}
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    

    public onCellClick(e) {
        const lastColumnIndex = e.sender.columns.length - 1;
        const clickedColumnIndex = e.columnIndex;

        if (clickedColumnIndex === lastColumnIndex) {
            return;
        }
        
        this.openDialogPrivateEdit(e.dataItem);
    }

    openDialogPrivateCreate(item: any = null): void {
        const dialogRef = this.dialog.open(PrivateCreateComponent, {
            data: {
                title: "Create Other Price Point",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                submitCallback: (result) => this.postUpdateAction(result),
                referenceData: this.referenceData,
                id: (item) ? item.id : 0,
                clientTypeName :this.clientTypeName
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'side-popup'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            this.loadDetails();
        });
    }

    openDialogPrivateEdit(item: any = null): void {
        const dialogRef = this.dialog.open(PrivateCreateComponent, {
            data: {
                title: "Edit Other Price Point",
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
                submitCallback: (result) => this.postUpdateAction(result),
                referenceData: this.referenceData,
                id: (item) ? item.id : 0,
                clientTypeName :this.clientTypeName
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'side-popup'],
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().toPromise().then((result) => {
            this.loadDetails();
        });
    }

    postUpdateAction(result: any) {
        throw new Error("Method not implemented.");
    }

    onSearchText(event: any) {   
        let retirementStatusValue;     
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if(event.length > 0) {
            if(event.toLowerCase() == "retired"){
                retirementStatusValue = false;
            }
            else if(event.toLowerCase() == "active"){
                retirementStatusValue = true;
            }
          this.state.filter.logic = 'or';
          this.state.filter.filters = [
            {
                field: "name",
                value: event,
                operator: "contains"
            },
            {
              field: "weekTypeName",
              value: event,
              operator: "contains"
            },
            {
              field: "unitName",
              value: event,
              operator: "contains"
            }            
          ];
        }

        if(retirementStatusValue) {
            this.state.filter.filters.push({
              field: "isActive",
              value: retirementStatusValue,
              operator: "eq"
            });
        }

        this.loadDetails();
    }

}
