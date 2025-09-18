import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { VendorCreateComponent } from './create/vendor-create.component';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from '../../../../shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import * as _ from 'underscore';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { ReferenceDataTypes, IReferenceData } from 'src/shared/models/reference-data.model';
import { ActivatedRoute } from '@angular/router';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
  selector: 'app-vendor-landing',
  templateUrl: './vendor-landing.component.html',

})
export class VendorLandingComponent implements OnInit, OnDestroy {

  isOpened: boolean;
  public referenceDataList = {
    states: [],

  };
  public vendorList = [];
  public tempVendorList = [];    
  public states = [];
  public gridData: GridDataResult;
  public state: State = {
    skip: 0,
    take: 10
  };
  public paginationConfig: PagerSettings;
  private data = [];
  isLoading = false;
  public formStatus = [{ name: 'Active', isActive: true }, { name: 'Inactive', isActive: false }];
  public filterFormGroup: UntypedFormGroup;
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;  
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private dialog: MatDialog,
    private route: ActivatedRoute,
    private configs: Configuration,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private configService: Configuration,
    public paginationService: PaginationConfigService
  ) {
    this.paginationConfig = this.paginationService.updatePagination();
    this.state = paginationService.state;
  }

  ngOnInit(): void {
    this.getReferenceData();
    this.retrieve();
    this.initializeFormData();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
      this.getAllVendors();   
      this.globalSearchPlaceholder = GlobalFilters.Search  + GlobalFilters.VendorLanding.join(', ');  
  }

  ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

  public getReferenceData() {
    this.referenceDataList.states = _.where(this.route.snapshot.data['referenceData']['returnObject'], { typeId: ReferenceDataTypes.STATES }) as IReferenceData[];
  }

  public initializeFormData() {
    this.filterFormGroup = new UntypedFormGroup({
      name: new UntypedFormControl(null),
      contactPerson: new UntypedFormControl(null),
      isActive: new UntypedFormControl(null) 
    })
  }

  retrieve() {
    this.blockUIService.startBlockUILoader();
    const url = this.configService.businessPartnerController + "GetBusinessPartners";
    var payload = {
      ...this.state
    }
    this._dataService.getAllByPost<any>(url, payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (data.returnObject.data) {
              this.data = data.returnObject.data;
              this.gridData = { data: data.returnObject.data ? data.returnObject.data : [], total: data.returnObject.total };
            } else {
              this.gridData = { data: [], total: 0 };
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

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
  }


  editVendor(id: number) {
    this.openDialogCreateVendor(id,false);
  }

  viewVendor(dataItem:any){
    this.openDialogCreateVendor(dataItem.id,true);
  }

  openDialogCreateVendor(id = null,isView=false): void {
    const dialogRef = this.dialog.open(VendorCreateComponent, {
      data: {
        Id: id,
        isView:isView,
        submitCallback: (result) => this.postUpdateAction(result),
        referenceDataList: this.referenceDataList
      },
      width: '48%',
      height: '100%',
      panelClass: ['side-popup', 'responsive-dialog'],
      position: { right: '0', top: '0' }
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if (result) {
        this.retrieve();
      }
    });
  }

  postUpdateAction(result: any) {
    this.retrieve();
  }

  getAllVendors() {
    this.blockUIService.startBlockUILoader();
    const url = this.configService.businessPartnerController;

    this._dataService.getAllByGet<any>(url)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
            if (data != null) {
                if (!data.isError) {
                    //Bind grid data
                    if (!_.isEmpty(data.returnObject)) {
                        this.vendorList = data.returnObject;                        
                        this.tempVendorList = this.vendorList.map(item => item.name);                        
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
    if(event.length > 0) {
      this.state.filter.logic = 'or';
      this.state.filter.filters = [
          {
              field: "name",
              value: event,
              operator: "contains"
          },
          {
              field: "contactPerson",
              value: event,
              operator: "contains"
          },
          {
              field: "phoneNumber",
              value: event,
              operator: "contains"
          }
      ];
    }
    this.retrieve();
  }

  searchFilter(event) {
    this.searchSubject.next(event);
  }

  resetFilters(){
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterFormGroup.reset();
    this.state.filter.filters= [];
    this.state.skip = this.paginationService.state.skip;
    this.state.take = this.paginationService.state.take;
    this.retrieve();
    this.isOpened = false;
  }

  applyFilters() {
    this.isOpened = false;
    this.searchField.nativeElement.value = '';
    this.state.skip = this.paginationService.state.skip;
    this.state.take = this.paginationService.state.take;
    let filters = [];
    let nestedFilters = [];

    if (this.filterFormGroup.controls.contactPerson.value) {
      filters.push({ field: 'contactPerson', operator: 'contains', value: this.filterFormGroup.controls.contactPerson.value })
    }

    if (this.filterFormGroup.controls.name.value) {
      if (this.filterFormGroup.controls.name.value.length > 1) {
        this.filterFormGroup.controls.name.value.forEach((item) => {
          nestedFilters.push({ field: 'name', value: item, operator: 'contains' })
        })
      }
      else if (this.filterFormGroup.controls.name.value.length == 1) {
        nestedFilters.push({ field: 'name', value: this.filterFormGroup.controls.name.value[0], operator: 'contains' })
      }
    }

    if (nestedFilters[0]) {
      filters.push({ logic: 'or', filters: nestedFilters })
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
}
