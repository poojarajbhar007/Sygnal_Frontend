import { Component, Inject } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { DateInputsModule } from '@progress/kendo-angular-dateinputs';
import { DropDownsModule } from '@progress/kendo-angular-dropdowns';
import moment from 'moment';
import { finalize } from 'rxjs';
import { SharedCustomComponentsModule } from 'src/app/member-portal/components/shared-custom-components.module';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { KendoModule } from 'src/shared/modules/kendo-module';
import { MaterialModule } from 'src/shared/modules/meterial-module';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { SharedPipeModule } from 'src/shared/pipe/shared-pipes.module';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';

@Component({
  selector: 'app-create-deleted-shifts',
  standalone: true,
  imports: [GenericSharedModule, SharedPipeModule, SharedCustomComponentsModule, MaterialModule,
    KendoModule, DropDownsModule, DateInputsModule, MatFormFieldModule],
  templateUrl: './create-deleted-shifts.component.html',
  styleUrl: './create-deleted-shifts.component.scss'
})
export class CreateDeletedShiftsComponent {

  public formGroup: UntypedFormGroup;
  public clientTypes: LookupDetails[];
  private submitCallback;
  defaultClientType = {
    name: "----- Select Client Type -----",
    value: null
  };
  public minDate;
  public maxDate;
  public isFutureDate = false;
  public subsidiaries = [];

  constructor(public fb: UntypedFormBuilder
    , private blockUIService: UILoaderService
    , private configService: Configuration
    , private _dataService: DataService
    , private formsHandler: FormHandlerService
    , private notificationService: NotificationHandlerService,
    public _dialogRef: MatDialogRef<CreateDeletedShiftsComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) {
    this.submitCallback = this.data.submitCallback;
    this.clientTypes = this.data.clientTypes;
    this.subsidiaries = this.data.subsidiary;
    this.createForm();
  }

  ngOnInit(): void {
  }

  createForm() {
    this.formGroup = this.fb.group({
      clientTypeId: new UntypedFormControl('', [Validators.required]),
      subsidiaries: new UntypedFormControl([], [Validators.required]),
      fromDate: new UntypedFormControl('', [Validators.required]),
      toDate: new UntypedFormControl('', [Validators.required]),
    });
    this.formGroup.controls['fromDate'].valueChanges.subscribe(value => {
      this.minDate = value;
    });
    this.formGroup.controls['toDate'].valueChanges.subscribe(value => {
      this.maxDate = value;
    });
  }

  download() {
    if (this.formGroup.valid) {
      this.blockUIService.startBlockUILoader();
      const actionUrl = this.configService.backgroundTaskController + 'DownloadDeletedShift';
      const selectedClientType = this.formGroup.get('clientTypeId').value;
      const selectedSubsidiaries = this.formGroup.get('subsidiaries').value?.map(x => x.value) || [];

      const params: any = {
        clientTypeId: selectedClientType === "-1" ? null : parseInt(selectedClientType),
        startDate: moment(this.formGroup.get('fromDate').value).utcOffset(0, true).format(),
        endDate: moment(this.formGroup.get('toDate').value).utcOffset(0, true).format(),
        subsidiaries: selectedSubsidiaries.includes("-1") ? [] : selectedSubsidiaries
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

  checkIfFutureDate() {
    this.isFutureDate = moment(this.formGroup.controls.fromDate.value).isSameOrAfter(moment(new Date()), 'day');
  }
}