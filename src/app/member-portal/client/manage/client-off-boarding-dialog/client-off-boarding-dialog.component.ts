import { Component, EventEmitter, Inject } from '@angular/core';
import { AbstractControl, UntypedFormControl, UntypedFormGroup, ValidatorFn, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import moment from 'moment';
import { GenericSharedModule } from 'src/shared/modules/shared-module';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import * as en from "../../../../../assets/i18n/en.json";

@Component({
  selector: 'app-client-off-boarding-dialog',
  standalone: true,
  imports: [GenericSharedModule],
  templateUrl: './client-off-boarding-dialog.component.html',
  styleUrl: './client-off-boarding-dialog.component.scss'
})
export class ClientOffBoardingDialogComponent {
  public todayDate: Date = moment(new Date().setHours(0, 0, 0, 0)).utcOffset(0, false).toDate();
  onAdd = new EventEmitter();
  public filterFormGroup: UntypedFormGroup;
  public languageFileObject;
  public onBoardingDate;
  public imageUrl: string = "../../../../assets/images/client-icon.jpg";

  constructor(public dialogRef: MatDialogRef<ClientOffBoardingDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public dialogData: any,
    private notificationService: NotificationHandlerService) {
    this.languageFileObject = en;
  }

  ngOnInit(): void {
    this.onBoardingDate = new Date(this.dialogData.onboardingDate);
    this.initializeFormControls();
    this.filterFormGroup.controls.clientName.patchValue(this.dialogData.clientName);
    if (this.dialogData.offboardingDate != null) {
      this.filterFormGroup.controls.offBoardingDate.patchValue(new Date(this.dialogData.offboardingDate));
    }
    this.filterFormGroup.controls.clientName.disable();
  }

  public save() {
    if (this.filterFormGroup.valid) {
      if (moment(new Date(this.dialogData.onboardingDate)) <= moment(new Date(this.filterFormGroup.controls.offBoardingDate.value))) {
        this.onAdd.emit(this.filterFormGroup.controls.offBoardingDate.value);
      }
      else {
        this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.OffBoardingDateErrMsg);
      }
    }
  }

  public closeDialog() { this.dialogRef.close(); this.onAdd.emit(false); }

  public initializeFormControls() {
    this.filterFormGroup = new UntypedFormGroup(
      {
        clientName: new UntypedFormControl(null),
        offBoardingDate: new UntypedFormControl(
          { value: this.todayDate, disabled: false },
          Validators.required
        )
      },
      { validators: this.dateValidation() }
    );
  }

  private dateValidation(): ValidatorFn {
    return (formGroup: AbstractControl) => {
      const offBoardingDate = formGroup.get('offBoardingDate')?.value;

      if (this.onBoardingDate && offBoardingDate) {
        const onBoarding = new Date(this.onBoardingDate).setHours(0, 0, 0, 0);
        const offBoarding = new Date(offBoardingDate).setHours(0, 0, 0, 0);
        if (offBoarding < onBoarding) {
          return { offBoardingInvalid: true };
        }
        return null;
      };
    }
  }
}