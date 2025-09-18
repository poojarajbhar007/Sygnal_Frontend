import { Component, OnDestroy, OnInit, ViewChild, ElementRef } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { Router, ActivatedRoute } from "@angular/router";
import {
  DataStateChangeEvent,
  GridDataResult,
  PagerSettings,
} from "@progress/kendo-angular-grid";
import { GroupDescriptor, process, State } from "@progress/kendo-data-query";
import { finalize, debounceTime, distinctUntilChanged } from "rxjs/operators";
import { DataService } from "src/shared/services/global/data.service";
import { NotificationHandlerService } from "src/shared/services/global/notification.service";
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { PaginationConfigService } from "src/shared/services/global/pagination-config.service";
import { StorageUserDetailsHandlerService } from "src/shared/services/global/storageuserdetailshandler";
import { Configuration } from "src/shared/utilities/configuration";
import * as _ from "underscore";
import { FormFieldsDialogComponent } from "./form-fields-dialog/form-fields-dialog.component";
import { CreateEmployeeComponent } from "../create-employee/create-employee.component";
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { UILoaderService } from "src/shared/services/global/ui-loader.service";
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import * as en from "../../../../assets/i18n/en.json";
import { Subject, Subscription } from "rxjs";
import { IReferenceData, ReferenceDataTypes } from "src/shared/models/reference-data.model";
import { TooltipDirective } from "@progress/kendo-angular-tooltip";
import { GlobalFilters } from "src/shared/constants/constant";

@Component({
  selector: "app-employee-list",
  templateUrl: "./employee-list.component.html",
  styleUrls: ["./employee-list.component.scss"],
})
export class EmployeeListComponent implements OnInit, OnDestroy {
  public gridData: GridDataResult;
  public model: any = {};
  private userId: number;
  public isLoading: boolean;
  public filterFormGroup: UntypedFormGroup;
  public defaultFormCategory = {
    name: '------ Select Status ------',
    value: 0
  };
  public statusArray = [{ name: 'True', value: 'true' }, { name: 'False', value: 'false' }];

  // pagination for grid
  public state: State;
  public paginationConfig: PagerSettings;
  public gridDataList: any[];
  public groups: GroupDescriptor[] = [];
  public isStatusChangePermission: boolean = false;
  public isAdvancedSearchEnabled: boolean = false;
  public advancedSearchCriteria: any;
  public isOpened: boolean;
  public subsidiaries = [];
  public userUniqueId: number = 0;
  public languageFileObject;
  public readonly searchSubject = new Subject<string | undefined>();
  private searchSubscription: Subscription;
  public countryData: any[] = [];
  public loading: boolean = false;
  public filterVendorList: [];
  public filterWorkLocationList: [];
  public isFilterApplied: boolean = false;
  public vendorPlaceholder = '----- Select Vendors -----';
  public subsidiaryPlaceholder = '----- Select Subsidiaries -----';
  public workLocationPlaceholder = '----- Select Work Location -----';
  public globalSearchPlaceholder = '';
  public isAllSubsidiaryPermission: boolean = false;
  
  @ViewChild('searchField') searchField: ElementRef;
  public genders = [];
  public formHeaderId: any;
  public formHeaderAnswersId: any;
  public teamMemberType : []; 
  public employmentType : [];

  constructor(
    private dialog: MatDialog,
    private router: Router,
    private _dataService: DataService,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private storageUser: StorageUserDetailsHandlerService,
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute,
    private dialogComponent: MatDialog,
    private blockUIService: UILoaderService,
    private permissionsService: NgxPermissionsService

  ) {
    this.paginationConfig = this._paginationService.updatePagination();
    this.state = this._paginationService.state;
    this.languageFileObject = en;
    this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.EmployeeLanding.join(', ');
  }

  ngOnInit() {
    this.isStatusChangePermission = this.permissionsService.getPermission(PermissionList.EmployeeStatusChange) ? true : false;
    this.isAllSubsidiaryPermission = this.permissionsService.getPermission(PermissionList.ViewEmployeeAllRecords) ? true : false;
    this.loadData();
    this.initializeFormControls();
    this.searchSubscription = this.searchSubject
      .pipe(
        debounceTime(500),
        distinctUntilChanged()
      )
      .subscribe((event) => (
        this.invokeGlobalSearch(event)
      ));
    this.getReferenceData();
  }

  public ngOnDestroy(): void {
    this.searchSubscription?.unsubscribe();
    this.state.filter.filters = [];
    this.state.filter.logic = 'or';
    this.isFilterApplied = false;
  }

  public initializeFormControls() {
    this.filterFormGroup = new UntypedFormGroup({
      id: new UntypedFormControl(null),
      fullName: new UntypedFormControl(null),
      email: new UntypedFormControl(null),
      vendor: new UntypedFormControl(null),
      subsidiary: new UntypedFormControl(null),
      workLocation: new UntypedFormControl(null),
      isActive: new UntypedFormControl(null)

    })
    this.getSavedEmployeeApi();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getEmployees();
  }

