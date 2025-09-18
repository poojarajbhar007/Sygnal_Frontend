import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { addYears, getDate } from '@progress/kendo-date-math';
import moment from 'moment';
import { finalize } from 'rxjs/operators';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';

@Component({
  selector: 'app-billing-total-hours-export',
  templateUrl: './create-billing-total-hours.component.html',
  styleUrls: ['./create-billing-total-hours.component.scss']
})
export class CreateBillingTotalHoursComponent implements OnInit {
  private submitCallback;

  filtrationFormGroup: UntypedFormGroup;
  private formControlNames = ['clientTypeId', 'fromDate', 'toDate', 'subsidiaries'];
  subsidiaryList: any[];
  minDate: Date = new Date();
  maxDate: Date = new Date();
  public subsidiariData: any;
  clientTypes: any;

  constructor(private router: Router, private route: ActivatedRoute,
    private blockUIService: UILoaderService, private config: Configuration, private dataService: DataService,
    private notificationService: NotificationHandlerService, private formHandler: FormHandlerService,
    private _dialogRef: MatDialogRef<CreateBillingTotalHoursComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) {
    this.minDate = new Date(config.configFileObject.default.KendoDatePickerConfig.MinDate);
    this.submitCallback = data.submitCallback;
  }

  navigateToPreviousStage() {
    this.router.navigate(['./dashboard/landing']);
  }

  ngOnInit(): void {
    this.getRefData();
    this.initializeForm();
    this.loadSubsidiaries();
  }

  getRefData() {
    const url: string = this.config.referenceData + '[{"typeId":14,"filterId":null,"userId":null}]';
    var params: any = {};

    this.dataService
      .getAllByGet<any>(url, params)
      .subscribe(data => {
        if (data != null && !_.isEmpty(data.returnObject)) {
          this.clientTypes = _.sortBy(_.where(data.returnObject, { typeId: ReferenceDataTypes.CLIENT_TYPES, isDefault: true }) as IReferenceData[], 'name');
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

  initializeForm() {

    this.filtrationFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.filtrationFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.filtrationFormGroup.get('fromDate').patchValue(addYears(getDate(new Date()), -1));
    this.filtrationFormGroup.get('toDate').patchValue(getDate(new Date()));

    this.filtrationFormGroup.controls['fromDate'].valueChanges.subscribe(value => {
      this.minDate = value;
    });

    this.filtrationFormGroup.controls['toDate'].valueChanges.subscribe(value => {
      this.maxDate = value;
    });
  }

  loadSubsidiaries() {
    const url: string = this.config.referenceData + '[{"typeId":31,"filterId":null,"userId":null}]';
    var params: any = {};

    this.dataService
      .getAllByGet<any>(url, params)
      .subscribe(data => {
        if (data != null && !_.isEmpty(data.returnObject)) {
          this.subsidiaryList = data.returnObject;
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

  clear() {
    this.filtrationFormGroup.reset();
    this.filtrationFormGroup.get('fromDate').patchValue(addYears(getDate(new Date()), -1));
    this.filtrationFormGroup.get('toDate').patchValue(getDate(new Date()));
  }

  generateBillingTotalHours() {
    if (this.filtrationFormGroup.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.config.backgroundTaskController + "DownloadBillingTotalHours";
      const params: any = {
        clientTypeId: this.filtrationFormGroup.get('clientTypeId').value,
        fromDate: this.filtrationFormGroup.get('fromDate').value,
        toDate: this.filtrationFormGroup.get('toDate').value,
        subsidiaries: (this.filtrationFormGroup.get('subsidiaries').value.length === this.subsidiaryList.length) ? [] : this.filtrationFormGroup.get('subsidiaries').value.map(x => x.value),
      };
      params['fromDate'] = moment(params['fromDate']).utcOffset(0, true).format();
      params['toDate'] = moment(params['toDate']).utcOffset(0, true).format();

      this.dataService.getAllByPost<any>(actionUrl, params)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (data.isError) {
              this.notificationService.errorMultiple(data.messages);
            }
            else {
              if (!!this.submitCallback) {
                this.submitCallback(true);
              }
              this._dialogRef.close();
            }
          }
          else {
            this.notificationService.error(null);
          }
        },
          error => {
            this.notificationService.error(null);
          });
    } else {
      this.formHandler.formValidation(this.filtrationFormGroup);
    }
  }
}
