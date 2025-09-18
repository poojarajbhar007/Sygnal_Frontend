import { Component, OnInit, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State, process } from '@progress/kendo-data-query';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { RegistrationGroupManageComponent } from './registration-group-manage/registration-group-manage.component';
import { Subject, Subscription } from "rxjs";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { GlobalFilters } from 'src/shared/constants/constant';

@Component({
  selector: 'app-registration-group',
  templateUrl: './registration-group.component.html',
  styleUrls: ['./registration-group.component.scss']
})
export class RegistrationGroupComponent implements OnInit, OnDestroy {

  public gridData: GridDataResult;
  model: any = {};

  // pagination for grid
  public state: State = {
    skip: 0,
    take: 10
  };
  public paginationConfig: PagerSettings;
  isOpened: boolean;
  formHeaderId: any;
  formHeaderAnswersId: any;
  public referenceData: any;
  filteredGridData: GridDataResult;
  selectedNames: string[] = [];
  selectedCategories: string[] = [];
  supportCategoryList = [];
  public filterFormGroup: UntypedFormGroup;
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public defaultSupportCategory = {
    label: 'Support Category',
    value: null
  };
  public isFilterApplied: boolean = false;
  public globalSearchPlaceholder = '';
  
  @ViewChild('searchField') searchField: ElementRef;

  constructor(private router: Router, 
    private _dataService: DataService, 
    private configService: Configuration, 
    private notificationService: NotificationHandlerService, 
    private blockUIService: UILoaderService,
    public _paginationService: PaginationConfigService,     
    private dialog: MatDialog,
    private route: ActivatedRoute) {
      this.paginationConfig = this._paginationService.updatePagination();
      this.state = this._paginationService.state;
      this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.RegistrationGroup.join(', ');
  }

  ngOnInit(): void {
    this.getRegistrationGroups();
    this.referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.initializeFormControls();
  }

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

public initializeFormControls() {
    this.filterFormGroup = new UntypedFormGroup({
      registrationName: new UntypedFormControl(null),
      supportCategoryName: new UntypedFormControl(null),
    });
}

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getRegistrationGroups();
  }

  public navigateToLink(id?: number) {
    this.router.navigate(['./dashboard/settings/registration-group/manage', { id: id }]);

  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/landing']);
  }

  getRegistrationGroups() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.registrationGroupController + this.configService.getRegistrationGroups;
    const params: any = {
      ...this.state
    };
    this._dataService.getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {            
            this.model = data.returnObject.data[0];
            this.supportCategoryList.length = 0;
            this.supportCategoryList.push(...data.returnObject.data[1]);
            this.gridData = {data: data.returnObject.data[0] ? this.model : [], total: data.returnObject.total};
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

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
    if (!this.isOpened) {
      this.getRegistrationGroups();
    }
  }

  openDialogCreateRegistrationGroup(data?: any): void {
    const dialogRef = this.dialog.open(RegistrationGroupManageComponent, {
        data: {
            title: data ? "Edit Registration Group" : "Create Registration Group",
            registrationGroupId: data ? data : null,
            referenceData: this.referenceData,
            existingRecords: this.model,
            submitCallback: (result) => this.postUpdateAction(result)
        },
        width: '48%',
        height: '100%',
        panelClass: ['custom-dialog-wrapper','responsive-dialog'],
        position: { right: '0', top: '0' }
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if(result){
          this.getRegistrationGroups();
      }
    });
  }

  postUpdateAction(result: any): any {
    throw new Error('Method not implemented.');
  }

  public searchFilter(event){
    this.searchSubject.next(event);
}

public invokeGlobalSearch(event){
  this.isFilterApplied = false;
  this.filterFormGroup.reset();
  this.state.skip = this._paginationService.state.skip;
  this.state.take = this._paginationService.state.take;
    this.state.filter.filters = [];
    this.state.filter.logic = 'and';
    if(event.length > 0) {
      this.state.filter.logic = 'or';
      this.state.filter.filters = [
        {
          field: "registrationName",
          value: event,
          operator: "contains"
        },
        {
          field: "supportCategoryName",
          value: event,
          operator: "contains"
        }
      ];
    }
    this.getRegistrationGroups();
}

  public applyFilters() {    
    this.searchField.nativeElement.value = '';
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.isOpened = false;
    let filters = [];
    if (this.filterFormGroup.controls.registrationName.value) {      
      filters.push({ field: 'registrationName', value: this.filterFormGroup.controls.registrationName.value, operator: "contains" })
    }
    if (this.filterFormGroup.controls.supportCategoryName.value) {
      filters.push({ field: 'supportCategoryName', value: this.filterFormGroup.controls.supportCategoryName.value, operator: "eq" })
    }
    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.getRegistrationGroups();
    if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
  }

  public resetFilterFormGroup() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.filterFormGroup.reset();
    this.state.filter.filters = [];
    this.getRegistrationGroups();    
  }
}