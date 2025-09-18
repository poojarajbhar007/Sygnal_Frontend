import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State } from '@progress/kendo-data-query';
import moment from 'moment';
import { finalize } from 'rxjs';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { PermissionList } from "src/shared/models/PermissionList.model";
import { NgxPermissionsService } from 'ngx-permissions';
import { EventScheduleFilterStatus, EventScheduleStatus } from 'src/app/member-portal/roster/roster-view/base-components/scheduler/constants';

@Component({
  selector: 'app-client-shifts',
  templateUrl: './client-shifts.component.html',
  styleUrl: './client-shifts.component.scss'
})
export class ClientShiftsComponent implements OnInit {
  public isOpened: boolean = false;
  public gridData: GridDataResult;
  public isFilterApplied: boolean = false;
  public state: State;
  public paginationConfig: PagerSettings;
  public filterForm: UntypedFormGroup;
  public clientId: number;
  public shiftStatusList: any[] = [];
  public shiftTypeList: any[] = [];
  public defaultType = {
    name: "All",
    value: -1
  };
  rosterViewByResource: boolean;
  rosterViewByClient: boolean;
  rosterViewByBusinessPartner: boolean;
  public shiftStatus = EventScheduleStatus;

  constructor(private storageService: StorageHandlerService,
    private router: Router,
    public _paginationService: PaginationConfigService,
    private route: ActivatedRoute,
    private permissionsService: NgxPermissionsService,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private configs: Configuration,
    private dataService: DataService,
  ) {
    this.state = _paginationService.state;
    this.paginationConfig = _paginationService.paginationConfig;
    this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
    this.shiftTypeList = [{ name: "Shift", value: 0 }, { name: "Billable", value: 1 }]
  }

  ngOnInit(): void {
    this.initializeFormControls();
    this.rosterViewByResource = this.permissionsService.getPermission(
      PermissionList.RosterViewByResourceView
    )
      ? true
      : false;

    this.rosterViewByClient = this.permissionsService.getPermission(
      PermissionList.RosterViewByClientView
    )
      ? true
      : false;

    this.rosterViewByBusinessPartner = this.permissionsService.getPermission(
      PermissionList.RosterViewByBusinessPartnerView
    )
      ? true
      : false;
    this.getReferenceData();
    this.initializeFormValues();
    this.getShiftsDetails();
  }

  initializeFormValues() {
    let today = moment();
    let startDate = today.clone().toDate();
    startDate.setDate(startDate.getDate() - 14);
    let endDate = today.clone().toDate();
    this.filterForm.get('startDate').setValue(startDate);
    this.filterForm.get('endDate').setValue(endDate);
    this.filterForm.get('shiftType').setValue(-1);
    this.filterForm.get('statusId').setValue(-1);
  }

  getReferenceData(): void {
    var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (referenceData && referenceData !== null) {
      this.shiftStatusList = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SHIFT_STATUS }) as IReferenceData[]);
      this.shiftStatusList = this.shiftStatusList.filter(a => a.value !== this.shiftStatus.deleted.toString());
      this.shiftStatusList.push({ name: "Invoiced", value: EventScheduleFilterStatus.invoiced });
    }
  }

  toggleFilterModal() {
    this.isOpened = !this.isOpened;
  }

  public initializeFormControls() {
    this.filterForm = new UntypedFormGroup({
      startDate: new UntypedFormControl('', Validators.required),
      endDate: new UntypedFormControl('', Validators.required),
      shiftType: new UntypedFormControl(-1),
      statusId: new UntypedFormControl(-1)
    });
  }

  openRosterViewByResource(id) {
    if(this.rosterViewByResource && this.rosterViewByClient && this.rosterViewByBusinessPartner) {
      this.storageService.removeLocalStorage('is1stTimeComeFromRAppro');
      const url = this.router.createUrlTree(['./dashboard/roster/roster-view-by-resource'], { queryParams: { id: id } }).toString();
      window.open(url, '_blank');
    }
  }

  public applyFilter() {
    this.isOpened = false;
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.getShiftsDetails();
  }

  public dataStateChange(state: DataStateChangeEvent): void {
    this.state = state;
    this.getShiftsDetails();
  }

  public resetFilter() {
    this.isFilterApplied = false;
    this.state.filter.filters = [];
    this.state.skip = this._paginationService.state.skip;
    this.state.take = this._paginationService.state.take;
    this.initializeFormValues();
  }

  public getShiftsDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.clientController + this.configs.getClientShiftDetails;
    let startDate = this.filterForm.get("startDate").value;
    let endDate = this.filterForm.get("endDate").value;
    let filterCriteria = {
      startDate: moment(startDate.setHours( 0, 0, 0, 0)).utcOffset(0, true),
      endDate: moment(endDate.setHours( 23, 59, 59,  59)).utcOffset(0, true),
      shiftTypeId: this.filterForm.get("shiftType").value,
      statusId: this.filterForm.get("statusId").value,
      clientId: this.clientId
    };

    const payload = {
      ...this.state, ...filterCriteria
    }
    this.dataService.getAllByPost<any>(url, payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            if (data.returnObject.scheduleList) {
              this.gridData = { data: data.returnObject.scheduleList, total: data.returnObject.totalRows }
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
}
