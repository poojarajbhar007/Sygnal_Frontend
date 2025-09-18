import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Subject } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ClientTypes, RosterBillablesTemplate, RosterClientDownloadAllowedDays } from "../../../../../shared/constants/constant";
import * as _ from 'underscore';
import moment from 'moment';

@Component({
  selector: 'app-roster-view-download-dialog',
  templateUrl: './roster-view-download-dialog.component.html'
})
export class RosterViewDownloadDialogComponent extends FormHandlerService {

  private submitCallback;

  public formGroup: UntypedFormGroup;
  public values;
  private languageFileObject: any;
  public originalClientList: any[];
  public clientList: any[];
  public totalNoOfRecords: Subject<number> = new Subject();
  public originalResourceList: any[] = [];
  public resourceList: any[] = [];
  public originalClientsList: any[] = [];
  public clientsList: any[] = [];
  public isAllChecked: boolean;
  onAdd = new EventEmitter();
  public minDate;
  public maxDate;
  public dialogType: number = 1; // 1 - Resource, 2 = Client

  public templateList: Array<Object> = [];
  public clientTemplateList: Array<Object> = [
    { id: 4, name: 'Roster with Billables template - ' },
    { id: 5, name: 'Roster with Billables template - ' },
    { id: 6, name: 'Standard Client template' },
  ];
  public ResourceTemplateList: Array<Object> = [
    { id: 1, name: 'Standard resource template' },
    { id: 2, name: 'Roster with Billables template - ' },
    { id: 3, name: 'Roster with Billables template - ' }
  ];

  public resourceRoasterDownloadType = 1;
  public clientRoasterDownloadType = 2;
  public clientTypes = ClientTypes;
  public rosterBillablesTemplate = RosterBillablesTemplate;
  public isInitialLoad = true;

  constructor(
    public _dialogRef: MatDialogRef<RosterViewDownloadDialogComponent>
    , @Inject(MAT_DIALOG_DATA) public data: any
    , private _dataService: DataService
    , private notificationService: NotificationHandlerService
    , private blockUIService: UILoaderService
    , private configService: Configuration
    , public fb: UntypedFormBuilder
    , private formHandlerService: FormHandlerService

  ) {
    super()
    this.minDate = new Date(configService.configFileObject.default.KendoDatePickerConfig.MinDate);
    this.languageFileObject = configService.languageFileObject;
    this.submitCallback = data.submitCallback;
  }

  public ngOnInit(): void {
    this.createForm();
    this.values = this.data.formGroupValues;
    this.setDefaultDate();
    this.loadData();
    this.loadTemplates();
  }
  setDefaultDate() {
    if (this.dialogType == 2) {
      const today = moment();
      const startDate = today.clone().add(-RosterClientDownloadAllowedDays, 'days').toDate();
      const endDate = today.clone().toDate();
      this.formGroup.get('StartDate').patchValue(startDate);
      this.formGroup.get('EndDate').patchValue(endDate);
    }
  }

  setFilterdDateValues(startDate: Date) {
    if (this.dialogType == 2) {
      const newStartDate = moment(startDate);
      const newEndDate = newStartDate.clone().add(RosterClientDownloadAllowedDays, 'days').toDate();
      this.maxDate = newEndDate;
    }
  }

  createForm() {
    this.formGroup = this.fb.group({
      RoasterDownloadType: new UntypedFormControl('1', [Validators.required]),
      StartDate: new UntypedFormControl('', [Validators.required]),
      EndDate: new UntypedFormControl('', [Validators.required]),
      resource: new UntypedFormControl('', [Validators.required]),
      template: new UntypedFormControl('', [Validators.required]),
    });
    this.formGroup.controls['StartDate'].valueChanges.subscribe(value => {
      this.setFilterdDateValues(value);
      this.minDate = value;
    });
  }

