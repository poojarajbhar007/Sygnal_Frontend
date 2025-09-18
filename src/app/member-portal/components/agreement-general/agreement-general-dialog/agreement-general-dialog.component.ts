import { Component, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { AgreementHeaderGeneralDetails } from 'src/app/member-portal/agreement/agreement-manage/models/agreement-header-general-details.model';
import * as _ from 'underscore';

@Component({
  selector: 'app-agreement-general-dialog',
  templateUrl: './agreement-general-dialog.component.html',
  styleUrls: ['./agreement-general-dialog.component.scss']
})
export class AgreementGeneralDialogComponent implements OnInit {

  public generalDetailForm: UntypedFormGroup;
  private formControlNames = ['daysOfWeek', 'descrpitopn', 'numberOfStaff', 'anticipatedStartTime', 'legnthOfService', 'budgetedCost', 'comments'];
  public isNew: boolean = true;
  public currentDataItem: AgreementHeaderGeneralDetails;
  public daysOfWeek: Array<string> = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  
  constructor(public dialog: MatDialogRef<AgreementGeneralDialogComponent>) { }

  ngOnInit(): void {
    this.initializeFormControls();
  }

  private initializeFormControls() {
    this.generalDetailForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      this.generalDetailForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.generalDetailForm.patchValue(this.currentDataItem);
  }

  saveItem(){
    if(this.generalDetailForm.valid){
      this.currentDataItem = this.generalDetailForm.getRawValue(); 
       this.dialog.close(this.currentDataItem);
    }
    else{
      this.validateAllFormFields(this.generalDetailForm);
    }
  }

  validateAllFormFields(formGroup: UntypedFormGroup) {
    Object.keys(formGroup.controls).forEach(field => {
      const control = formGroup.get(field);
      if (control instanceof UntypedFormControl) {
        control.markAsTouched({ onlySelf: true });
      } else if (control instanceof UntypedFormGroup) {
        this.validateAllFormFields(control);
      }
    });
  }

}
