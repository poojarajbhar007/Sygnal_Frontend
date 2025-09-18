import { Component, Inject, OnInit } from '@angular/core';
import { UntypedFormBuilder, UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { finalize } from 'rxjs/operators';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
@Component({
  selector: 'app-set-default-template',
  templateUrl: './set-default-template.component.html',
  styleUrls: ['./set-default-template.component.scss']
})
export class SetDefaultTemplateComponent implements OnInit {
  dialogRef: any;
  public clientTypeList: Number[] = [4, 1, 5, 2];
  public customBillingTemplateForm: UntypedFormGroup;
  public agedCareCustomBillingTemplateList: any;
  public ndisCustomBillingTemplateList: any;
  public iCareCustomBillingTemplateList: any;
  public otherCustomBillingTemplateList: any;
  private languageFileObject: any;


  constructor(public dialog: MatDialogRef<SetDefaultTemplateComponent>,
    private configs: Configuration,
    private formBuilder: UntypedFormBuilder,
    private blockUIService: UILoaderService,
    private _dataService: DataService,
    private notificationService: NotificationHandlerService,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.languageFileObject = this.configs.languageFileObject;
    this.dialogRef=dialog;
  }
  ngOnInit(): void {
    this.createForm();
    this.loadData();
    }

  createForm() {
    this.customBillingTemplateForm = new UntypedFormGroup({
      agedCareCustomBillingTemplateID: new UntypedFormControl(''),
      ndisCustomBillingTemplateID: new UntypedFormControl(''),
      iCareCustomBillingTemplateID: new UntypedFormControl(''),
      otherCustomBillingTemplateID: new UntypedFormControl('')
    })
  }


  loadData() {
    this.blockUIService.startBlockUILoader();
    const url = this.configs.companyConfigurationController + this.configs.getAllBillingTemplates;
    this._dataService.getAllByGet<any>(url)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            //Bind grid data
            if (!_.isEmpty(data.returnObject)) {
              this.bindFormData(data.returnObject);
            }
          }
          else {
            this.notificationService.error(data.messages[0].description);
          }
        }
      },
        error => () => {
          this.notificationService.error(null);
        });
  }

  save() {
    if (this.customBillingTemplateForm.valid) {
      this.blockUIService.startBlockUILoader();
      const model = this.customBillingTemplateForm.getRawValue();
      let customBillingTemplateDefault: Array<Number> = [];
      if(model.agedCareCustomBillingTemplateID!=''){
        customBillingTemplateDefault.push(model.agedCareCustomBillingTemplateID);
      }
      if(model.ndisCustomBillingTemplateID!='') {
        customBillingTemplateDefault.push(model.ndisCustomBillingTemplateID);
      }
      if(model.iCareCustomBillingTemplateID!=''){
        customBillingTemplateDefault.push(model.iCareCustomBillingTemplateID);
      }
      if(model.otherCustomBillingTemplateID!=''){
        customBillingTemplateDefault.push(model.otherCustomBillingTemplateID);
      }
      const url = this.configs.companyConfigurationController + this.configs.saveBillingTemplateDefault;
      this._dataService.add<any>(url, customBillingTemplateDefault)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              if (model.id > 0) {
                this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.Shared.ToastrMessages.Message.UpdateMessage, title: "" });
              } else {
                this.notificationService.sucess();
              }                  
        
              this.closeDialog();
            }
            else {
              this.notificationService.error(data.messages[0].description);
            }
          }
        },
          error => () => {
            this.notificationService.error(null);
          });
    }
    else {
      this.customBillingTemplateForm.markAllAsTouched();
    }
  }

  bindFormData(data: any) {
    this.agedCareCustomBillingTemplateList =data.filter((a)=> 
      {return a.clientTypeId==this.clientTypeList[0]}
    );
    let agedCareDefault= this.agedCareCustomBillingTemplateList.filter((a)=> 
      {return a.isDefault==true}
    );
    this.customBillingTemplateForm.get('agedCareCustomBillingTemplateID').patchValue(agedCareDefault.length>0?agedCareDefault[0].id:'');

    this.ndisCustomBillingTemplateList = data.filter((a)=> 
      {return a.clientTypeId==this.clientTypeList[1]}
    );
    let ndisDefault= this.ndisCustomBillingTemplateList.filter((a)=> 
      {return a.isDefault==true}
    );
    this.customBillingTemplateForm.get('ndisCustomBillingTemplateID').patchValue(ndisDefault.length>0?ndisDefault[0].id:'');

    this.iCareCustomBillingTemplateList =data.filter((a)=> 
      {return a.clientTypeId==this.clientTypeList[2]}
    );

    let iCareDefault= this.iCareCustomBillingTemplateList.filter((a)=> 
      {return a.isDefault==true}
    );
    this.customBillingTemplateForm.get('iCareCustomBillingTemplateID').patchValue(iCareDefault.length>0?iCareDefault[0].id:'');

    this.otherCustomBillingTemplateList = data.filter((a)=> 
      {return a.clientTypeId==this.clientTypeList[3]}
    );

    let otherDefault= this.otherCustomBillingTemplateList.filter((a)=> 
      {return a.isDefault==true}
    );
    this.customBillingTemplateForm.get('otherCustomBillingTemplateID').patchValue(otherDefault.length>0?otherDefault[0].id:'');
  }

  closeDialog() { this.dialogRef.close(true); }
}
