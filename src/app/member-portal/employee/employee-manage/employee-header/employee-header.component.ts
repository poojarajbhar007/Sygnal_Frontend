import { Component, OnInit, Input, Output, EventEmitter, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { Configuration } from 'src/shared/utilities/configuration';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { Constants } from 'src/shared/constants/constant';
import { ClientLoaderService } from 'src/shared/services/global/client-loader.service';
import moment from "moment";
import { CreateEmployeeComponent } from '../../create-employee/create-employee.component';
import { finalize } from 'rxjs/operators';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as en from "../../../../../assets/i18n/en.json";
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { ActivatedRoute } from '@angular/router';
import { GlobalSharedService } from 'src/shared/services/global/global-shared.service';
import { UntypedFormGroup, UntypedFormControl } from '@angular/forms';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { NgxPermissionsService } from 'ngx-permissions';
import { PermissionList } from 'src/shared/models/PermissionList.model';

@Component({
  selector: 'app-employee-header',
  templateUrl: './employee-header.component.html',
  styleUrls: ['./employee-header.component.scss']
})
export class EmployeeHeaderComponent implements OnInit, OnDestroy {

  @Input() employeeId: number;
  @Input() formHeaderId: number;
  @Input() formHeaderAnswersId: number;
  @Input() countryData: any[] = [];
  @Output() getClientTypeId: EventEmitter<number> = new EventEmitter();
  @Output() refreshRateList: EventEmitter<void> = new EventEmitter();
  @Output() getTeamMemberTypeId: EventEmitter<number> = new EventEmitter();

  public subsidiaries = [];
  public referenceDataList = {
    homeCareSubsidyRatesLevel: [],
    dementiaCognitionAndVeteransSupplement: [],
    eachdTopUpSupplement: [],
    oxygenAndEnternalFeedingSupplements: [],
    homeCareViabilitySupplement: [],
    ariaRates: []
  };
  public employeeData: any;
  public imageUrl: string = "../../../../assets/images/default-user.jpg";
  public isClientStatusChecked: boolean;
  public isLoginEnableChecked: boolean;
  public isLoading: boolean;
  public gender;
  public languageFileObject;
  public age: any;
  public today = moment(new Date()).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE).split('-')
  public currentYear = this.today[0];
  DaysRemaining="1 Day Remaining"; 
  teamMemberType="ADMIN";
  public teamMemberTypes = [];
  public isEmployeeEdited: boolean = false;
  public isOpened: boolean = false;
  public dateFormGroup: UntypedFormGroup;
  public maxDate;
  public params: any;
  public isFilterApplied: boolean = false;
  public genders = [];
  public isAllSubsidiaryPermission: boolean = false;
  public employmentType : [];

  constructor(
    private dialog: MatDialog,
    private configs: Configuration,
    private dataService: DataService,
    private notificationService: NotificationHandlerService,
    private clientLoaderService: ClientLoaderService,
    private route: ActivatedRoute,
    private globalSharedService: GlobalSharedService,
    public blockUIService: UILoaderService,
    private permissionsService: NgxPermissionsService
  ) {
    if (this.clientLoaderService.subsVar == undefined) {
      this.clientLoaderService.subsVar = this.clientLoaderService.
        invokeClientHeaderFunction.subscribe((name: string) => {
          this.getEmployeeHeaderDetails();
        });
    }
    this.languageFileObject = en;
  }

  ngOnInit(): void {
    this.isAllSubsidiaryPermission = this.permissionsService.getPermission(PermissionList.ViewEmployeeAllRecords) ? true : false;
    this.getEmployeeHeaderDetails();
    this.getReferenceData();
    this.globalSharedService.getEmployeeEdited().subscribe(val => {
      this.isEmployeeEdited = val.isEmployeeEdited;
      if(this.isEmployeeEdited == true){
          this.getEmployeeHeaderDetails();
      }
  })
  }

  ngOnDestroy(): void {
    this.isFilterApplied = false;
}
    
  public initializeFormGroup(){
    this.dateFormGroup = new UntypedFormGroup({
      workUtilizationStartFrom: new UntypedFormControl(new Date(this.employeeData.workUtilizationStartFrom)),
      workUtilizationEndFrom: new UntypedFormControl(new Date(this.employeeData.workUtilizationEndFrom))
    })
    let newDate = new Date(this.employeeData.workUtilizationStartFrom)
    this.maxDate = new Date(newDate.setMonth(newDate.getMonth() + 2))
  }

  public onChangeStartDate(event: Date){
    this.dateFormGroup.controls.workUtilizationEndFrom.patchValue(new Date(event.setDate(event.getDate() + 13)))
    this.maxDate = new Date(event.setMonth(event.getMonth() + 2))
  }

  public resetFilters(){
    this.dateFormGroup?.patchValue({
      workUtilizationStartFrom: null,
      workUtilizationEndFrom: null
    });
    this.getEmployeeHeaderDetails();
    this.isOpened = false;
  }

  public getEmployeeHeaderDetails() {
    this.blockUIService.startBlockUILoader();
    const url: string = this.configs.employeeController + this.configs.getEmployeeHeaderDetails;
    this.params = {
      "id": this.employeeId
    };
    if(this.dateFormGroup?.controls?.workUtilizationStartFrom?.value && this.dateFormGroup?.controls?.workUtilizationEndFrom?.value){
      this.params= {
        id: this.employeeId,
        shiftStartDate: moment(this.dateFormGroup?.controls?.workUtilizationStartFrom?.value).format('YYYY-MM-DDT00:00:00'),
        shiftEndDate: moment(this.dateFormGroup?.controls?.workUtilizationEndFrom?.value).format('YYYY-MM-DDT23:59:59')
      };
      this.isOpened = false;
      this.isFilterApplied = true;
    }
    else {
      this.isFilterApplied = false;
    }
    this.dataService.getAllByPost<any>(url, this.params)
    .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
      .subscribe(data => {
        if (data != null) {
          if (!data.isError) {
            this.employeeData = data.returnObject;
            this.initializeFormGroup();            
    
            if (this.employeeData.imageUrl != null) {
              this.imageUrl = this.employeeData.imageUrl;
            }
            this.isClientStatusChecked = this.employeeData.clientStatus;
            this.isLoginEnableChecked = this.employeeData.loginEnable;
            this.getClientTypeId.emit(this.employeeData.clientTypeId);
            this.gender = this.employeeData.gender;
            this.age = this.employeeData.dateOfBirth ? (parseInt(this.currentYear) - parseInt(moment(this.employeeData.dateOfBirth).format('YYYY'))) : null;
            this.teamMemberType = this.teamMemberTypes.find(sub => sub.value == this.employeeData.teamMemberTypeId)?.name;  
            this.getTeamMemberTypeId.emit(this.employeeData.teamMemberTypeId);
          }
          else {
            this.notificationService.error(null);
          }
        }
        else {
          this.notificationService.error(null);
        }
      })
  }

  getReferenceData(): void {
    var referenceData = this.route.snapshot.data['referenceData']['returnObject'];
    if (referenceData && referenceData !== null) {
      this.subsidiaries = this.isAllSubsidiaryPermission ? _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.SUBSIDIARIES }) as IReferenceData[], 'name') : _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'name');
      this.genders = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.GENDER }) as IReferenceData[]);
      this.teamMemberTypes = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.TEAM_MEMEBER_TYPES }) as IReferenceData[]);
      this.employmentType = _.sortBy(_.where(referenceData, { typeId: ReferenceDataTypes.EMPLOYEMENT_TYPES }) as IReferenceData[]);
    }
  }
  
  openDialogEditEmployee(id:number){
    const dialogRef = this.dialog.open(CreateEmployeeComponent, {
      data: {
        title: "Edit Team Member",
        employeeId: id,
        formHeaderId: this.formHeaderId,
        formHeaderAnswersId: this.formHeaderAnswersId,
        countryData: this.countryData,
        subsidiaries: this.subsidiaries,
        genders: this.genders,
        teamMemberType : this.teamMemberTypes,
        employmentType: this.employmentType
      },
      width: "48%",
      height: "100%",
      panelClass:'responsive-dialog',
      position: { right: "0", top: "0" },
    });

    dialogRef.afterClosed().toPromise().then((result) => {
      if (result === true) {
          this.refreshRateList.emit();
          this.getEmployeeHeaderDetails();
      }
    });
  }

  showConfirmationDialog(event, data) {    
    const dialogRef = this.dialog.open(ConfirmationDialogComponent, {
        data: {
            message: event.source.checked ? this.languageFileObject.default.Shared.ConfirmationPopupMessage.UpdateMessage  : this.languageFileObject.default.Shared.ConfirmationPopupMessage.DeactivateMessage,
            buttonOne: "Confirm",
            buttonTwo: "Cancel"
        },
    });

    dialogRef.afterClosed().toPromise().then((result) => {
        if (result === true) {
            this.toggleEmployeeStatus(data.isActive, data.id);
        }
        else {
          event.source.checked = !event.source.checked;
        }
    });
  }

  public toggleEmployeeStatus(status, id){
    this.blockUIService.startBlockUILoader();
    let params: any = {
      employeeId: id,
      status: !status
    }

    const actionUrl =
      this.configs.employeeController + 'UpdateEmployeeStatus';
      this.dataService
      .getAllByPost<any>(actionUrl, params)
      .pipe(finalize(() => (this.blockUIService.stopBlockUILoader())))
      .subscribe(
        (data) => {
          if (data != null) {
            if (!data.isError) {
              this.notificationService.sucess();    
              this.getEmployeeHeaderDetails();          
            }
          } else {
            this.notificationService.error(null);
          }
        },
        (error) => {
          this.notificationService.error(null);
        }
      );
  }

  public toggleWeekFilter(){
    this.isOpened = !this.isOpened;
  }

  public isEditAllowed() {
    return (this.permissionsService.getPermission('ManageTeamMember') && this.employeeData.teamMemberTypeId !== 4) ||
      (this.permissionsService.getPermission('ManageCorporateTeamMember') && this.employeeData.teamMemberTypeId === 4);
  }
}
