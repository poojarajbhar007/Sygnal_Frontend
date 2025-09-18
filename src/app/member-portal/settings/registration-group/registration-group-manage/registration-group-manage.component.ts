import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs/operators';
import { ClientExpenseCreateComponent } from 'src/app/member-portal/report/client-expense/client-expense-create/client-expense-create.component';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import * as en from "../../../../../assets/i18n/en.json";

@Component({
  selector: 'app-registration-group-manage',
  templateUrl: './registration-group-manage.component.html',
  styleUrls: ['./registration-group-manage.component.scss']
})
export class RegistrationGroupManageComponent implements OnInit {

  public registrationGroupForm: UntypedFormGroup;
  private formControlNames = ['name', 'supportCategoryId', 'isActive'];
  supportCategories: LookupDetails[];
  public registrationGroupId: number;
  currentRegistrationGroup: any = {};
  isEditView: boolean = false;
  public languageFile;

  constructor(private _dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private formHandlerService: FormHandlerService, 
    private _dialogRef: MatDialogRef<RegistrationGroupManageComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any) {
      this.languageFile = en;
     }

  ngOnInit(): void {
    this.registrationGroupId = this.data.registrationGroupId !== null ? this.data.registrationGroupId : 0;
    this.initializeFormControls();
    if (this.registrationGroupId && this.registrationGroupId > 0) {
      this.getRegistrationGroup();
    }
    this.getReferenceData();
  }

  private initializeFormControls() {

    this.registrationGroupForm = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      if (controlName == 'isActive')
        this.registrationGroupForm.addControl(controlName, new UntypedFormControl(true));
      else
        this.registrationGroupForm.addControl(controlName, new UntypedFormControl({value: '', disabled: false}, [Validators.required]));
    }, this);

    this.registrationGroupForm.get('supportCategoryId').patchValue(0);

    this.enableControlls(this.registrationGroupId && this.registrationGroupId > 0 ? false : true);
    
  }

  getReferenceData() {
    var referenceData = this.data.referenceData;
    if (referenceData && referenceData !== null) {
      var refSupportCategories = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUPPORT_CATEGORY }) as IReferenceData[], 'name');
      this.supportCategories = refSupportCategories;
    }
  }

  getRegistrationGroup() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.registrationGroupController + this.configService.getRegistrationGroup;
    const params: any = {
      "id": this.registrationGroupId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentRegistrationGroup = data.returnObject;
            this.registrationGroupForm.patchValue(this.currentRegistrationGroup);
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

  saveRegistrationGroup() {
    this.formHandlerService.formValidation(this.registrationGroupForm);
    if (this.registrationGroupForm.valid) {

      // Check for duplicate record
      const values = this.registrationGroupForm.getRawValue();
      const duplicateRecord = this.data.existingRecords.find(record => {
        return record.name === values.name && record.supportCategoryId !== values.supportCategoryId;
      });    
     
      if (duplicateRecord) {
        // Show validation for duplicate record
        this.notificationService.error(this.languageFile.App.Dashboard.Settings.RegistrationGroup.UniqueNameErrorMsg);
        return;
      }

      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.registrationGroupController;

      let formValues: any = this.registrationGroupForm.getRawValue();
      let registrationGroup: any = JSON.parse(JSON.stringify(this.currentRegistrationGroup));
      registrationGroup.name = formValues.name;
      registrationGroup.supportCategoryId = formValues.supportCategoryId;
      registrationGroup.isActive = formValues.isActive;
      var registrationId = this.registrationGroupId;

      this._dataService.getAllByPost<any>(actionUrl, registrationGroup)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentRegistrationGroup = data.returnObject;
              this.registrationGroupId = this.currentRegistrationGroup.id;
              this.registrationGroupForm.patchValue(this.currentRegistrationGroup);
              this.editView(false);
              this._dialogRef.close(true);
              if(registrationId === null){
                this.notificationService.sucess(null);
              }else{
                this.notificationService.sucess({customDisplayMsg: this.languageFile.Shared.ToastrMessages.Message.UpdateMessage, title: ""});                
              }              
            }
            else {
              this.notificationService.error(data.messages[0].description);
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
  }

  editView(setEditView: boolean) {
    this.isEditView = setEditView;
    this.enableControlls(setEditView);
  }

  enableControlls(isEnable: boolean) {
    isEnable ? this.registrationGroupForm.enable() : this.registrationGroupForm.disable();
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.editView(false);
    }
    else{
      this.router.navigate(['./dashboard/settings/registration-group']);
    }
  }  
 
}
