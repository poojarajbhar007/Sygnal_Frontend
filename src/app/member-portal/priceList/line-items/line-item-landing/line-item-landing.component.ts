import { Component, OnInit } from "@angular/core";
import { Router, ActivatedRoute } from "@angular/router";
import { Configuration } from "../../../../../shared/utilities/configuration";
import { DataService } from "../../../../../shared/services/global/data.service";
import { NotificationHandlerService } from "../../../../../shared/services/global/notification.service";
import { DataStateChangeEvent, GridDataResult, PagerSettings } from "@progress/kendo-angular-grid";
import { State, process } from "@progress/kendo-data-query";
import * as _ from 'underscore';
import { PaginationConfigService } from "../../../../../shared/services/global/pagination-config.service";
/*import { PricingType } from '../../constants';*/
import { ConfirmationDialogComponent } from '../../../../../shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { LineItemCreateComponent } from '../line-item-create/line-item-create.component';
import { FormBuilder, FormGroup } from "@angular/forms";
import { Subject, Subscription } from "rxjs";
import { debounceTime, distinctUntilChanged, finalize } from "rxjs/operators";
import { GlobalFilters } from "src/shared/constants/constant";

@Component({
    selector: 'line-item-landing',
    templateUrl: './line-item-landing.component.html',
    styleUrls: ["./line-item-landing.component.scss"]
})

export class LineItemLandingComponent implements OnInit {
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;
    private pricingDetails: any[];
    public loggedInUserName;
    public weekTypeList: any[] = [{ name: 'Weekday Daytime Support', weekTypeId: '1' }, { name: 'Weekday Evening', weekTypeId: '2' }, { name: 'Weekday Night', weekTypeId: '3' }, { name: 'Sleepover', weekTypeId: '4' }, { name: 'Saturday', weekTypeId: '5' }, { name: 'Sunday', weekTypeId: '6' }, { name: 'Public Holiday', weekTypeId: '7' }];
    public priceListType: any[] = [{ name: 'Location Based', priceListTypeId: '1' }, { name: 'State Based', priceListTypeId: '2' }, { name: 'N/A', priceListTypeId: '3' }];
    public unitListType: any[] = [{ name: 'Each', unitId: '1' }, { name: 'Hour', unitId: '2' }, { name: 'Day', unitId: '3' }, { name: 'Week', unitId: '4' }, { name: 'Month', unitId: '5' }, { name: 'Year', unitId: '6' }];
    public readonly searchSubject = new Subject<string | undefined>();
    public reitreStatusType: any[] = [{ name: 'Active', isActiveForFuture: 'active' }, { name: 'Retired', isActiveForFuture: 'retired' }];
    public pricingType: any[] = [
        { name: 'Travel', pricingType: 'Travel' },
        { name: 'Accommodation', pricingType: 'Accommodation' },
        { name: 'Service', pricingType: 'Service' }
      ];
    public isLineItemRetirementAllowed: boolean = false;
    public isLineItemCreateAllowed: boolean = false;
    public isLoading: boolean;
    public referenceData: any;
    formHeaderId: any;
    formHeaderAnswersId: any;
    filteredGridData: GridDataResult;
    private searchSubscription: Subscription;
    public globalSearchPlaceholder = '';
    private languageFileObject: any; 
    public clientTypeName : "";

