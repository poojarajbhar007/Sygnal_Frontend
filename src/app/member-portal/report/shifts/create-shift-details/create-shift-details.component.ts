import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { State, process } from '@progress/kendo-data-query';
import { DataStateChangeEvent, GridDataResult, PageChangeEvent, PagerSettings } from '@progress/kendo-angular-grid';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from '../../../../../shared/models/reference-data.model';
import { ActivatedRoute } from '@angular/router';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';
import { DataService } from '../../../../../shared/services/global/data.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { finalize } from 'rxjs/operators';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import * as _ from 'underscore';
import moment from 'moment';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ClientTypes } from '../../../../../shared/constants/constant';

@Component({
  selector: 'app-shift-details',
  templateUrl: './create-shift-details.component.html',
  styleUrls: ['./create-shift-details.component.scss']
})
export class CreateShiftDetailsComponent implements OnInit {
  private submitCallback;

  public state: State = {
    skip: 0,
    take: 10
  };
  public paginationConfig: PagerSettings;

  public formGroup: UntypedFormGroup;

  public users = [];
  public subsidiaries = [];
  public clients = [];
  public timeZones = [];
  public minDate;
  public maxDate;
  public filteredClientList;
  public clientTypes: LookupDetails[];
  public filteredSubsidiaryList;
  public filteredUserList;
  public allClientCategories;
  public clientCategories =[];
  defaultClientCategory = {
      name: "----- Select Category -----",
      value: null
  };
  defaultClientType = {
    name: "----- Select Client Type -----",
    value: null
  };
  public isPrivate= false;
  public isFutureDate = false;

  constructor(public fb: UntypedFormBuilder
    , private route: ActivatedRoute
    , private blockUIService: UILoaderService
    , private configService: Configuration
    , private _dataService: DataService
    , private formsHandler: FormHandlerService
    , private notificationService: NotificationHandlerService,
    public _dialogRef: MatDialogRef<CreateShiftDetailsComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) {    
    this.retrieveResourses()
      this.createForm();      
  }