  public navigateToLink(dataItem) {
    if (dataItem.columnIndex != 7) {
      this.router.navigate(["./dashboard/employee/manage", { id: dataItem.dataItem.id }]);
    }
  }

  navigateToPreviousStage() {
    this.router.navigate(["./dashboard/landing"]);
  }

  public invokeGlobalSearch(event) {
    this.isFilterApplied = false;
    this.filterFormGroup.reset();
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.state.filter.filters = [];
    this.state.filter.logic = 'and';
    if (event.length > 0) {
      this.state.filter.logic = 'or';
      this.state.filter.filters = [
        {
          field: "fullName",
          value: event,
          operator: "contains"
        },
        {
          field: "id",
          value: event,
          operator: "eq"
        },
        {
          field: "email",
          value: event,
          operator: "contains"
        },
        {
          field: "vendor",
          value: event,
          operator: "contains"
        },
        {
          field: "subsidiary",
          value: event,
          operator: "contains"
        },
        {
          field: "workLocation",
          value: event,
          operator: "contains"
        }
      ];
    }
    this.getEmployees();
  }

  public searchFilter(event) {
    this.searchSubject.next(event);
  }

  public resetFilterFormGroup() {
    this.searchField.nativeElement.value = '';
    this.isFilterApplied = false;
    this.filterFormGroup.reset();
    this.state.filter.filters = [];
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.getEmployees();
    this.isOpened = false;
  }