  close() {
    this.formGroup.get('RoasterDownloadType').clearValidators();
    this.formGroup.get('StartDate').clearValidators();
    this.formGroup.get('EndDate').clearValidators();
    this.formGroup.get('resource').clearValidators();
    this.formGroup.get('StartDate').setValue(null);
    this.formGroup.get('EndDate').setValue(null);
    this.formGroup.get('resource').setValue(null);

    this._dialogRef.close();
  }

  download() {
    this.formHandlerService.formValidation(this.formGroup);
    const resourceOrClientId = this.formGroup.get('resource').value;
    let client = [];
    let resource = [];
    if (this.dialogType == 2) {
      client = resourceOrClientId.filter(item => item === -1).length == 1 ? [] : resourceOrClientId.map(x => x.userId);
    }
    else {
      resource = resourceOrClientId.filter(item => item === -1).length == 1 ? [] : resourceOrClientId.map(x => x.userId);
    }
    const templateId = this.formGroup.get('template').value;

    if (this.formGroup.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + "RoasterDetails"
      const rawvalues = this.formGroup.getRawValue()
      let params: any = {
        StartDate: moment(rawvalues.StartDate).utcOffset(0, true).set({ hour: 0, minute: 0, second: 0, millisecond: 0 }).format(),
        EndDate: moment(rawvalues.EndDate).utcOffset(0, true).set({ hour: 0, minute: 0, second: 0, millisecond: 0 }).format(),
        ResourceIds: resource,
        ClientIds: client,
        TemplateId: templateId,
        IsClient: this.dialogType == 1 ? 0 : 1
      };
      this._dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data !== null) {
            if (!data.isError) {
              if (!!this.submitCallback) {
                this.submitCallback(true);
              }
              this._dialogRef.close();
            }
          } else {
            this.notificationService.error(null);
          }
        },
          error => {
            this.notificationService.error(null);
          });
    }
  }

  loadData() {
    this.blockUIService.startBlockUILoader();
    const url = this.configService.rosterController + "GetRosterFiltrationDetails";
    var params: any = {
      dataExposureCriterion: { isClientReferencedDataOn: true, isResourceReferencedDataOn: true, isSubsidiaryReferencedDataOn: false }
    };
    this._dataService.getAllByPost<any>(url, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //Bind grid data
            const response = data.returnObject;
            if (!_.isEmpty(response)) {
              this.originalClientList = response.clientDetails;
              this.totalNoOfRecords.next(this.originalClientList ? this.originalClientList.length : 0);
              this.clientList = this.originalClientList;

              this.originalResourceList = response.resourceDetails;
              this.totalNoOfRecords.next(this.originalResourceList ? this.originalResourceList.length : 0);
              this.resourceList = this.originalResourceList;
            }
          }
        }
      },
        error => () => {
          console.log('error');
          this.notificationService.error(null);
        });
  }

  s2ab(s) {
    var buf = new ArrayBuffer(s.length);
    var view = new Uint8Array(buf);
    for (var i = 0; i != s.length; ++i) view[i] = s.charCodeAt(i) & 0xFF;
    return buf;
  }

  downloadTypeChange(eve) {
    this.dialogType = eve.value;
    this.loadTemplates();
  }

  loadTemplates() {
    if (this.isInitialLoad) {
      this.ResourceTemplateList = this.ResourceTemplateList.map((template: any) => {
        const match = this.data.templateList.find(m => m.value === template.id);
        return match ? { ...template, name: match.name.replace(' - Resource', '') } : template;
      });
      this.clientTemplateList = this.clientTemplateList.map((template: any) => {
        const match = this.data.templateList.find(m => m.value === template.id);
        return match ? { ...template, name: match.name.replace(' - Client', '') } : template;
      });
      this.isInitialLoad = false;
    }
    this.templateList = [...(this.dialogType === this.resourceRoasterDownloadType ? this.ResourceTemplateList :
      this.dialogType === this.clientRoasterDownloadType ? this.clientTemplateList : [])]
  }

}
