import { Component, EventEmitter, Input, OnInit, Output, SimpleChanges, ViewChild, ElementRef, OnDestroy } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { MultiSelectComponent } from '@progress/kendo-angular-dropdowns';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { Constants, GlobalFilters, ImageUploadRestrictions } from 'src/shared/constants/constant';
import { IReferenceData, ReferenceDataTypes } from 'src/shared/models/reference-data.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { CustomValidators } from 'src/shared/services/validators/custom-validators';
import { Configuration } from 'src/shared/utilities/configuration';
import * as _ from 'underscore';
import { LookupDetails } from '../../../../../shared/models/lookup-model-general';
import { PermissionList } from '../../../../../shared/models/PermissionList.model';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { Employee } from '../models/employee';
import { EmployeeDynamicStatusChangeDialogComponent } from './employee-dynamic-status-change-dialog/employee-dynamic-status-change-dialog.component';
import { EmployeeQrCodeDialogComponent } from './employee-qr-code-dialog/employee-qr-code-dialog.component';
import { AddressSearchDialogComponent } from 'src/app/member-portal/components/11-address/address-search-dialog/address-search-dialog.component';
import { EditEmployeeComponent } from './edit-employee/edit-employee.component';
import { StorageHandlerService } from 'src/shared/services/global/storagehandler.service';
import { CreateEmployeeComponent } from '../../create-employee/create-employee.component';
import { State } from '@progress/kendo-data-query';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import moment from 'moment';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { Subject, Subscription } from "rxjs";

@Component({
    selector: 'app-overview',
    templateUrl: './overview.component.html',
    styleUrls: ['./overview.component.scss']
})
export class OverviewComponent implements OnInit, OnDestroy {
    filterFormGroup: UntypedFormGroup;
    isOpened: boolean;
    @Input('formData') currentEmployee: Employee;
    @Input('isRateValueChanged') isRateValueChanged: boolean;
    @Output('dataSaveFunc') formSaveEvent = new EventEmitter<object>();
    @ViewChild('multiselectRole') public multiselect: MultiSelectComponent;
    @ViewChild('multiselectSubsidiary') public multiselectSubsidary: MultiSelectComponent;
    public employeeOverviewForm: UntypedFormGroup;
    public employeeStatuses: LookupDetails[];
    public suburbs: LookupDetails[] = [];
    public postcodes: LookupDetails[] = [];
    isEditView: boolean = false;
    employeeId: number;
    isReviewed: boolean = false;
    enableReviewBtn: boolean = true;
    employeeRates : any;
    private languageFileObject: any;
    public filteredSubsidiaryList: any;
    private savedSubsidiariesNotAsignedToUser = [];
    public currentEmployeeStatus: any;
    isStatusChangeAllowed: boolean = false;
    public imageUrl: string = "./../../../../assets/images/user-profile.jpg";
    public imageRestrictions: string = ImageUploadRestrictions;
    public maxDate = new Date();
    public employeeRate: any;
    formHeaderId: number = 0;
    formHeaderAnswersId: number = 0;
    public state: State = {}
    public gridData: GridDataResult;
    public dateTimeConstantsFormat: string = Constants.DATE_TIME_FMT;
    public paginationConfig: PagerSettings;
    public startDate;
    public endDate;
    public isFilterApplied: boolean = false;
    public globalSearchPlaceholder = '';
    public readonly searchSubject = new Subject<string | undefined>();
    private searchSubscription: Subscription;
    public pageId : number  = 1;

    @Output() tabError = new EventEmitter<{ "componentName": string, "errorStatus": boolean }>()
    @ViewChild('searchField') searchField: ElementRef;

    private formControlNames = ['uniqueId', 'firstName', 'lastName', 'preferedName', 'email', 'assignedSubsidiaries', 'isAussieCitizen', 'fileDetail', 'externalId', 'doNotRoster', 'phoneNumber', 'dateOfBirth', 'locationAddress', 'isActive', 'maxWorkHour'];