    constructor(private route: ActivatedRoute, private _dataService: DataService, private configs: Configuration,
        private notificationService: NotificationHandlerService, private router: Router, public paginationService: PaginationConfigService,
        private dialog: MatDialog, private permissionsService: NgxPermissionsService
    ) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.state = this.paginationService.state;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.NdisPricelist.join(', ');
        this.languageFileObject = configs.languageFileObject;
    }

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.clientTypeName = params['type'];
            this.clientTypeName += " Price List";
        });
        this.referenceData = this.route.snapshot.data['referenceData']['returnObject'];
        this.loadPriceListDetails();

        this.searchSubscription = this.searchSubject
        .pipe(
            debounceTime(500),
            distinctUntilChanged()
        )
        .subscribe((event) => (
            this.onSearchText(event)
        ));             

        this.isLineItemRetirementAllowed = this.permissionsService.getPermission(PermissionList.LineItemRetirement) ? true : false;
        this.isLineItemCreateAllowed = this.permissionsService.getPermission(PermissionList.LineItemCreate) ? true : false;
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

        const updatedFilters = [];

        filters.forEach((childItem: any) => {
            switch (childItem.field) {
                case 'isActiveForFuture':
                    childItem.value = (childItem.value).toString().toLowerCase() === 'active' || (childItem.value).toString().toLowerCase() === 'true';
                    updatedFilters.push(childItem);
                    break;

                case 'pricingType':
                    switch (childItem.value) {
                        case 'Travel':
                            updatedFilters.push({ field: 'isAddTravel', operator: 'eq', value: true });
                            updatedFilters.push({ field: 'isAddAccommodation', operator: 'eq', value: false });
                            break;

                        case 'Accommodation':
                            updatedFilters.push({ field: 'isAddTravel', operator: 'eq', value: false });
                            updatedFilters.push({ field: 'isAddAccommodation', operator: 'eq', value: true });
                            break;

                        case 'Service':
                            updatedFilters.push({ field: 'isAddTravel', operator: 'eq', value: false });
                            updatedFilters.push({ field: 'isAddAccommodation', operator: 'eq', value: false });
                            break;

                        default:
                            break;
                    }
                    break;

                default:
                    updatedFilters.push(childItem);
                    break;
            }
        });

        this.state.filter.filters = updatedFilters;

        this.loadPriceListDetails();
    }
    
    public searchFilter(event){              
        this.searchSubject.next(event);
    }

    loadPriceListDetails() {
        this.isLoading = true;
        const url = this.configs.agreementPricingDetailsController + "GetGridDataPricingList";

        var params: any = { ...this.state };        
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {                            
                            this.pricingDetails = data.returnObject.data;
                            this.gridData = {data: data.returnObject.data ? this.pricingDetails : [], total: data.returnObject.total}
                        }
                    }
                }
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }

    navigateToLink(lineItem?: any) {
        if (lineItem)
            this.router.navigate(['./dashboard/priceList/line-items/add', { id: lineItem['id'] }]);
        else
            this.router.navigate(['./dashboard/priceList/line-items/add']);
    }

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

    retireLineItem(lintItem: any) {
        this.isLoading = true;
        const url = this.configs.agreementPricingDetailsController + "RetireLineItem";

        this._dataService.add<any>(url, lintItem.id)
            .pipe(finalize(() => this.isLoading = false))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.notificationService.sucess({ customDisplayMsg: "Line Item is Successfully Retired.", title: "Success" });
                        this.updateRevertedItemDisply(lintItem);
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

    updateRevertedItemDisply(lintItem: any) {
        lintItem['isActiveForFuture'] = false;
    }

    public onCellClick(e) {
        const lastColumnIndex = e.sender.columns.length - 1;
        const clickedColumnIndex = e.columnIndex;

        if (clickedColumnIndex === lastColumnIndex) {
            return;
        }

        this.openDialogLineItemEdit(e.dataItem);
    }

    openDialogLineItemCreate(lineItem: any = null): void {
        const dialogRef = this.dialog.open(LineItemCreateComponent, {
            data: {
                title: "Create NDIS Price Point",
                submitCallback: (result) => this.postUpdateAction(result),
                referenceData: this.referenceData,
                id: (lineItem) ? lineItem['id'] : 0,
                isCreateEditAllowed: this.isLineItemCreateAllowed,
                clientTypeName :this.clientTypeName
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'side-popup'],
            position: { right: '0', top: '0' }
        });
        dialogRef.afterClosed().toPromise().then((result) => {
            this.loadPriceListDetails();
        });
    }

    openDialogLineItemEdit(lineItem: any = null): void {
        const dialogRef = this.dialog.open(LineItemCreateComponent, {
            data: {
                title: "Edit NDIS Price Point",
                submitCallback: (result) => this.postUpdateAction(result),
                referenceData: this.referenceData,
                id: (lineItem) ? lineItem['id'] : 0,
                isCreateEditAllowed: this.isLineItemCreateAllowed,
                clientTypeName:this.clientTypeName
            },
            width: '48%',
            height: '100%',
            panelClass: ['custom-dialog-wrapper', 'side-popup'],
            position: { right: '0', top: '0' }
        });
        dialogRef.afterClosed().toPromise().then((result) => {
            this.loadPriceListDetails();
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
                field: "itemNumber",
                value: event,
                operator: "contains"
            },
            {
              field: "itemNameAndNotes",
              value: event,
              operator: "contains"
            },
            {
              field: "supportCategory",
              value: event,
              operator: "contains"
            },
            {
              field: "pricingType",
              value: event,
              operator: "contains"
            },
            {
              field: "unitName",
              value: event,
              operator: "contains"
            },
            {
              field: "shiftType",
              value: event,
              operator: "contains"
            }
          ];

          if(retirementStatusValue) {
            this.state.filter.filters.push({
              field: "isActive",
              value: retirementStatusValue,
              operator: "eq"
            });
          }
        }
        this.loadPriceListDetails();
    }
}