  public applyFilter() {
    this.searchField.nativeElement.value = '';
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.isOpened = false;
    let filters = [];
    let nestedFiltersSubsidiaries = [];
    let nestedFiltersVendors = [];
    let nestedFiltersworkLocations = [];
    if (this.filterFormGroup.controls.vendor.value && this.filterFormGroup.controls.vendor?.value.length == 1) {
      filters.push({ field: 'vendor', operator: 'eq', value: this.filterFormGroup.controls.vendor.value[0]?.name })
    }
    if (this.filterFormGroup.controls.vendor.value && this.filterFormGroup.controls.vendor.value.length > 1) {
      this.filterFormGroup.controls.vendor.value.map((item) => {
        nestedFiltersVendors.push({ field: 'vendor', operator: 'eq', value: item?.name })
      })
    }
    if (this.filterFormGroup.controls.subsidiary.value && this.filterFormGroup.controls.subsidiary?.value.length == 1) {
      filters.push({ field: 'subsidiary', operator: 'contains', value: this.filterFormGroup.controls.subsidiary.value[0]?.name })
    }
    if (this.filterFormGroup.controls.subsidiary.value && this.filterFormGroup.controls.subsidiary.value.length > 1) {
      this.filterFormGroup.controls.subsidiary.value.map((item) => {
        nestedFiltersSubsidiaries.push({ field: 'subsidiary', operator: 'contains', value: item?.name })
      })
    }
    if (this.filterFormGroup.controls.workLocation.value && this.filterFormGroup.controls.workLocation?.value.length == 1) {
      filters.push({ field: 'workLocation', operator: 'eq', value: this.filterFormGroup.controls.workLocation.value[0]?.name })
    }
    if (this.filterFormGroup.controls.workLocation.value && this.filterFormGroup.controls.workLocation.value.length > 1) {
      this.filterFormGroup.controls.workLocation.value.map((item) => {
        nestedFiltersworkLocations.push({ field: 'workLocation', operator: 'eq', value: item?.name })
      })
    }
    if (this.filterFormGroup.controls.isActive.value) {
      filters.push({ field: 'employeeStatusId', value: this.filterFormGroup.controls.isActive.value, operator: "eq" })
    }
    if (nestedFiltersSubsidiaries[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersSubsidiaries })
    }
    if (nestedFiltersVendors[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersVendors })
    }
    if (nestedFiltersworkLocations[0]) {
      filters.push({ logic: 'or', filters: nestedFiltersworkLocations })
    }
    this.state.filter = {
      filters: filters,
      logic: 'and'
    }
    this.getEmployees();
    if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
      this.isFilterApplied = true;
    } else {
      this.isFilterApplied = false;
    }
  }

  public getEmployees() {
    this.blockUIService.startBlockUILoader();
    this.isLoading = true;

    let params: any = {
      ...this.state
    }
    
    const actionUrl =
      this.configService.employeeController + this.configService.getEmployees;
    this._dataService
      .getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              this.gridData = { data: data.returnObject.data[0] ? data.returnObject.data[0] : [], total: data.returnObject.total };
              this.setReferanceDataOfVendorAndWorkLocation(data.returnObject.data);
              this.isLoading = false;
            }
          } else {
            this.notificationService.error(null);
          }
        },
        (error) => {
          this.blockUIService.stopBlockUILoader();
          this.notificationService.error(null);
        }
      );
  }

  showConfirmationDialog(event, dataItem) {
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
      data: {
        message: event.source.checked ? this.languageFileObject.default.Shared.ConfirmationPopupMessage.UpdateMessage  : this.languageFileObject.default.Shared.ConfirmationPopupMessage.DeactivateMessage,
        buttonOne: "Confirm",
        buttonTwo: "Cancel"
      },
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if (result === true) {
        this.toggleEmployeeStatus(dataItem.employeeStatusId, dataItem.id);
      } else {
        event.source.checked = !event.source.checked; 
        this.getEmployees();      
      }
    });
  }

  public toggleEmployeeStatus(status, id) {
    this.isLoading = true;

    let params: any = {
      employeeId: id,
      status: !status
    }

    const actionUrl =
      this.configService.employeeController + 'UpdateEmployeeStatus';
    this._dataService
      .getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => (this.isLoading = false)))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              this.notificationService.sucess();
              this.getEmployees();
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

  getClassToAdd(worked, total): string {
    const percentage = (worked / total) * 100;
    if (percentage < 80) {
      return 'low';
    } else if (percentage >= 80 && percentage <= 100) {
      return 'medium';
    } else {
      return 'high';
    }
  }

  loadData() {
    this.getEmployees();
  }

  openDialogCreateEmployee() {
    const dialogRef = this.dialog.open(CreateEmployeeComponent, {
      data: {
        title: "Create Team Members",
        countryData: this.countryData,
        subsidiaries: this.subsidiaries,
        genders: this.genders,
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,
        teamMemberType: this.teamMemberType,
        employmentType: this.employmentType
      },
      width: "48%",
      height: "100%",
      panelClass: ['custom-dialog-wrapper', 'responsive-dialog'],
      disableClose: true,
      position: { right: "0", top: "0" },
    });
  }

  promptFormFields(): void {
    const dialogRef = this.dialogComponent.open(FormFieldsDialogComponent, {
      width: "48%",
      height: "100%",
      panelClass: ['custom-dialog-wrapper','responsive-dialog'],
      position: { right: "0", top: "0" },
    });
    dialogRef.componentInstance.isAdvancedSearchEnabled =
      this.isAdvancedSearchEnabled;
    if (this.isAdvancedSearchEnabled) {
      dialogRef.componentInstance.advancedSearchCriteria =
        this.advancedSearchCriteria;
    }
    dialogRef.componentInstance.staticSearchCriteria = this.state.filter;

    dialogRef.afterClosed().subscribe((result) => {
      if (result !== undefined) {
      }
    });
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  closeModal() {
    this.isOpened = false;
  }

  postUpdateAction(result: any) {
    throw new Error("Method not implemented.");
  }

  getReferenceData(): void {
    var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (referenceData && referenceData !== null) {
      this.subsidiaries = this.isAllSubsidiaryPermission ? _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[], 'name'):_.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'name');
      this.genders = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.GENDER }) as IReferenceData[]);
      this.countryData = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.COUNTRIES_DATA }) as IReferenceData[], 'name');
      this.teamMemberType = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.TEAM_MEMEBER_TYPES }) as IReferenceData[]);
      this.employmentType = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.EMPLOYEMENT_TYPES }) as IReferenceData[]);
    }
  }

  setReferanceDataOfVendorAndWorkLocation(data): any {
    if (data) {
      this.filterVendorList = data[1] ? data[1].map((o, index) => ({ name: o, value: index + 1 })) : [];
      this.filterWorkLocationList = data[2] ? data[2].map((o, index) => ({ name: o, value: index + 1 })) : [];
    }
  }

  public showTooltip(e: MouseEvent, tooltip): void {
    const element = e.target as HTMLElement;
    if ((element.nodeName === "TH" || element.nodeName === "SPAN") && element.className.includes("k-column-title")) {
      tooltip.toggle(element);
    } else {
      tooltip.hide();
    }
}

@ViewChild(TooltipDirective) public tooltipDir: TooltipDirective;
public showTooltipp(e: MouseEvent): void {
  const element = e.target as HTMLElement;
  if (
    (element.nodeName === "TD" || element.className === "k-column-title") &&
    element.offsetWidth < element.scrollWidth
  ) {
    this.tooltipDir.toggle(element);
  } else {
    this.tooltipDir.hide();
  }
}

public getSavedEmployeeApi() {
  const url = this.configService.employeeController + this.configService.getEmployee + '?id=0';

  this._dataService.getAllByGet<any>(url)
    .subscribe(data => {
      if (data != null) {
        if (!data.isError) {
          if (!_.isEmpty(data.returnObject)) {
            this.formHeaderId = data.returnObject.employeeFormHeaderId == null ? 0 : data.returnObject.employeeFormHeaderId;
            this.formHeaderAnswersId = data.returnObject.formHeaderAnswersId;
          }
        }
      }
    },
      error => () => {
        console.log('error');
        this.notificationService.error(null);
      });
}
}