    constructor(private dialog: MatDialog, private _dataService: DataService, private configService: Configuration, private route: ActivatedRoute, private router: Router,
        private notificationService: NotificationHandlerService, private blockUIService: UILoaderService, private permissionsService: NgxPermissionsService, private confirmationDialog: MatDialog,
        private formHandlerService: FormHandlerService, private storageService: StorageHandlerService, private configs: Configuration
        ,public paginationService: PaginationConfigService) {
        this.languageFileObject = this.configService.languageFileObject;
        this.imageRestrictions = configService.imageUploadRestrictions;
        this.state = paginationService.state;
        this.paginationConfig = paginationService.paginationConfig;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.EmployeeOverView.join(', ');
    }

    ngOnInit(): void {
        this.route.params.subscribe(params => {
            this.employeeId = typeof params['id'] == "number" ? params['id'] : parseInt(params['id']);
        });
        this.getEmployeeRates();
        this.initializeFormGroup();
        this.searchSubscription = this.searchSubject
            .pipe(
                debounceTime(500),
                distinctUntilChanged()
            )
            .subscribe((event) => (
                this.invokeGlobalSearch(event)
        ));
    }

    ngOnDestroy(): void {
        this.searchSubscription?.unsubscribe();
        this.state.filter.filters = [];
        this.state.filter.logic = 'or';
        this.isFilterApplied = false;
    }
    getemployeeoverview() {
        this.gridData = null;
        this.blockUIService.startBlockUILoader();
        const url = "Employee/GetEmployeeOverview"
        this.pageId =  (this.state.skip / this.state.take) + 1;
        var params: any = {
            page:this.pageId,
            pageId:this.pageId,
            pageSize:10,
            sort :this.state.sort,
            filterField:this.state.filter,
            employeeId:this.employeeId
        };
        this._dataService.getAllByPost<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data.returnObject != null) {
                    this.gridData = {data:data.returnObject.eventsSchedule, total: data.returnObject.total}
                   
                } 
            },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
    }
    public getScheduleDuration(startDate, endDate) {
        let start = startDate;
        let end = endDate;
        if (start && end) {
            let now = moment(start);
            let end1 = moment(end);
            let duration = moment.duration(end1.diff(now));
            let formattedDuration = (duration.asMilliseconds() / 3600000).toFixed(2);
            return formattedDuration;
        }
        else
            return '';
    }
    getReferenceData() {
        var employeeRefData = this.route.snapshot.data['referenceData']['returnObject'];
        if (employeeRefData && employeeRefData !== null) {
            this.filteredSubsidiaryList = _.sortBy(_.where(employeeRefData, { typeId: ReferenceDataTypes.USRSUBSIDIARIES }) as IReferenceData[], 'value');
        }
    }

    private initializeFormControls() {
        this.employeeOverviewForm = new UntypedFormGroup({});

        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'postCode')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null, [Validators.required, CustomValidators.autocompleteRequireValidator]));
            else if (controlName === 'suburb')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null, [Validators.required, CustomValidators.autocompleteRequireValidator]));
            else if (controlName === 'email')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null, [Validators.required, Validators.pattern('^[a-z0-9._%+-]+@[a-z0-9.-]+\\.[a-z]{2,4}$')]));
            else if (controlName === 'externalId')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null));
            else if (controlName === 'phoneNumber')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null, [Validators.pattern('^(?=.*[0-9])[- +()0-9]+$')]));
            else if (controlName === 'dateOfBirth')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null));
            else if (controlName === 'locationAddress')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl(null));
            else if (controlName === 'maxWorkHour')
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: this.employeeOverviewForm.get('doNotRoster')?.value }, [Validators.required]));
            else
                this.employeeOverviewForm.addControl(controlName, new UntypedFormControl({ value: '', disabled: false }, [Validators.required]));
        }, this);

        this.employeeOverviewForm.controls['isAussieCitizen'].clearValidators();
        this.employeeOverviewForm.controls['fileDetail'].clearValidators();            

        const isActiveValue = this.employeeOverviewForm.get('uniqueId').value;
        if (isActiveValue === null || isActiveValue === '') {
            this.employeeOverviewForm.controls.isActive.setValue(true);
        }
        else {
            this.employeeOverviewForm.controls.isActive.setValue(false);
        }
        this.employeeOverviewForm.get('doNotRoster').setValue(false);
        this.employeeOverviewForm.get('uniqueId').disable();
        this.employeeOverviewForm.get('locationAddress').disable();
        if (this.employeeId)
            this.employeeOverviewForm.get('email').disable();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed

        if (changes['currentEmployee']) {

            this.formHeaderAnswersId = this.currentEmployee.formHeaderAnswersId;
            this.formHeaderId = this.currentEmployee.employeeFormHeaderId == null ? 0 : this.currentEmployee.employeeFormHeaderId;
            if (this.employeeId && this.employeeId > 0) {
                this.loadInitialData();
                //this.enableComponents();
            }
        }

        if(this.isRateValueChanged) {
            this.getEmployeeRates();
        }

    }

    loadInitialData() {
        if (this.currentEmployee.dateOfBirth) {
            this.currentEmployee.dateOfBirth = new Date(this.currentEmployee.dateOfBirth);
        }

        this.employeeOverviewForm.patchValue(this.currentEmployee);
        if (this.currentEmployee.imageUrl)
            this.imageUrl = this.currentEmployee.imageUrl;

        const savedSubsidiaries = [];
        if (this.currentEmployee.user && this.currentEmployee.user.assignedSubsidiaries) {
            _.each(this.currentEmployee.user.assignedSubsidiaries, function (item) {
                const filteredSubsidiary = this.filteredSubsidiaryList.filter(f => f.value === item.toString());
                if (filteredSubsidiary !== null && filteredSubsidiary.length > 0) {
                    const obj = { value: String(filteredSubsidiary[0].value), name: filteredSubsidiary[0].name };
                    savedSubsidiaries.push(obj);
                }
                else
                    this.savedSubsidiariesNotAsignedToUser.push(item);
            }, this);
        }


        this.employeeOverviewForm.get('isAussieCitizen').patchValue(this.currentEmployee.isAussieCitizen ? this.currentEmployee.isAussieCitizen : false);
        if (savedSubsidiaries.length > 0) {
            this.employeeOverviewForm.get('assignedSubsidiaries').patchValue(savedSubsidiaries);
        }

        if (this.currentEmployee != undefined && this.currentEmployee.employeeRecruitmentStatusId != undefined && this.currentEmployee.employeeRecruitmentStatusId > 0) {
            this.isReviewed = true;
        }
        //gets dynamic status
        this.currentEmployeeStatus = this.currentEmployee?.statusHeader;

        this.getEmployeeRates();
    }


    public getEmployeeRates() {
        const url: string = this.configs.employeeController + this.configs.getEmployeeRates;        
        const params: any = {
          "id": this.employeeId
        };        
        this._dataService.getAllByGet<any>(url, params)
          .subscribe(data => {
            if (data != null) {
              if (!data.isError) {
                this.employeeRate = data.returnObject;                       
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
      

    public isItemSelected(itemValue: string): boolean {
        return this.employeeOverviewForm.get('assingedRoles').value?.some(item => item.value == itemValue);
    }


    public isSubsidaryItemSelected(itemValue: string): boolean {
        if (this.employeeOverviewForm.get('assignedSubsidiaries').value == "")
            return null;
        return this.employeeOverviewForm.get('assignedSubsidiaries').value?.some(item => item.value == itemValue);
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

    navigateToPreviousStage() {
        let isNewRecord = false;
        if (!this.isEditView) {
            this.router.navigate(['./dashboard/employee/manage;id=0']);
            isNewRecord = true;
        }
        this.loadInitialData();
        this.isEditView = false;
        this.enableControlls(isNewRecord);
        this.enableControlls(false);
        //this.enablePossibleCandidate();
    }

    public navigateToLink(id?: number) {
        this.router.navigate(['./dashboard/employee/manage', { id: id }]);
    }
    
    saveEmployee() {
        if (this.employeeOverviewForm.valid) {
            this.blockUIService.startBlockUILoader();

            const actionUrl = this.configService.employeeController;

            let formValues: any = this.employeeOverviewForm.getRawValue();
            let employee: Employee = JSON.parse(JSON.stringify(this.currentEmployee));
            employee.postCode = null;
            employee.suburb = null;
            employee.firstName = formValues.firstName;
            employee.lastName = formValues.lastName;
            employee.preferedName = formValues.preferedName;
            employee.email = formValues.email;
            employee.externalId = formValues.externalId;
            employee.doNotRoster = formValues.doNotRoster;
            employee.maxWorkHour = formValues.maxWorkHour && formValues.maxWorkHour !== "" ? formValues.maxWorkHour : null;
            employee.phoneNumber = formValues.phoneNumber;
            employee.dateOfBirth = formValues.dateOfBirth;
            employee.locationAddress = formValues.locationAddress;
            employee.userId = employee.userId ? employee.userId : 0;
            employee.isAussieCitizen = formValues.isAussieCitizen ? formValues.isAussieCitizen : false;
            employee.fileDetail = !formValues.fileDetail ? {} : formValues.fileDetail;

            const dynamicFormData = this.formHandlerService.refineFormData(formValues);

            employee.formHeaderView = {};
            employee.formHeaderView.id = this.formHeaderAnswersId ? this.formHeaderAnswersId : 0;
            employee.formHeaderView.formHeaderId = formValues.formHeaderId;
            employee.formHeaderView.formHeaderSection = dynamicFormData?.formHeaderSection;
            employee.isActive = employee.userId ? formValues.isActive : true;
            if (!employee.user)
                employee.user = {};
            employee.user.firstName = employee.firstName;
            employee.user.lastName = employee.lastName;
            employee.user.preferedName = employee.preferedName;
            employee.user.email = employee.email;
            employee.user.phoneNumber = employee.phoneNumber;
            employee.user.dateOfBirth = employee.dateOfBirth;
            employee.user.locationAddress = employee.locationAddress;
            employee.user.isActive = employee.isActive;
            employee.user.assignedSubsidiaries = this.employeeOverviewForm.get('assignedSubsidiaries').value.map(({ value }) => Number(value));

            employee.user.assignedSubsidiaries.push(...this.savedSubsidiariesNotAsignedToUser);

            this._dataService.getAllByPost<any>(actionUrl, employee)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {

                            this.currentEmployee = data.returnObject;
                            if (this.employeeId == 0) {
                                this.navigateToLink(this.currentEmployee.id);
                            }
                            this.employeeId = this.currentEmployee.id;
                            this.currentEmployee.uniqueUserId = data.returnObject.user.uniqueId;
                            this.formHeaderAnswersId = this.currentEmployee.formHeaderAnswersId == null ? 0 : this.currentEmployee.formHeaderAnswersId;
                            this.currentEmployeeStatus = this.currentEmployee?.statusHeader;
                            this.currentEmployee.dateOfBirth = this.currentEmployee.dateOfBirth ? new Date(this.currentEmployee.dateOfBirth) : null;
                            this.employeeOverviewForm.patchValue(this.currentEmployee);
                            this.currentEmployee.user.assignedSubsidiaries = employee.user.assignedSubsidiaries;
                            this.isEditView = false;
                            this.enableControlls(false);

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
        else {
            this.validateAllFormFields(this.employeeOverviewForm);
        }

    }

    editView() {
        this.isEditView = true;
        this.enableControlls(true);
    }

    enableControlls(isEnable: boolean) {
        isEnable ? this.employeeOverviewForm.enable() : this.employeeOverviewForm.disable();
        this.employeeOverviewForm.get('uniqueId').disable();
        this.employeeOverviewForm.get('locationAddress').disable();
        if (this.employeeId)
            this.employeeOverviewForm.get('email').disable();
    }

    validateAllFormFields(formGroup: UntypedFormGroup) {
        (<any>Object).values(formGroup.controls).forEach(control => {
            control.markAsTouched();
            control.updateValueAndValidity();
            if (control.controls) { this.validateAllFormFields(control); }
        });
    }

    updateTabStatus() {
        let returnObj = { "componentName": "OverviewComponent", "errorStatus": this.employeeOverviewForm['status'] == "INVALID" ? true : false }
        this.tabError.emit(returnObj);
    }

    handlePermission() {

        this.permissionsService.hasPermission(PermissionList.EmployeeStatusChange).then((success) => {

            this.isStatusChangeAllowed = success;
        })
    }

    openStatusUpdateDialog() {
        const dialogRef = this.confirmationDialog.open(EmployeeDynamicStatusChangeDialogComponent, {
            width: '48%',
            height: '100%',
            position: { right: '0', top: '0' }
        });
        dialogRef.componentInstance.employeeId = this.employeeId;
        dialogRef.componentInstance.currentEmployeeStatus = this.currentEmployeeStatus;
        dialogRef.afterClosed().subscribe(result => {
        });

        const sub = dialogRef.componentInstance.onStatusSave.subscribe((result) => {
            if (result) {
                this.currentEmployeeStatus = result;
                this.currentEmployee.statusHeader = result;
            }
        });
    }

    openQrCodeDialog() {
        const dialogRef = this.confirmationDialog.open(EmployeeQrCodeDialogComponent, {
            width: '48%',
            height: '100%',
            panelClass: 'custom-dialog-wrapper',
            position: { right: '0', top: '0' }
        });
        dialogRef.componentInstance.currentEmployee = this.currentEmployee;
        dialogRef.disableClose = true;
        dialogRef.afterClosed().subscribe(result => {

        });
    }

    uploadFile(event) {

        const files: FileList = event.target.files;

        if (files.length > 0)
            this.readFile(files[0]);

        // Clear the input
        event.target.value = null;

    }

    readFile(file) {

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
                fileExtension: file.name.substring(file.name.lastIndexOf('.') + 1, file.name.length),
                fileSize: file.size,
                fileName: file.name,
                fileType: file.type
            };
            this.employeeOverviewForm.get('fileDetail').patchValue(fileDetail);

        }.bind(this);
    }

    openDialogEditEmployee() {
        const dialogRef = this.dialog.open(CreateEmployeeComponent, {
            data: {
                title: "Edit Team Member",
                employeeId: this.employeeId,
                formHeaderId: this.formHeaderId,
                formHeaderAnswersId: this.formHeaderAnswersId,
            },
            width: "48%",
            height: "100%",
            disableClose: true,
            position: { right: "0", top: "0" },
        });
    }

    toggleStatus(event) {
        this.employeeOverviewForm.controls.isActive.setValue(event.checked);
    }

    loadGoogleAPIScript() {
        const script = document.createElement('script')
        script.src = this.configs.googleBaseAPI + this.storageService.getLocalStorage('googleAPIKey') + '&libraries=places&language=en'
        document.head.append(script);
    }

    doNotRosterToggle(event) {
        if (event.checked) {
            this.employeeOverviewForm.get('maxWorkHour')?.disable();
            this.employeeOverviewForm.get('maxWorkHour')?.reset();
        } else {
            this.employeeOverviewForm.get('maxWorkHour')?.enable();
            if (this.currentEmployee.maxWorkHour) {
                this.employeeOverviewForm.get('maxWorkHour')?.setValue(this.currentEmployee.maxWorkHour);
            }
        }
    }
    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.getemployeeoverview()
    }
    applyFilter() {
        this.searchField.nativeElement.value = '';
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        let filters = [];
        if (this.filterFormGroup.controls.startDate.value) {
            filters.push({ field: 'actualStartDate', value: moment(this.filterFormGroup.controls.startDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE), operator: "gte" })
        }
        if (this.filterFormGroup.controls.endDate.value) {
            filters.push({ field: 'actualEndDate', value: moment(this.filterFormGroup.controls.endDate.value).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE), operator: "lte" })
        }
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.getemployeeoverview();
        if (this.state.filter.filters.length > 0 && this.state.filter.logic === 'and') {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
    }
     resetFormGroup(){
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.getemployeeoverview();
     }
     toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }

    searchFilter(event) {
        this.searchSubject.next(event);
    }

    invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.skip = this.paginationService.state.skip;
        this.state.take = this.paginationService.state.take;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "Id",
                    value: event,
                    operator: "eq"
                }
            ];
        }
        this.getemployeeoverview();
    }
    public initializeFormGroup() {
        this.filterFormGroup = new UntypedFormGroup({
            shiftId: new UntypedFormControl(null),
            startDate: new UntypedFormControl(null),
            endDate: new UntypedFormControl(null)
        })  
        this.endDate = new Date;
        this.startDate = new Date(this.maxDate.setMonth(this.maxDate.getMonth() - 1))
        let filters = [];
            filters.push({ field: 'actualStartDate', value: moment(this.startDate).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE), operator: "gte" })
            filters.push({ field: 'actualEndDate', value: moment(this.endDate).format(Constants.DATE_TIME_FMT_ROSTER_UTILITY_ZONE), operator: "lte" })
        this.state.filter = {
            filters: filters,
            logic: 'and'
        }
        this.filterFormGroup.controls.startDate.patchValue(this.startDate)
        this.filterFormGroup.controls.endDate.patchValue(this.endDate)
        this.getemployeeoverview();
    }
}