  ngOnInit(): void {
    this.getClientList();
    this.submitCallback = this.data.submitCallback;
    this.clientTypes = this.data.clientTypes;
    this.clientCategories = this.data.clientCategories;
  }
  createForm() {
      this.formGroup = this.fb.group({
      clientTypeId: new UntypedFormControl('', [Validators.required]),
      clientCategories: new UntypedFormControl(),
      client: new UntypedFormControl(null, [Validators.required]),
      subsidiaries: new UntypedFormControl([], [Validators.required]),
      employees: new UntypedFormControl(null, [Validators.required]),
      fromDate: new UntypedFormControl('', [Validators.required]),
      toDate: new UntypedFormControl('', [Validators.required]),
      pageId: 1,
      pageSize: this.state.take
    });

    this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
      this.minDate = value;
    });

    this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
      this.maxDate = value;
    });
  }

  clientTypeChange(event) {
    if (this.formGroup.get('subsidiaries').value.length === 0) {
      this.formGroup.get('employees').reset();
    }
    const clientTypeId = this.formGroup.get('clientTypeId').value;
    this.handleClientCategory(clientTypeId);
    this.filteredClientList = this.clients.filter(r => r.clientTypeId == clientTypeId || clientTypeId == -1);
    this.formGroup.get('client').setValue(this.filteredClientList);
  }
  
  retrieveResourses() {

    this.blockUIService.startBlockUILoader();
    const url = this.configService.shiftDetailsController +
                this.configService.getShiftDetailsfiltrationData;
    var params: any = {IsAllSubsidiaries: true, UserId: '' };
    this._dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data !== null) {
          if (!data.isError) {
            this.subsidiaries = data.returnObject.eventSubsidiaryDetails;
            this.users = data.returnObject.resources;
            this.formGroup.get('subsidiaries')?.setValue(this.subsidiaries);
            this.filteredClientList = this.clients;
            this.filteredSubsidiaryList = this.subsidiaries;
            this.filteredUserList = this.users;
            this.formGroup.get('employees').setValue(this.users);
          }
          else { this.notificationService.error(data.messages[0].description); }
        }
      }, error => () => { console.log('error'); this.notificationService.error(null); });

  }
  download() {
    let isValid: boolean = (this.isPrivate && !this.formGroup.get('clientCategories')?.value) ? false : true;
    if (this.formGroup.valid && isValid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + 'GetShiftDetails';
      const params: any = {
        clientTypeId: this.formGroup.get('clientTypeId').value,
        clientCategories : this.formGroup.get('clientCategories').value,
        clients:  this.formGroup.get('client').value.length === this.filteredClientList.length ? [] : this.formGroup.get('client').value?.map(x => x.id),
        StartDate: moment(this.formGroup.get('fromDate').value).utcOffset(0, true).format(),
        EndDate: moment(this.formGroup.get('toDate').value).utcOffset(0, true).format(),
        subsidiaries: this.formGroup.get('subsidiaries').value?.map(x => x.subsidiaryId),
        resourceIds: this.formGroup.get('employees').value.length === this.users.length ? [] : this.formGroup.get('employees').value?.map(x => x.value),
      };
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!!this.submitCallback) {
              this.submitCallback(true);
          }
          this._dialogRef.close();
          }
          else { this.notificationService.error(null); }
        }, () => { this.notificationService.error(null); });
    }

    else {
      this.formsHandler.formValidation(this.formGroup);
    }
  }
  public resetFiltrationParams() {
    this.formGroup.get('fromDate').patchValue(null);
    this.formGroup.get('toDate').patchValue(null);
    this.formGroup.get('client').setValue(this.filteredClientList);
    this.formGroup.get('employees').setValue(this.users);

  }
  public clientFilter(searchValue: string): void {
    const filteredSubsidiary = this.clients;
    if (searchValue != "") {
      if (this.filteredClientList.length > 0) {
        this.filteredClientList = [];
      }
      _.each(filteredSubsidiary, function (val) {
        const clientName = val.name.toLowerCase();
        if (clientName.indexOf(searchValue.toLowerCase()) !== -1) {
          this.filteredClientList.push(val);
        }
      }, this);

    } else {
      this.filteredClientList = [];
      this.filteredClientList = this.clients;
    }
  }
  public subsidiaryFilter(searchValue: string): void {
    const filteredSubsidiary = this.subsidiaries;
    if (searchValue != "") {
      if (this.filteredSubsidiaryList.length > 0) {
        this.filteredSubsidiaryList = [];
      }
      _.each(filteredSubsidiary, function (val) {
        const clientName = val.name.toLowerCase();
        if (clientName.indexOf(searchValue.toLowerCase()) !== -1) {
          this.filteredSubsidiaryList.push(val);
        }
      }, this);

    } else {
      this.filteredSubsidiaryList = [];
      this.filteredSubsidiaryList = this.subsidiaries;
    }
  }
  public employeeFilter(searchValue: string): void {
    const filteredSubsidiary = this.users;
    if (searchValue != "") {
      if (this.filteredUserList.length > 0) {
        this.filteredUserList = [];
      }
      _.each(filteredSubsidiary, function (val) {
        const clientName = val.name.toLowerCase();
        if (clientName.indexOf(searchValue.toLowerCase()) !== -1) {
          this.filteredUserList.push(val);
        }
      }, this);

    } else {
      this.filteredUserList = [];
      this.filteredUserList = this.users;
    }
  }

  handleFilterCategoryType(value)
  {
      this.clientCategories = this.allClientCategories.filter(
          (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
      );
  }
  handleClientCategory(value)
  {
    if(value == ClientTypes.private)
    {
      this.isPrivate = true;
      this.clientCategories = this.clientCategories.filter(x => x.filterId === 2 || x.filterId === 0)
      this.allClientCategories = this.clientCategories;
    }
    else{
      this.isPrivate = false;
      this.formGroup.controls.clientCategories.reset();
    }
  }

  getClientList() {
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.configService.clientController;
    const params: any = {};
    this._dataService.getAllByGet<any>(actionUrl, params)
    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
    .subscribe(data => {
      if (data != null) {
        if (!data.isError) {
            this.clients = data.returnObject;
            this.formGroup.get('client').setValue(this.clients);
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

  checkIfFutureDate() {
    this.isFutureDate = moment(this.formGroup.controls.fromDate.value).isSameOrAfter(moment(new Date()), 'day');
  }
}
