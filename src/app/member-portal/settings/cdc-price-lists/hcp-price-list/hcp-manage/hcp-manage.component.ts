import * as _ from 'underscore';
import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { DataService } from 'src/shared/services/global/data.service';
import { FormHandlerService } from 'src/shared/services/global/form-handler.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { finalize } from 'rxjs/operators';
import { LookupDetails } from 'src/shared/models/lookup-model-general';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { CustomValidators } from 'src/shared/services/validators/custom-validators';

@Component({
  selector: 'app-hcp-manage',
  templateUrl: './hcp-manage.component.html',
  styleUrls: ['./hcp-manage.component.scss']
})
export class HcpManageComponent implements OnInit {

  @Output() showHcpManageView = new EventEmitter<boolean>();
  @Input('hcpHeaderId') hcpHeaderId: number;
  isEditView: boolean = false;
  currentHcpHeader: any = {};
  frequencies: LookupDetails[];
  public suburbs: LookupDetails[] = [];
  public postcodes: LookupDetails[] = [];

  hcpFormGroup: UntypedFormGroup;
  private formControlNames = ['name', 'address1', 'address2', 'postCode', 'suburb', 'privacyOfficerName', 'complainsOfficerName', 'contactFirstName', 'contactLastName', 'abn', 'mobile', 'frequencyId', 'aditionalRequirements'];

  constructor(private _dataService: DataService,
    private route: ActivatedRoute,
    private router: Router,
    private configService: Configuration,
    private notificationService: NotificationHandlerService,
    private blockUIService: UILoaderService,
    private formHandlerService: FormHandlerService) { }

  ngOnInit(): void {
    this.initializeFormControls();
    this.getReferenceData();
    if (this.hcpHeaderId && this.hcpHeaderId > 0)
      this.getHcpHeader();
  }

  private initializeFormControls() {
    this.hcpFormGroup = new UntypedFormGroup({});

    _.each(this.formControlNames, function (controlName, i) {
      if (controlName == 'postCode')
        this.hcpFormGroup.addControl(controlName, new UntypedFormControl(null, [Validators.required, CustomValidators.autocompleteRequireValidator]));
      else if (controlName == 'suburb')
        this.hcpFormGroup.addControl(controlName, new UntypedFormControl(null, [Validators.required, CustomValidators.autocompleteRequireValidator]));
      else
        this.hcpFormGroup.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
    }, this);

    this.hcpFormGroup.controls['postCode'].valueChanges
      .subscribe(keyword => {

        this.autocomplete(keyword == null ? '' : (typeof keyword === 'object' ? keyword.name : keyword), "GetPostcodes");
      });

    this.hcpFormGroup.controls['suburb'].valueChanges
      .subscribe(keyword => {
        this.autocomplete(keyword == null ? '' : (typeof keyword === 'object' ? keyword.name : keyword), "GetSuburbs");
      });

    this.enableControlls(this.hcpHeaderId ? false : true);
  }

  getReferenceData() {
    var cdcReferenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (cdcReferenceData && cdcReferenceData !== null) {

      var refDataFrequencies = _.sortBy(_.where(cdcReferenceData, { typeId: ReferenceDataTypes.FREQUENCY }) as IReferenceData[], 'name');
      this.frequencies = refDataFrequencies;

    }
  }

  getHcpHeader() {
    this.blockUIService.startBlockUILoader();

    const actionUrl = this.configService.hcpController + this.configService.getHcpHeader;
    const params: any = {
      "id": this.hcpHeaderId
    };

    this._dataService.getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.currentHcpHeader = data.returnObject;
            this.hcpFormGroup.patchValue(this.currentHcpHeader);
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

  saveHcpHeader() {
    this.formHandlerService.formValidation(this.hcpFormGroup);
    if (this.hcpFormGroup.valid) {
      this.blockUIService.startBlockUILoader();

      const actionUrl = this.configService.hcpController;

      let formValues: any = this.hcpFormGroup.getRawValue();
      let hcpHeader: any = JSON.parse(JSON.stringify(this.currentHcpHeader));
      hcpHeader.name = formValues.name;
      hcpHeader.address1 = formValues.address1;
      hcpHeader.address2 = formValues.address2;
      hcpHeader.postCodeId = formValues.postCode.value;
      hcpHeader.suburbId = formValues.postCode.value;
      hcpHeader.privacyOfficerName = formValues.privacyOfficerName;
      hcpHeader.complainsOfficerName = formValues.complainsOfficerName;
      hcpHeader.contactFirstName = formValues.contactFirstName;
      hcpHeader.contactLastName = formValues.contactLastName;
      hcpHeader.abn = formValues.abn;
      hcpHeader.mobile = formValues.mobile;
      hcpHeader.frequencyId = formValues.frequencyId;
      hcpHeader.aditionalRequirements = formValues.aditionalRequirements;
      hcpHeader.postCode = null;
      hcpHeader.suburb = null;

      this._dataService.getAllByPost<any>(actionUrl, hcpHeader)
        .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
        .subscribe(data => {
          if (data != null) {
            if (!data.isError) {
              this.currentHcpHeader = data.returnObject;
              this.hcpHeaderId = this.currentHcpHeader.id;
              this.hcpFormGroup.patchValue(this.currentHcpHeader);
              this.editView(false);

              this.notificationService.sucess(null);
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

  private autocomplete(keyword: string, urlSegment: string) {

    const url: string = this.configService.locationController + urlSegment;
    var params: any = {
      "SearchKeyword": keyword
    };

    this._dataService
      .getAllByGet<any>(url, params)
      .subscribe(data => {
        if (data != null && !_.isEmpty(data.returnObject)) {
          if (urlSegment == 'GetPostcodes') {
            this.postcodes = data.returnObject;
          }
          else {
            this.suburbs = data.returnObject;
          }
        }
      },
        error => () => {
          this.notificationService.error(null);
        });

  }

  postcodeSelectionChange(data: any, formGroup: UntypedFormGroup) {
    this.suburbs = [];

    this.suburbs.push({ value: data?.associatedLocationDetails.suburbId, name: data?.associatedLocationDetails.suburbName });

    formGroup.get('suburb').patchValue({ value: data?.associatedLocationDetails.suburbId, name: data?.associatedLocationDetails.suburbName });
  }

  displayFn(value: any) {
    return value && typeof value === 'object' ? value.name : value;
  }

  editView(setEditView: boolean) {
    this.isEditView = setEditView;
    this.enableControlls(setEditView);
  }

  enableControlls(isEnable: boolean) {

    isEnable ? this.hcpFormGroup.enable() : this.hcpFormGroup.disable();
  }

  navigateToPreviousStage() {
    if (this.isEditView) {
      this.editView(false);
    }
    else
      this.showHcpManageView.emit(false);
  }

}
