import { Component, Inject, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import * as _ from 'underscore';
import { UntypedFormBuilder, UntypedFormGroup, UntypedFormControl, Validators } from '@angular/forms';
import { ImageUploadRestrictions, TeamMemberTabIndex } from 'src/shared/constants/constant';
import moment from 'moment';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { finalize, debounceTime } from 'rxjs/operators';
import { EmployeeAddressPopupComponent } from './employee-address-popup/employee-address-popup.component';
import {formatCurrency} from '@angular/common';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { NgxPermissionsService } from 'ngx-permissions';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { RegX } from 'src/shared/utilities/regex.common';
import { ConfirmationDialogComponent } from "src/shared/components/confirmation-dialog/confirmation-dialog.component";
import { Subject } from 'rxjs';

@Component({
  selector: "app-create-employee",
  templateUrl: "./create-employee.component.html",
  styleUrls: ["./create-employee.component.scss"],
})
export class CreateEmployeeComponent implements OnInit {
  id: any;
  public tabIndex = 0;
  public clientDynamicForm: UntypedFormGroup;
  public subsidiaries = [];
  public imageUrl: string;
  public fileUrl: string;
  public imageRestrictions: string = ImageUploadRestrictions;
  public employeeGeneralInfoForm: UntypedFormGroup;
  public employeeWorkInfoForm: UntypedFormGroup;
  public genderStatuses = [];
  public teamMemberType = [];
  public employmentType = [];
  public payload: any = {};
  public isEdit: boolean = false;
  public employeeDetails: any = [];
  public countryData: any;
  public selectedAddress: any;
  public workLocationSuburbId: any;
  public isEmailEditable: boolean = false;
  public isFormSubmitted: boolean = false;
  public formHeaderId: number = 0;
  public maxDate = new Date();
  public formHeaderAnswersId: number = 0;
  private languageFileObject: any;
  public currencySubject = new Subject<any>();

  public defaultGenderStatus = {
    name: "-- Select Gender --",
    value: null,
  };

  public defaultTeamMemberTypes = {
    name: "-- Select Types --",
    value: null,
  };

  public defaultEmploymentStatus = {
    name: "-- Select Status --",
    value: null,
  };

  public defaultSubsidiary = {
    name: "-- Select Subsidiary --",
    value: null,
  };

  public defaultCountry = {
    name: "-- Select Country --",
    value: null,
  };
  namePattern = /^[a-zA-Z\s']+$/;
  constructor(private route: ActivatedRoute, private notificationService: NotificationHandlerService, private router: Router, private formBuilder: UntypedFormBuilder,
    private storageUser: StorageUserDetailsHandlerService, private blockUIService: UILoaderService, private dialog: MatDialog, private permissionsService: NgxPermissionsService,
    private configs: Configuration, private _dialogRef: MatDialogRef<CreateEmployeeComponent>, public _dataService: DataService, public config: Configuration, 
    private confirmationDialog: MatDialog, private storageService: StorageHandlerService, @Inject(MAT_DIALOG_DATA) public data: any) { 
      this.languageFileObject = configs.languageFileObject;
      this.teamMemberType = data.teamMemberType;
      this.employmentType = data.employmentType;
    }

  ngOnInit(): void {
    this.initializeFormControls();
    if (this.data.employeeId > 0) {
      this.formHeaderAnswersId = this.data.formHeaderAnswersId;
      this.isEdit = true;
    }
     this.loadGoogleAPIScript();

    this.isEmailEditable = this.permissionsService.getPermission(
      PermissionList.EditMemberLoggingEmail
    )
      ? true
      : false;
    this.ifEmailPermission();
    // this.maxDate.setDate(this.maxDate.getDate() - 1);
    if (this.data && this.data.countryData) {
      this.countryData = this.data.countryData;
    }
    if (this.data && this.data.subsidiaries) {
      this.subsidiaries = this.data.subsidiaries;
      this.genderStatuses = this.data.genders;
    }

    this.currencySubject.pipe(debounceTime(1500)).subscribe((val) => {
      this.setCurrencySymbol(val.value, val.formControl);
    });

    if (!this.permissionsService.getPermission('ManageCorporateTeamMember')) {
      this.teamMemberType = this.teamMemberType.filter(type => type.value !== '4');
    }
  }

  public initializeFormControls() {
    this.employeeGeneralInfoForm = new UntypedFormGroup({
      profilePicture: new UntypedFormControl(null),
      firstName: new UntypedFormControl(null, [Validators.required, Validators.maxLength(50),Validators.pattern(RegX.FName_LName_PATTERN)]),
      lastName: new UntypedFormControl(null, [Validators.required, Validators.maxLength(50),Validators.pattern(RegX.FName_LName_PATTERN)]),
      dob: new UntypedFormControl(null),
      email: new UntypedFormControl(null, [Validators.required, Validators.email, Validators.pattern(RegX.EMAIL_PATTERN)]),
      mobile: new UntypedFormControl(null, [Validators.pattern(/^[0-9]\d*$/), Validators.maxLength(10), Validators.minLength(10)]),
      genderStatus: new UntypedFormControl(null, [Validators.required]),
      subsidiary: new UntypedFormControl(null, [Validators.required]),
      address: new UntypedFormControl(null, [Validators.required]),
    });

    this.employeeWorkInfoForm = new UntypedFormGroup({
      workLocation: new UntypedFormControl(null, [Validators.required]),
      teamMemberType: new UntypedFormControl(null, [Validators.required]),
      employmentType: new UntypedFormControl(null, [Validators.required]),
      serviceStartDate: new UntypedFormControl(null, [Validators.required]),
      serviceEndDate: new UntypedFormControl(null),
      externalId: new UntypedFormControl(null),
      maxhrsAllowed: new UntypedFormControl(null),
      overTimeAllowed: new UntypedFormControl(false),
      isAusCitizen: new UntypedFormControl(false),
      country: new UntypedFormControl(null),
      sleepOverRate: new UntypedFormControl(null),
      weekendRate: new UntypedFormControl(null),
      publicHolidayRate: new UntypedFormControl(null),
      hourlyRate: new UntypedFormControl(null),
      visaValidFromDate: new UntypedFormControl(null),
      visaValidEndDate: new UntypedFormControl(null),
      document: new UntypedFormControl(null)
    })

    this.clientDynamicForm = new UntypedFormGroup({});
    this.formHeaderId = this.data?.formHeaderId ? this.data?.formHeaderId : 0; 
    if (this.data.employeeId > 0) {
      this.getEmployeeDetails();
    }
  }

  public getEmployeeDetails() {
    this.blockUIService.startBlockUILoader();
    const actionUrl = this.config.employeeController + this.config.getEmployee;
    let params: any = {
      id: this.data?.employeeId > 0 ? this.data.employeeId : 0,
    };
    this._dataService
      .getAllByGet<any>(actionUrl, params)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
          if (data != null) {
            this.blockUIService.stopBlockUILoader();
            if (!data.isError) {
              if (!_.isEmpty(data.returnObject)) {
                this.formHeaderId = data.returnObject.employeeFormHeaderId == null ? 0 : data.returnObject.employeeFormHeaderId;
                this.formHeaderAnswersId = data.returnObject?.formHeaderAnswersId;
                if(this.data.employeeId > 0) {
                  this.employeeDetails = data.returnObject;
                  this.setEmployeeDetails();
                }
              }
            }
          }
        },
        (error) => () => {
          console.log("error");
          this.notificationService.error(null);
        }
      );
  }

  public setEmployeeDetails() {
    let selectedSubsidiary = [];
    if (
      this.employeeDetails.assignedSubsidiaries &&
      this.employeeDetails.assignedSubsidiaries.length > 0
    ) {
      this.employeeDetails.assignedSubsidiaries.forEach((item) => {
        let index: any = this.subsidiaries.filter((elm) => elm.value == item);
        index && index?.length > 0 ? selectedSubsidiary.push(index[0]) : false;
        index = [];
      });
    }
    this.employeeGeneralInfoForm.patchValue({
      firstName: this.employeeDetails.firstName
        ? this.employeeDetails.firstName
        : null,
      lastName: this.employeeDetails.lastName
        ? this.employeeDetails.lastName
        : null,
      email: this.employeeDetails.email ? this.employeeDetails.email : null,
      mobile: this.employeeDetails.phoneNumber
        ? this.employeeDetails.phoneNumber
        : null,
        genderStatus: this.employeeDetails.genderId 
        ? this.employeeDetails.genderId.toString()
        : this.defaultGenderStatus.value,
      address: this.employeeDetails.address
        ? this.employeeDetails.address.trim()
        : null,
      subsidiary: selectedSubsidiary[0] ? selectedSubsidiary : null,
    });

    this.imageUrl = this.employeeDetails.imageUrl
      ? this.employeeDetails.imageUrl
      : null;
    this.fileUrl = this.employeeDetails.workFileUrl
      ? this.employeeDetails.workFileUrl
      : null;
    this.employeeDetails.dateOfBirth !== null
      ? this.employeeGeneralInfoForm.controls.dob.setValue(
          new Date(this.employeeDetails.dateOfBirth)
        )
      : this.employeeGeneralInfoForm.controls.dob.reset();

    this.employeeWorkInfoForm.patchValue({
      workLocation: this.employeeDetails?.workInfo?.workLocation,
      teamMemberType: this.employeeDetails?.workInfo?.teamMemberTypeId
        ? this.employeeDetails.workInfo.teamMemberTypeId.toString()
        : this.defaultTeamMemberTypes?.value,
      employmentType: this.employeeDetails?.workInfo?.employeeTypeId
        ? this.employeeDetails.workInfo.employeeTypeId.toString()
        : this.defaultEmploymentStatus?.value,
      overTimeAllowed: this.employeeDetails?.workInfo?.isOverTimeAllowed,
      maxhrsAllowed: this.employeeDetails?.workInfo?.maxWorkHour,
      sleepOverRate: this.employeeDetails?.workInfo?.sleepoverRate,
      weekendRate: this.employeeDetails?.workInfo?.weekendRate,
      hourlyRate: this.employeeDetails?.workInfo?.hourlyRate,
      publicHolidayRate: this.employeeDetails?.workInfo?.publicHolidayRate,
      isAusCitizen: this.employeeDetails?.isAussieCitizen,
      externalId: this.employeeDetails?.externalId,
      country: this.employeeDetails?.countryId
        ? this.employeeDetails.countryId.toString()
        : "13",
    });
    if (this.employeeDetails?.workInfo?.serviceStartDate != null) {
      this.employeeWorkInfoForm.controls.serviceStartDate.setValue(
        new Date(this.employeeDetails?.workInfo?.serviceStartDate)
      );
    }
    if (this.employeeDetails?.workInfo?.serviceEndDate != null) {
      this.employeeWorkInfoForm.controls.serviceEndDate.setValue(
        new Date(this.employeeDetails?.workInfo?.serviceEndDate)
      );
    }
    if (this.employeeDetails?.workInfo?.visaValidityFromDate != null) {
      this.employeeWorkInfoForm.controls.visaValidFromDate.setValue(
        new Date(this.employeeDetails?.workInfo?.visaValidityFromDate)
      );
    }
    if (this.employeeDetails?.workInfo?.visaValidityToDate != null) {
      this.employeeWorkInfoForm.controls.visaValidEndDate.setValue(
        new Date(this.employeeDetails?.workInfo?.visaValidityToDate)
      );
    }
    if (this.employeeDetails?.workInfo?.weekendRate) {
      this.setCurrencySymbol(
        this.employeeDetails.workInfo.weekendRate.toString(),
        "weekendRate"
      );
    }
    if (this.employeeDetails?.workInfo?.hourlyRate) {
      this.setCurrencySymbol(
        this.employeeDetails.workInfo.hourlyRate.toString(),
        "hourlyRate"
      );
    }
    if (this.employeeDetails?.workInfo?.publicHolidayRate) {
      this.setCurrencySymbol(
        this.employeeDetails.workInfo.publicHolidayRate.toString(),
        "publicHolidayRate"
      );
    }
    if (this.employeeDetails?.workInfo?.sleepoverRate) {
      this.setCurrencySymbol(
        this.employeeDetails.workInfo.sleepoverRate.toString(),
        "sleepOverRate"
      );
    }

    if (this.employeeDetails?.isAussieCitizen == true) {
      this.employeeWorkInfoForm.controls.visaValidFromDate.disable();
      this.employeeWorkInfoForm.controls.visaValidEndDate.disable();
    }

    if ((this.employeeDetails.workInfo.teamMemberTypeId == 2 || this.employeeDetails.workInfo.teamMemberTypeId == 3) && this.employeeDetails.hasShift) {
      this.teamMemberType = this.teamMemberType.filter(type => type.value !== '4');
    }    
  }

  public toggleAddressForm() {
    const dialogRef = this.dialog.open(EmployeeAddressPopupComponent, {
      data: "General",
      width: "48%",
      height: "100%",
      panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
      position: { right: "0", top: "0" },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && result.title == "General") {
        this.selectedAddress = result.data;
        this.employeeGeneralInfoForm.controls.address.setValue(
          this.selectedAddress
        );
      }
    });
  }

  public toggleAddressFormForWorkLocation() {
    const dialogRef = this.dialog.open(EmployeeAddressPopupComponent, {
      data: "Work",
      width: "48%",
      height: "100%",
      panelClass: ["custom-dialog-wrapper", "responsive-dialog"],
      position: { right: "0", top: "0" },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result && result.title == "Work") {
        this.selectedAddress = result.data;
        this.employeeWorkInfoForm.controls.workLocation.setValue(
          this.selectedAddress
        );
        this.workLocationSuburbId = result.suburbId;
      }
    });
  }

  public clearEmployeeGeneralForm() {
    this.employeeGeneralInfoForm.reset();
  }

  public clearEmployeeWorkForm() {
    this.employeeWorkInfoForm.reset();
  }

  public goForward(stepper, isSave: boolean = false) {
    this.tabIndex = stepper.selectedIndex;
    if (
      this.tabIndex == TeamMemberTabIndex.WorkInfo ||
      stepper === TeamMemberTabIndex.WorkInfo
    ) {
      if (this.employeeGeneralInfoForm.controls.genderStatus.value <= 0) {
        this.employeeGeneralInfoForm.controls.genderStatus.setErrors({
          required: true,
        });
      }
      if (
        this.employeeGeneralInfoForm.controls?.subsidiary?.value?.length <= 0 ||
        !this.employeeGeneralInfoForm.controls?.subsidiary?.value
      ) {
        this.employeeGeneralInfoForm.controls.subsidiary.setErrors({
          required: true,
        });
      }
      this.employeeGeneralInfoForm.controls.firstName.markAsTouched();
      this.employeeGeneralInfoForm.controls.lastName.markAsTouched();
      this.employeeGeneralInfoForm.controls.dob.markAsTouched();
      this.employeeGeneralInfoForm.controls.email.markAsTouched();
      this.employeeGeneralInfoForm.controls.mobile.markAsTouched();
      this.employeeGeneralInfoForm.controls.genderStatus.markAsTouched();
      this.employeeGeneralInfoForm.controls.subsidiary.markAsTouched();
      this.employeeGeneralInfoForm.controls.address.markAsTouched();
      if (!this.employeeGeneralInfoForm.valid && !isSave) {
        this.notificationService.error("Invalid General form values");
      }
    } else if (
      this.tabIndex == TeamMemberTabIndex.Other ||
      stepper === TeamMemberTabIndex.Other
    ) {
      if (this.employeeWorkInfoForm.controls.teamMemberType.value <= 0) {
        this.employeeWorkInfoForm.controls.teamMemberType.setErrors({
          required: true,
        });
      }
      if (this.employeeWorkInfoForm.controls.employmentType.value <= 0) {
        this.employeeWorkInfoForm.controls.employmentType.setErrors({
          required: true,
        });
      }
      this.employeeWorkInfoForm.controls.workLocation.markAsTouched();
      this.employeeWorkInfoForm.controls.teamMemberType.markAsTouched();
      this.employeeWorkInfoForm.controls.employmentType.markAsTouched();
      this.employeeWorkInfoForm.controls.serviceStartDate.markAsTouched();
      this.employeeWorkInfoForm.controls.country.markAsTouched();
      this.employeeWorkInfoForm.controls.visaValidFromDate.markAsTouched();
      this.employeeWorkInfoForm.controls.visaValidEndDate.markAsTouched();
      if (!this.employeeWorkInfoForm.valid && !isSave) {
        this.notificationService.error("Invalid Work Info form values");
      }
    }
    if (isSave) {
      this.isFormSubmitted = true;
      //Payload for Create or Update Client
      this.preparePayload();
      if (
        this.employeeGeneralInfoForm.valid &&
        this.employeeWorkInfoForm.valid &&
        this.clientDynamicForm.valid
      ) {
        this.changeEmailSaveHandler();
      } else {
        if (!this.clientDynamicForm.valid) {
          this.notificationService.error("Please fill fields marked with *");
        } else {
          this.notificationService.error("Invalid form values");
        }
      }
    }
    stepper.next();
  }

  public preparePayload() {
    this.payload.workInfo = {};
    this.payload.countryId = null;
    if (this.employeeGeneralInfoForm.controls.profilePicture.value) {
      this.payload.fileDetail =
        this.employeeGeneralInfoForm.controls.profilePicture.value;
    }
    this.payload.firstName =
      this.employeeGeneralInfoForm.controls.firstName.value;
    this.payload.lastName =
      this.employeeGeneralInfoForm.controls.lastName.value;
    this.payload.dateOfBirth = this.employeeGeneralInfoForm.controls.dob.value
      ? moment(this.employeeGeneralInfoForm.controls.dob.value)
          .utcOffset(0, true)
          .format()
      : null;
    this.payload.phoneNumber =
      this.employeeGeneralInfoForm.controls.mobile.value;
    this.payload.email = this.employeeGeneralInfoForm.controls.email.value;
    this.payload.address = this.employeeGeneralInfoForm.controls.address.value;
    this.payload.genderId = this.employeeGeneralInfoForm.controls.genderStatus
      .value
      ? parseInt(this.employeeGeneralInfoForm.controls.genderStatus.value)
      : null;
      this.payload.assignedSubsidiaries = [];
      this.payload.userId = this.employeeDetails.userId;
    if (this.data.employeeId > 0) {
      this.payload.genderId = this.employeeGeneralInfoForm.controls.genderStatus
        .value
        ? parseInt(this.employeeGeneralInfoForm.controls.genderStatus.value)
        : this.employeeDetails?.genderId;
      this.employeeGeneralInfoForm.controls.subsidiary.value[0]
        ? this.employeeGeneralInfoForm.controls.subsidiary.value.forEach(
            (item) => {
              this.payload.assignedSubsidiaries.push(parseInt(item?.value));
            }
          )
        : this.employeeDetails?.assignedSubsidiaries;
    } else {
      this.payload.genderId = this.employeeGeneralInfoForm.controls.genderStatus
        .value
        ? parseInt(this.employeeGeneralInfoForm.controls.genderStatus.value)
        : null;
      this.employeeGeneralInfoForm.controls.subsidiary.value[0]
        ? this.employeeGeneralInfoForm.controls.subsidiary.value.forEach(
            (item) => {
              this.payload.assignedSubsidiaries.push(parseInt(item?.value));
            }
          )
        : [];
    }

    if (this.employeeWorkInfoForm.controls.document.value) {
      this.payload.workInfo.workFile =
        this.employeeWorkInfoForm.controls.document.value;
    }
    if (this.workLocationSuburbId) {
      this.payload.workInfo.workLocationSuburbId = this.workLocationSuburbId;
    }
    this.payload.externalId =
      this.employeeWorkInfoForm.controls.externalId.value;
    this.payload.isAussieCitizen =
      this.employeeWorkInfoForm.controls.isAusCitizen.value;
    this.payload.workInfo.workLocation =
      this.employeeWorkInfoForm.controls.workLocation.value;
    this.payload.workInfo.hourlyRate = this.employeeWorkInfoForm.controls
      .hourlyRate.value
      ? Number(
          this.employeeWorkInfoForm.controls.hourlyRate.value.replaceAll(
            "$",
            ""
          )
        )
      : this.employeeWorkInfoForm.controls.hourlyRate.value;
    this.payload.workInfo.publicHolidayRate = this.employeeWorkInfoForm.controls
      .publicHolidayRate.value
      ? Number(
          this.employeeWorkInfoForm.controls.publicHolidayRate.value.replaceAll(
            "$",
            ""
          )
        )
      : this.employeeWorkInfoForm.controls.publicHolidayRate.value;
    this.payload.workInfo.weekendRate = this.employeeWorkInfoForm.controls
      .weekendRate.value
      ? Number(
          this.employeeWorkInfoForm.controls.weekendRate.value.replaceAll(
            "$",
            ""
          )
        )
      : this.employeeWorkInfoForm.controls.weekendRate.value;
    this.payload.workInfo.sleepoverRate = this.employeeWorkInfoForm.controls
      .sleepOverRate.value
      ? Number(
          this.employeeWorkInfoForm.controls.sleepOverRate.value.replaceAll(
            "$",
            ""
          )
        )
      : this.employeeWorkInfoForm.controls.sleepOverRate.value;
    this.payload.workInfo.serviceStartDate = this.employeeWorkInfoForm.controls
      .serviceStartDate.value
      ? moment(this.employeeWorkInfoForm.controls.serviceStartDate.value)
          .utcOffset(0, true)
          .format()
      : null;
    this.payload.workInfo.serviceEndDate = this.employeeWorkInfoForm.controls
      .serviceEndDate.value
      ? moment(this.employeeWorkInfoForm.controls.serviceEndDate.value)
          .utcOffset(0, true)
          .format()
      : null;
    this.payload.workInfo.visaValidityFromDate = this.employeeWorkInfoForm
      .controls.visaValidFromDate.value
      ? moment(this.employeeWorkInfoForm.controls.visaValidFromDate.value)
          .utcOffset(0, true)
          .format()
      : null;
    this.payload.workInfo.visaValidityToDate = this.employeeWorkInfoForm
      .controls.visaValidEndDate.value
      ? moment(this.employeeWorkInfoForm.controls.visaValidEndDate.value)
          .utcOffset(0, true)
          .format()
      : null;
    this.payload.workInfo.isOverTimeAllowed =
      this.employeeWorkInfoForm.controls.overTimeAllowed.value;
    this.payload.workInfo.maxWorkHour =
      this.employeeWorkInfoForm.controls.maxhrsAllowed.value;
    if (this.data.employeeId > 0) {
      this.payload.workInfo.teamMemberTypeId = this.employeeWorkInfoForm
        .controls.teamMemberType.value
        ? parseInt(this.employeeWorkInfoForm.controls.teamMemberType.value)
        : this.employeeDetails?.workInfo?.teamMemberTypeId;
      this.payload.workInfo.employeeTypeId = this.employeeWorkInfoForm.controls
        .employmentType.value
        ? parseInt(this.employeeWorkInfoForm.controls.employmentType.value)
        : this.employeeDetails?.workInfo?.employeeTypeId;
      if (this.employeeWorkInfoForm.controls.isAusCitizen.value) {
        this.payload.countryId = 13;
      }
      if (!this.employeeWorkInfoForm.controls.isAusCitizen.value) {
        this.payload.countryId = this.employeeWorkInfoForm.controls.country
          .value
          ? parseInt(this.employeeWorkInfoForm.controls.country.value)
          : this.employeeDetails?.countryId;
      }
    } else if (!this.data.employeeId) {
      this.payload.workInfo.teamMemberTypeId = this.employeeWorkInfoForm
        .controls.teamMemberType.value
        ? parseInt(this.employeeWorkInfoForm.controls.teamMemberType.value)
        : null;
      this.payload.workInfo.employeeTypeId = this.employeeWorkInfoForm.controls
        .employmentType.value
        ? parseInt(this.employeeWorkInfoForm.controls.employmentType.value)
        : null;
      if (this.employeeWorkInfoForm.controls.isAusCitizen.value) {
        this.payload.countryId = 13;
      }
      if (!this.employeeWorkInfoForm.controls.isAusCitizen.value) {
        this.payload.countryId = this.employeeWorkInfoForm.controls.country
          .value
          ? parseInt(this.employeeWorkInfoForm.controls.country.value)
          : null;
      }
    }
    let dynamicFormData = this.prepareDynamicFormData();
    this.payload = {
      ...this.payload,
      ...dynamicFormData,
    };
  }

  public saveEmployeeDetails() {
    this.blockUIService.startBlockUILoader();
    const url = this.config.employeeController;

    this._dataService
      .add<any>(url, this.payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            this.blockUIService.stopBlockUILoader();
            if (!data.isError) {
              this.notificationService.sucess();
              if (
                !_.isEmpty(data.returnObject) &&
                data.returnObject.id != undefined &&
                data.returnObject.id > 0
              ) {
                this.router.navigate([
                  "./dashboard/employee/manage",
                  { id: data.returnObject.id },
                ]);
                this._dialogRef.close();
              }
            } else {
              data?.messages[0]?.description
                ? this.notificationService.error(data?.messages[0]?.description)
                : this.notificationService.error(null);
            }
          }
        },
        (error) => () => {
          console.log("error");
          this.notificationService.error(null);
        }
      );
  }

  public prepareDynamicFormData() {
    const obj = this.clientDynamicForm.getRawValue();
    const dynamicFormData = obj;
    if(dynamicFormData) {
      dynamicFormData?.formHeaderSection?.forEach((section) => {
        section.formHeaderViewSectionComponent.forEach((component) => {
          component.branchingSectionComponents = [];
        });
      });
    }
    var saveDataObj = {};
    saveDataObj = dynamicFormData;

    saveDataObj['formHeaderAnswersId'] = this.formHeaderAnswersId;
    saveDataObj['formHeaderView'] = {};
    saveDataObj['formHeaderView']['id'] = saveDataObj['id'] ? saveDataObj['id'] : 0;
    saveDataObj['formHeaderView']['formHeaderId'] = saveDataObj['formHeaderId'];
    saveDataObj['formHeaderView']['formHeaderSection'] = saveDataObj['formHeaderSection'];
    let userAttributes: any = [];
    let userAttribute: any = {};
    saveDataObj["daysOfWeek"] = saveDataObj["daysOfWeek"]
      ? saveDataObj["daysOfWeek"].toString()
      : "";
    if (this.data.employeeId > 0) {
      saveDataObj["id"] = this.data.employeeId;
      userAttribute.userId = this.employeeDetails.userId;
    }
    userAttributes.push(userAttribute);
    return saveDataObj;
  }

  public uploadFile(event) {
    const files: FileList = event.target.files;

    if (files.length > 0) this.readFile(files[0]);

    // Clear the input
    event.target.value = null;
  }

  public uploadDocFile(event) {
    const files: FileList = event.target.files;

    if (files.length > 0) this.readDocFile(files[0]);

    // Clear the input
    event.target.value = null;
  }

  public readDocFile(file) {
    var readerUrl = new FileReader();

    readerUrl.onload = function (e) {
      this.fileUrl = e.target.result;
    }.bind(this);

    readerUrl.readAsDataURL(file);

    var fileData = new Blob([file]);

    var reader = new FileReader();

    reader.readAsArrayBuffer(fileData);
    reader.onload = function (e) {
      var binary = "";
      var bytes = new Uint8Array(<ArrayBuffer>reader.result);
      var length = bytes.byteLength;
      for (var i = 0; i < length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const fileDetail: any = {
        file: btoa(binary),
        originalFileName: file.name,
        fileExtension: file.name.substring(
          file.name.lastIndexOf(".") + 1,
          file.name.length
        ),
        fileSize: file.size,
        fileName: file.name,
        fileType: file.type,
      };
      this.employeeWorkInfoForm.controls.document.setValue(fileDetail);
    }.bind(this);
  }

  public readFile(file) {
    var readerUrl = new FileReader();

    readerUrl.onload = function (e) {
      this.imageUrl = e.target.result;
    }.bind(this);

    readerUrl.readAsDataURL(file);

    var fileData = new Blob([file]);

    var reader = new FileReader();

    reader.readAsArrayBuffer(fileData);
    reader.onload = function (e) {
      var binary = "";
      var bytes = new Uint8Array(<ArrayBuffer>reader.result);
      var length = bytes.byteLength;
      for (var i = 0; i < length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const fileDetail: any = {
        file: btoa(binary),
        originalFileName: file.name,
        fileExtension: file.name.substring(
          file.name.lastIndexOf(".") + 1,
          file.name.length
        ),
        fileSize: file.size,
        fileName: file.name,
        fileType: file.type,
      };
      this.employeeGeneralInfoForm.controls.profilePicture.setValue(fileDetail);
    }.bind(this);
  }

  public countryChange(event) {
    if(event.value) {
      this.employeeWorkInfoForm.controls.visaValidFromDate.setValidators(Validators.required);
      this.employeeWorkInfoForm.controls.visaValidEndDate.setValidators(Validators.required);
    } else {
      this.employeeWorkInfoForm.controls.visaValidFromDate.clearValidators();
      this.employeeWorkInfoForm.controls.visaValidEndDate.clearValidators();
    }
    this.employeeWorkInfoForm.controls.visaValidFromDate.updateValueAndValidity();
    this.employeeWorkInfoForm.controls.visaValidEndDate.updateValueAndValidity();

    if (event.value == 13) {
      event.checked = event.value;
      this.isAusCitizenToggle(event);
    }
  }

  public overTimeToggle(event) {
    this.employeeWorkInfoForm.controls.overTimeAllowed.setValue(event.checked);
  }

  public isAusCitizenToggle(event) {
    this.employeeWorkInfoForm.controls.isAusCitizen.setValue(event.checked);
    if (event.checked) {
      this.employeeWorkInfoForm.controls.isAusCitizen.setValue(true);
      this.employeeWorkInfoForm.controls.visaValidFromDate.setValue(null);
      this.employeeWorkInfoForm.controls.visaValidEndDate.setValue(null);
      this.employeeWorkInfoForm.controls.visaValidFromDate.disable();
      this.employeeWorkInfoForm.controls.visaValidEndDate.disable();
      this.employeeWorkInfoForm.controls.country.setValue("13");
      this.employeeWorkInfoForm.controls.document.disable();
    } else {
      this.employeeWorkInfoForm.controls.isAusCitizen.setValue(false);
      this.employeeWorkInfoForm.controls.document.enable();
      if (this.defaultCountry.value == 13) {
        this.defaultCountry = {
          name: "-- Select Country --",
          value: 0,
        };
      }
      this.employeeWorkInfoForm.controls.country.setValue(
        this.defaultCountry.value
      );
      this.employeeWorkInfoForm.controls.visaValidFromDate.enable();
      this.employeeWorkInfoForm.controls.visaValidEndDate.enable();
    }
  }

  public updateEmployeeDetail() {
    this.blockUIService.startBlockUILoader();
    const url = this.config.employeeController;

    this._dataService
      .put<any>(url, this.payload)
      .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(
        (data) => {
          if (data != null) {
            this.blockUIService.stopBlockUILoader();
            if (!data.isError) {
              let displayContent = {
                customDisplayMsg: "Successfully updated",
                title: "Success",
              };
              this.notificationService.sucess(displayContent);
              if (
                !_.isEmpty(data.returnObject) &&
                data.returnObject.id != undefined &&
                data.returnObject.id > 0
              ) {
                this._dialogRef.close(true);
              }
            } else {
              data?.messages[0]?.description
                ? this.notificationService.error(data?.messages[0]?.description)
                : this.notificationService.error(null);
            }
          }
        },
        (error) => () => {
          console.log("error");
          this.notificationService.error(null);
        }
      );
  }

  public updateEmployeeDetails(step) {
    if (
      this.employeeGeneralInfoForm.valid &&
      this.employeeWorkInfoForm.valid &&
      this.clientDynamicForm.valid
    ) {
      this.preparePayload();
      this.changeEmailSaveHandler();
    } else {
      this.goForward(step, false);
    }
  }

  onInput(value: string, formControl: string) {
    this.currencySubject.next({value: value, formControl: formControl});
  }

  setCurrencySymbol(value: string, formControl: string) {
    const check = value.indexOf('.');
    if(check > -1 && !value[check + 1] && !value[check + 2]) {
      value = value + '00';
    }
    if (value) {
      let integerRegex = "^[0-9]+(\.[0-9]+)?$";
      let finalValue;
      let valueWithoutCurrency = value.replaceAll("$", "");
      let valueWithoutComma = valueWithoutCurrency.replaceAll(",", "");
      if (valueWithoutComma.match(integerRegex) !== null) {
        finalValue =
          valueWithoutComma.replaceAll(",", "").length > 9
            ? finalValue = null
            : formatCurrency(
                +Number(valueWithoutComma),
                "en-US",
                "$",
                "AUD",
                "1.2"
              );
      } else {
        finalValue = null;
      }
      finalValue = finalValue ? finalValue.replaceAll(",", "") : null;
      if (formControl === "hourlyRate") {
        this.employeeWorkInfoForm.controls.hourlyRate.setValue(finalValue);
      }
      if (formControl === "sleepOverRate") {
        this.employeeWorkInfoForm.controls.sleepOverRate.setValue(finalValue);
      }
      if (formControl === "publicHolidayRate") {
        this.employeeWorkInfoForm.controls.publicHolidayRate.setValue(finalValue);
      }
      if (formControl === "weekendRate") {
        this.employeeWorkInfoForm.controls.weekendRate.setValue(finalValue);
      }
    }
  }

  public ifEmailPermission() {
    if (this.data.employeeId > 0 && !this.isEmailEditable) {
      this.employeeGeneralInfoForm.get("email").disable();
    }
  }

  public numberOnly(event) {
    const charCode = event.which ? event.which : event.keyCode;
    if (charCode > 31 && (charCode < 48 || charCode > 57)) {
      return false;
    }
    return true;
  }

  loadGoogleAPIScript() {
    const script = document.createElement("script");
    script.src =
      this.configs.googleBaseAPI +
      this.storageService.getLocalStorage("googleAPIKey") +
      "&libraries=places&language=en";
    document.head.append(script);
  }

  public isFormValid() {
    if (
      this.employeeGeneralInfoForm.valid &&
      this.employeeWorkInfoForm?.valid &&
      this.clientDynamicForm?.valid
    ) {
      return true;
    } else {
      return false;
    }
  }

  changeEmailSaveHandler() {
    let newEmail = this.employeeGeneralInfoForm.get("email").value;

    if (this.data.employeeId > 0 && this.employeeDetails.email !== newEmail) {
      const modelObject = {
        message:
          this.languageFileObject.default.App.Dashboard.User
            .ChangeEmailConfirmationMessage,
        buttonOne: this.languageFileObject.default.App.Dashboard.User.Yes,
        buttonTwo: this.languageFileObject.default.App.Dashboard.User.No,
      };

      const dialogRef = this.confirmationDialog.open(
        ConfirmationDialogComponent,
        {
          data: modelObject,
          disableClose: true,
          width: "330px",
          panelClass: "hcc-cd",
        }
      );
      dialogRef
        .afterClosed()
        .toPromise()
        .then((res) => {
          if (res) {
            this.updateEmployeeDetail();
          }
        });
    } else {
      this.data.employeeId > 0
        ? this.updateEmployeeDetail()
        : this.saveEmployeeDetails();
    }
  }
}
