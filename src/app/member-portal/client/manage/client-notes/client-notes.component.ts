import { Component, Input, OnInit, SimpleChanges, OnDestroy, ElementRef, ViewChild } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { NgxPermissionsService } from 'ngx-permissions';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { PermissionList } from 'src/shared/models/PermissionList.model';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { ClientNoteCategory, Constants, ImageUploadRestrictions, GlobalFilters } from 'src/shared/constants/constant';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import { MatDialog } from '@angular/material/dialog';
import * as _ from 'underscore';
import { Router, ActivatedRoute } from '@angular/router';
import { State } from '@progress/kendo-data-query';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import moment from 'moment';
import { PageChangeEvent } from '@progress/kendo-angular-grid';
import * as _lodash from 'lodash';
import { Subject, Subscription } from "rxjs";

export interface ShiftIds {
    value: number;
    name: string;
    order: number;
}

@Component({
    selector: 'app-client-notes',
    templateUrl: './client-notes.component.html',
    styleUrls: ['./client-notes.component.scss']
})

export class ClientNotesComponent implements OnInit, OnDestroy {

    @Input() clientData: any;

    public clientId: number;
    public clientNotes: any[] = [];
    public allclientNotes: any[] = [];
    public clientNotesCategories: any[] = [];
    public filterClientNotesCategories: any[] = [];
    public formGroupNotes: UntypedFormGroup;
    public isAddShiftNotesAllowed: boolean = false;
    public isPrivateShiftNotesAllowed: boolean = false;
    public isPrivateChecked: boolean = false;
    private formControlNames = ['parentNoteComment', 'parentNoteCatagory', 'parentNoteCriticalStatus', 'fileDetail', 'parentNotePrivateStatus', 'linkShiftId', 'isMobileShowStatus', 'additionalIsMobileShowStatus'];
    public imageUrl: string = "./../../../../../assets/images/user-profile.jpg";
    public isView: boolean = false;
    public enableCancelButton: boolean = false;
    public visibleIndices = new Set<string>();
    public visibleButton = new Set<string>();
    public labelText: string = "";
    public filterStatus: boolean = false;
    public fileDetail: any[] = [];
    public parentNotePrivateStatus: boolean = false;
    public parentNoteCriticalStatus: boolean = false;
    public subParentNotePrivateStatus: boolean = false;
    public subParentNoteCriticalStatus: boolean = false;
    public showSpecificNote: boolean = false;
    public specificNote = [];
    public state: State;
    public isOpened: boolean = false;
    public filterFormGroup: UntypedFormGroup;
    public fromDate = new Date();
    public toDate = new Date();
    public total = 0;
    public contentId = "content-1";
    public defaultOption = { name: 'All', id: '-1' };
    public showMore = false;
    public panelOpenState: boolean = false;
    public xpandStatus = false;
    public clientShiftDetails: any[] = [];
    public filteredclientShiftDetails: any[] = [];
    public employeeList: any[] = [];
    public imageRestrictions: string = ImageUploadRestrictions;
    private languageFileObject: any;
    public show: boolean = false;
    public buttonName: any = 'Show';
    public show1: boolean = false;
    public isViewShiftNotesAllowed: boolean = false;
    public isEditShiftNotesAllowed: boolean = false;
    public noteCreatorsArray = [];
    public noteNotAvailable: boolean = false;
    public employeeDetails: any = [];
    public allEmployeeDetails: any = [];
    public filteredShiftIds: any = [];
    public allFilteredclientShiftDetails = [];
    public allNoteCreatorsArray = [];
    public allclientNotesCategories = [];
    public categoriesPlaceHolder = {
        name: 'Select Category',
        value: null
    };
    public placeHolder = {
        name: 'Select Shift Id',
        value: null
    };
    public btncount = 2;
    public isPrivateDisabled: boolean = false;
    public isFilterApplied: boolean = false;
    public additionalFileDetail: any[] = [];
    public isViewMode: boolean = false;
    public readonly searchSubject = new Subject<string | undefined>();
    public globalSearchPlaceholder = '';
    private searchSubscription: Subscription;
    @ViewChild('searchField') searchField: ElementRef;
    public isInitialLoad = true;

    constructor(private _dataService: DataService, private router: Router, private route: ActivatedRoute,
        private configService: Configuration,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private permissionsService: NgxPermissionsService,
        private storageHandler: StorageUserDetailsHandlerService,
        public paginationService: PaginationConfigService,
        private confirmationDialog: MatDialog,
        private configs: Configuration) {
        this.clientId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.imageRestrictions = configService.imageUploadRestrictions;
        this.languageFileObject = this.configService.languageFileObject;
        this.state = paginationService.state;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        this.state.take = 20;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.ClientNotes.join(', ');
    }

    ngOnInit(): void {
        this.initializeFormControls();
        this.handlePermission();
        this.defaultFilter();
        if (this.clientId) {
            this.getClientNotes();
            this.getClientRelatedShiftDetails();
        }
        this.getClientNotesCategories();
        this.formGroupNotes.get('parentNoteCatagory').valueChanges.subscribe((value) => {
            this.setShiftIdMandatory();
        });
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

    public _filter(value: string) {
        this.filteredclientShiftDetails = this.allFilteredclientShiftDetails.filter(
            (s) => s.indexOf(value) !== -1
        );
    }

    onFilterShiftIds(searchValue: string) {
        if (searchValue != '') {
            this.filteredclientShiftDetails = this.clientShiftDetails.filter(option => option.toLowerCase().includes(searchValue));
        }
    }

    public _filterEmployeeId(value: string) {
        this.noteCreatorsArray = this.allNoteCreatorsArray.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    public _filterCategory(value: string) {
        this.clientNotesCategories = this.allclientNotesCategories.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    public searchShiftId(keyword: string) {
        if (keyword != '') {
            this.filteredShiftIds = this.filteredclientShiftDetails.filter(option => option.toLowerCase().includes(keyword));
        }
    }

    public searchEmployees(keyword: string) {
        if (keyword != '') {
            this.employeeDetails = this.allEmployeeDetails.filter(option => option.toLowerCase().includes(keyword));
        }
    }

    public onPageChange(state: PageChangeEvent): void {
        this.state.skip = state.skip;
        this.state.take = state.take;
        this.getClientNotes();
    }

    ngOnChanges(changes: SimpleChanges) {
        // trigger when changed

        if (changes['clientId'] && !changes['clientId'].firstChange && (changes['clientId'].currentValue != changes['clientId'].previousValue)) {
            if (this.clientId) {
                this.getClientNotes();
                this.getClientRelatedShiftDetails();
            }
        }
    }

    private initializeFormControls() {
        this.formGroupNotes = new UntypedFormGroup({});
        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'linkShiftId') {
                this.formGroupNotes.addControl(controlName, new UntypedFormControl({ value: null, disabled: false }));
            }
            if (controlName === 'isMobileShowStatus' || controlName === 'additionalIsMobileShowStatus') {
                this.formGroupNotes.addControl(controlName, new UntypedFormControl({ value: false, disabled: false }));
            }
            else {
                this.formGroupNotes.addControl(controlName, new UntypedFormControl({ value: null, disabled: false }, [Validators.required]));
            }
        }, this);

        let pastDate = (moment().subtract(30, 'days')).startOf('day').toDate();
        let today = moment(new Date()).startOf('day').toDate();

        this.filterFormGroup = new UntypedFormGroup({
            eventSchedulesId: new UntypedFormControl(null),
            fromDate: new UntypedFormControl(pastDate),
            toDate: new UntypedFormControl(today),
            EmployeeId: new UntypedFormControl(null),
            ClientNoteCategoryId: new UntypedFormControl(),
            isPrivate: new UntypedFormControl(false),
            isCritical: new UntypedFormControl(false),
            isDeleted: new UntypedFormControl(false)
        });
    }

    public defaultFilter() {
        this.state.filter.filters = [
            { 'field': 'isDeleted', operator: 'eq', value: false }
        ];
    }

    public resetFilter() {
        this.searchField.nativeElement.value = '';
        this.isFilterApplied = false;
        let pastDate = (moment().subtract(30, 'days')).startOf('day').toDate();
        let today = moment(new Date()).startOf('day').toDate();
        this.filterFormGroup.get('eventSchedulesId').setValue(null);
        this.filterFormGroup.get('fromDate').setValue(pastDate);
        this.filterFormGroup.get('toDate').setValue(today);
        this.filterFormGroup.get('ClientNoteCategoryId').setValue([this.defaultOption]);
        this.filterFormGroup.get('isPrivate').setValue(false);
        this.filterFormGroup.get('isCritical').setValue(false);
        this.filterFormGroup.get('EmployeeId').setValue(null);
        this.filterFormGroup.get('isDeleted').setValue(false);
        this.defaultFilter();
        this.isOpened = false;
        this.getClientNotes();
        this.getDropdownData();
    }

    public toggleFilterCritical(event) {
        this.filterFormGroup.get('isCritical').setValue(event.checked)
    }

    public toggleFilterPrivate(event) {
        this.filterFormGroup.get('isPrivate').setValue(event.checked)
    }

    public toggleFilterisDeleted(event) {
        this.filterFormGroup.get('isDeleted').setValue(event.checked)
    }

    public applyFilter(mode: string) {
        this.searchField.nativeElement.value = '';
        let nestedFilters = [];
        let nestedCategoryArray = [];
        this.specificNote = [];
        this.state.skip = this.state.skip = this.paginationService.skip;
        this.state.take = 20;
        this.isOpened = false;
        if (this.filterFormGroup.controls.ClientNoteCategoryId.value) {
            let categoryAllOptionContains = this.filterFormGroup.controls.ClientNoteCategoryId.value?.find(r => r.id == -1);
            if (!categoryAllOptionContains) {
                this.filterFormGroup.controls.ClientNoteCategoryId.value.forEach((item) => {
                    nestedCategoryArray.push({ field: 'ClientNoteCategoryId', value: item.id, operator: "eq" })
                })
                nestedFilters.push({ logic: 'or', filters: nestedCategoryArray })
            }
        }
        if (this.filterFormGroup.controls.eventSchedulesId.value) {
            nestedFilters.push({ field: 'eventSchedulesId', value: this.filterFormGroup.controls.eventSchedulesId.value, operator: "eq" })
        }
        if(this.filterFormGroup.controls.isDeleted.value && this.filterFormGroup.controls.isPrivate.value || this.filterFormGroup.controls.isPrivate.value && !this.filterFormGroup.controls.isDeleted.value) {
            nestedFilters.push({ field: 'isPrivate', value: this.filterFormGroup.controls.isPrivate.value, operator: "eq" })
        }
        if(this.filterFormGroup.controls.isDeleted.value && this.filterFormGroup.controls.isCritical.value || this.filterFormGroup.controls.isCritical.value && !this.filterFormGroup.controls.isDeleted.value) {
            nestedFilters.push({ field: 'isCritical', value: this.filterFormGroup.controls.isCritical.value, operator: "eq" })
        }
        nestedFilters.push({ field: 'isDeleted', value: this.filterFormGroup.controls.isDeleted.value, operator: "eq" })
        if (this.filterFormGroup.controls.EmployeeId.value && this.filterFormGroup.controls.EmployeeId.value != -1) {
            nestedFilters.push({ field: 'EmployeeId', value: this.filterFormGroup.controls.EmployeeId?.value, operator: "eq" })
        }
        this.state.filter = { filters: nestedFilters, logic: 'and' }
        if (this.filterFormGroup.controls.ClientNoteCategoryId.value || this.filterFormGroup.controls.isCritical.value || !this.filterFormGroup.controls.isPrivate.value || this.filterFormGroup.controls.eventSchedulesId.value || this.filterFormGroup.controls.EmployeeId.value || this.filterFormGroup.controls.isDeleted.value) {
            this.isFilterApplied = true;
        } else {

            this.isFilterApplied = false;
        }
        if (mode == 'filter') {
            this.getClientNotes();
        }
    }

    togglePrivateStatus(event) {
        this.parentNotePrivateStatus = event.checked;
        this.formGroupNotes.get('parentNotePrivateStatus').setValue(event.checked);
    }

    toggleCriticalStatus(event) {
        this.parentNoteCriticalStatus = event.checked;
        this.formGroupNotes.get('parentNoteCriticalStatus').setValue(event.checked);
    }

    toggleSubPrivateStatus(event) {
        this.subParentNotePrivateStatus = event.checked;
        this.formGroupNotes.get('parentNotePrivateStatus').setValue(event.checked);
    }

    toggleSubCriticalStatus(event) {
        this.subParentNoteCriticalStatus = event.checked;
        this.formGroupNotes.get('parentNoteCriticalStatus').setValue(event.checked);
    }

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.take = 20;
        this.state.skip = this.paginationService.skip;
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.state.filter.logic = 'or';
            this.state.filter.filters = [
                {
                    field: "comment",
                    value: event,
                    operator: "contains"
                },
                {
                    field: "eventSchedulesId",
                    value: event,
                    operator: "contains"
                },
            ];
        }
        this.getClientNotes();
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
        if (this.isOpened && this.allNoteCreatorsArray.length === 0 && this.isInitialLoad) {
            this.getDropdownData();
        }
    }

    handlePermission() {
        this.permissionsService.hasPermission(PermissionList.ViewShiftNotes).then((success) => {
            this.isViewShiftNotesAllowed = success;
        });
        this.permissionsService.hasPermission(PermissionList.ManageShiftNotes).then((success) => {
            this.isAddShiftNotesAllowed = success;
            if (success) {
                this.isViewShiftNotesAllowed = success;
            }
        });
        this.permissionsService.hasPermission(PermissionList.EditClientNote).then((success) => {
            this.isEditShiftNotesAllowed = success;
            if (success) {
                this.isViewShiftNotesAllowed = success;
            }
        });

        this.permissionsService.hasPermission(PermissionList.ViewPrivate).then((success) => {
            this.isPrivateShiftNotesAllowed = success;
        });
    }

    generateDynamicControlls() {
        _.each(this.clientNotes, function (note, i) {
            if (!this.formGroupNotes.get(note.id.toString())) {
                this.formGroupNotes.addControl(note.id.toString(), new UntypedFormControl({ value: '', disabled: false }, [Validators.required]))
            }
            else {
                this.formGroupNotes.get(note.id.toString()).setValue('');
                this.formGroupNotes.get(note.id.toString()).markAsUntouched();
            }
        }, this);
    }

    getClientNotes() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + this.configService.getClientNotes;

        const filterCreatedFromDate = this.filterFormGroup.controls.fromDate.value ? moment(this.filterFormGroup.controls.fromDate.value).utc() : null;

        var toDate = new Date(this.filterFormGroup.controls.toDate.value);
        toDate.setHours(toDate.getHours() + 24);
        const filterCreatedToDate = this.filterFormGroup.controls.toDate.value ? moment(toDate).utc() : null;

        const params: any = {
            "clientId": this.clientId ? this.clientId : 0,
            "fromDate": filterCreatedFromDate ? filterCreatedFromDate : null,
            "toDate": filterCreatedToDate ? filterCreatedToDate : null,
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.allclientNotes = data.returnObject.data[0];
                        this.clientNotes = this.allclientNotes;
                        this.total = data.returnObject.total;
                        this.generateDynamicControlls();
                        if (this.specificNote[0]) {
                            let id = this.specificNote[0].id;
                            let index = data.returnObject.data[0].findIndex((elm) => elm.id == id)
                            let openNote = data.returnObject.data[0];
                            this.openNote(openNote[index])
                        }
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

    public checkIsDeleted(data) {
        if(data.isDeleted) {
            this.isViewMode = true;
        }
    }

    public openNote(item) {
        this.specificNote = [];
        this.isViewMode = false;
        //this.resetValues();
        if (item) {
            this.checkIsDeleted(item)
            if (item.childNotes) {
                item.childNotes.map((data) => {
                    this.checkIsDeleted(data)
                })
            }
            this.isPrivateDisabled = false;
            this.subParentNotePrivateStatus = false;
            this.showSpecificNote = true;
            this.specificNote.push(item);
            if (item.isPrivate) {
                this.isPrivateDisabled = true;
                this.subParentNotePrivateStatus = true;
            }
        }
        else {
            this.showSpecificNote = false;
        }
    }

    getClientNotesCategories() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + this.configService.getClientNotesCategories;

        this._dataService.getAllByGet<any>(actionUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientNotesCategories = data.returnObject;
                        this.allclientNotesCategories = data.returnObject;
                        this.filterClientNotesCategories = [this.defaultOption].concat(this.clientNotesCategories);
                        this.filterFormGroup.controls['ClientNoteCategoryId'].patchValue([this.defaultOption]);
                        this.generateDynamicControlls();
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

    getClientRelatedShiftDetails() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + this.configService.getActiveClientShifts;
        const params: any = {
            "clientId": this.clientId ? this.clientId : 0
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientShiftDetails = data.returnObject;
                        this.filteredclientShiftDetails = data.returnObject;
                        this.allFilteredclientShiftDetails = data.returnObject;
                        this.filteredShiftIds = data.returnObject;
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

    saveClientNote(clientNote) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController;
        this._dataService.getAllByPost<any>(actionUrl, clientNote)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.show = false;
                        let savedNote = data.returnObject;
                        this.resetValues();
                        this.getClientNotes();
                        this.notificationService.sucess(null);
                        this.formGroupNotes.controls.linkShiftId.reset();
                        this.formGroupNotes.controls.parentNoteCatagory.reset();
                        this.formGroupNotes.controls.parentNoteComment.reset();
                        this.parentNotePrivateStatus = false;
                        this.parentNoteCriticalStatus = false;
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

    saveClientNoteEdit(clientNote, subNoteId: number) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController;
        this._dataService.getAllByPost<any>(actionUrl, clientNote)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        let savedNote = data.returnObject;
                        this.resetValues();
                        this.getClientNotes();
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.UpdateMessage, title: "" });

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

    addComment(parentNoteId: number) {
        this.specificNote = [];
        if (this.formGroupNotes.get('parentNoteCatagory').value == null) {
            this.formGroupNotes.get('parentNoteCatagory').markAsTouched();
            return;
        }
        else if (parentNoteId == 0 && this.formGroupNotes.get('parentNoteComment').invalid) {
            this.formGroupNotes.get('parentNoteComment').markAsTouched();
            return;
        }
        else if (parentNoteId != 0 && this.formGroupNotes.get(parentNoteId.toString()).invalid) {
            this.formGroupNotes.get(parentNoteId.toString()).markAsTouched();
            return;
        }
        let clientNote: any = {};
        let comment = parentNoteId == 0 ? this.formGroupNotes.get('parentNoteComment').value : this.formGroupNotes.get(parentNoteId.toString()).value;

        if (this.formGroupNotes.get('linkShiftId').errors?.required) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.CommonHeader.ShiftIDIsMandatory);
            return;
        }
        clientNote.IsShowMobileResource = this.formGroupNotes.get('isMobileShowStatus').value;
        clientNote.ParentNodeId = parentNoteId == 0 ? null : parentNoteId;
        clientNote.clientId = this.clientId;
        clientNote.employeeId = this.storageHandler.getLoggedInEmployeeId();
        clientNote.comment = comment;
        clientNote.isCritical = this.parentNoteCriticalStatus;
        clientNote.isPrivate = this.parentNotePrivateStatus;
        clientNote.childNoteNumber = 0;
        clientNote.formatedChildNoteId = null;
        clientNote.sliceValue = null;
        clientNote.showAllChiledNote = null;
        clientNote.isTextExpand = null;
        clientNote.ClientNoteCategoryId = parentNoteId == 0 ? this.formGroupNotes.get('parentNoteCatagory').value : this.clientNotes.find(x => x.id === parentNoteId).clientNoteCategory.id;
        clientNote.FileDetails = this.fileDetail;
        let shiftId = this.formGroupNotes.get('linkShiftId').value == null ? null : this.formGroupNotes.get('linkShiftId').value;
        if (shiftId) {
            clientNote.ShiftId = shiftId ? shiftId.toString() : 0;
            if (!this.iSvalidEventScheduleId(shiftId)) {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.InvalidEventScheduleID);
                return;
            }
        }
        this.saveClientNote(clientNote);
    }

    addupdateComment(valueType: number, subNoteId: number, fileDetails: [], isMobileUpload: boolean, isParentNoteUpdate: boolean) {
        if (isMobileUpload == true) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.DeleteRestriction);
        }
        else {
            let clientNote: any = {};
            let noteControlName = valueType == 1 ? subNoteId.toString() + '-Aditional' : subNoteId.toString() + '-c';
            let statusControlName = subNoteId.toString() + '-p';
            let privateControlName = subNoteId.toString() + '-pr';
            let isShowMobileResource = subNoteId.toString() + '-mr';
            let shiftIdControlName = subNoteId.toString() + '-shift';

            let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
            let statusInputValue = JSON.parse((<HTMLInputElement>document.getElementById(statusControlName).querySelector('.mdc-form-field button'))?.ariaChecked);
            let privateInputValue = JSON.parse((<HTMLInputElement>document.getElementById(privateControlName).querySelector('.mdc-form-field button'))?.ariaChecked);
            let shiftIdInputValue = (<HTMLInputElement>document.getElementById(shiftIdControlName))?.value;
            let isShowMobileResourceInputValue = JSON.parse((<HTMLInputElement>document.getElementById(isShowMobileResource).querySelector('.mdc-form-field button'))?.ariaChecked);

            if ((this.specificNote[0].clientNoteCategory.id === ClientNoteCategory.ShiftNotes ||
                this.specificNote[0].clientNoteCategory.id == ClientNoteCategory.ShiftCancellation)
                && shiftIdInputValue === "") {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.CommonHeader.ShiftIDIsMandatory);
                return;
            }
            if (noteInputValue == "") {
                return;
            }
            clientNote.IsShowMobileResource = isShowMobileResourceInputValue;
            clientNote.id = subNoteId;
            clientNote.employeeId = this.storageHandler.getLoggedInEmployeeId();
            clientNote.comment = noteInputValue;
            clientNote.isCritical = statusInputValue;
            clientNote.isPrivate = privateInputValue;
            if (shiftIdInputValue === undefined || shiftIdInputValue === null) {
                clientNote.shiftId = null;
            }
            else {
                clientNote.shiftId = shiftIdInputValue.toString();
            }
            clientNote.FileDetails = fileDetails == null ? [] : fileDetails;
            this.isPrivateChecked = privateInputValue;
            if (isParentNoteUpdate) {
                if (this.iSvalidEventScheduleId(shiftIdInputValue)) {
                    this.saveClientNoteEdit(clientNote, subNoteId);
                    this.setCancelMode(subNoteId);
                    this.getClientNotes();
                }
                else {
                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.InvalidEventScheduleID);
                }
            }
            else {
                this.saveClientNoteEdit(clientNote, subNoteId);
                this.setCancelMode(subNoteId);
                this.getClientNotes();
            }
        }
    }

    addChildComment(parentNote: number) {
        let clientNote: any = {};
        let noteControlName = parentNote.toString() + '-Aditional';
        let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
        this.noteNotAvailable = false;
        if (!noteInputValue) {
            this.noteNotAvailable = true;
            return;
        }
        clientNote.IsShowMobileResource = this.formGroupNotes.get('additionalIsMobileShowStatus').value;
        clientNote.ParentNodeId = parentNote;
        clientNote.clientId = this.clientId;
        clientNote.employeeId = this.storageHandler.getLoggedInEmployeeId();
        clientNote.comment = noteInputValue;
        clientNote.isCritical = this.subParentNoteCriticalStatus;
        clientNote.isPrivate = this.subParentNotePrivateStatus;
        this.isPrivateChecked = this.subParentNotePrivateStatus;
        clientNote.childNoteNumber = 0;
        clientNote.formatedChildNoteId = null;
        clientNote.sliceValue = null;
        clientNote.showAllChiledNote = null;
        clientNote.isTextExpand = null;
        clientNote.ClientNoteCategoryId = this.clientNotes.find(x => x.id === parentNote).clientNoteCategory.id;
        clientNote.FileDetails = this.additionalFileDetail == null ? [] : this.additionalFileDetail;
        let shiftId = this.clientNotes.find(x => x.id === parentNote).shiftId;
        if (shiftId) {
            clientNote.shiftId = shiftId.toString();
        }
        this.saveClientNote(clientNote);
        this.setCancelChildNote(parentNote);
        this.getClientNotes();
        this.subParentNoteCriticalStatus = false;
        this.subParentNotePrivateStatus = false;
        this.isPrivateDisabled = false;
    }

    resetValues() {
        this.formGroupNotes.get('parentNoteComment').setValue('');
        this.formGroupNotes.get('parentNoteCatagory').setValue(null);
        this.formGroupNotes.get('parentNoteCriticalStatus').setValue(false);
        this.formGroupNotes.get('parentNotePrivateStatus').setValue(false);
        this.formGroupNotes.get('linkShiftId').setValue(null);
        this.formGroupNotes.get('parentNoteComment').markAsUntouched();
        this.formGroupNotes.get('parentNoteCatagory').markAsUntouched();
        this.formGroupNotes.get('linkShiftId').markAsUntouched();
        this.fileDetail = [];
        const inputElement = document.getElementById("text") as HTMLInputElement;
        const inputEvent = new Event("input", {
            bubbles: true,
            cancelable: true
        });
        inputElement.dispatchEvent(inputEvent);
        this.noteNotAvailable = false;
    }

    onChildCommentInput(parentNote: number) {
        let noteControlName = parentNote.toString() + '-Aditional'
        let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
        this.noteNotAvailable = false;
        if (!noteInputValue) {
            this.noteNotAvailable = true;
        }
    }

    setViewMode(val: any) {
        this.isView = val;
        this.enableCancelButton = val;
    }

    setEditMode(val: any) {
        this.fileDetail = [];
        this.visibleIndices.add(val);
        this.visibleIndices.add(val + "-save");
        this.visibleIndices.add(val + "-cancel");
        this.visibleIndices.add(val + "-edit");
        this.visibleIndices.add(val + "-editNote");
        this.visibleIndices.add(val + "-addChildNoteClick");
        this.visibleIndices.delete(val + "-addChildNote");
        document.getElementById(val.toString() + '-label').style.display = 'none';
        (<HTMLInputElement>document.getElementById(val.toString() + '-Aditional')).focus();
    }

    setCancelMode(val: any) {
        this.fileDetail = [];
        this.visibleIndices.delete(val);
        this.visibleIndices.delete(val + "-save");
        this.visibleIndices.delete(val + "-cancel");
        this.visibleIndices.delete(val + "-edit");
        this.visibleIndices.delete(val + "-addChildNote");
        this.visibleIndices.delete(val + "-addChildNoteClick");
        this.visibleIndices.delete(val + "-editNote");
    }

    setChildNote(val: any) {
        this.fileDetail = [];
        this.visibleIndices.add(val);
        this.visibleIndices.add(val + "-edit");
        this.visibleIndices.add(val + "-addChildNote");
        this.visibleIndices.add(val + "-saveChildNote");
        this.visibleIndices.add(val + "-cancelChildNote");
        this.visibleIndices.delete(val + "-editNote");
        this.visibleIndices.add(val + "-addChildNoteClick");
        document.getElementById(val.toString() + '-label').style.display = 'none';
        (<HTMLInputElement>document.getElementById(val.toString() + '-Aditional')).focus();
    }

    setCancelChildNote(val: any) {
        this.fileDetail = [];
        this.visibleIndices.delete(val);
        this.visibleIndices.delete(val + "-edit");
        this.visibleIndices.delete(val + "-addChildNote");
        this.visibleIndices.delete(val + "-saveChildNote");
        this.visibleIndices.delete(val + "-cancelChildNote");
        this.visibleIndices.delete(val + "-addChildNoteClick");
        this.getClientNotes();
    }

    iSvalidEventScheduleId(scheduleId): boolean {
        if (scheduleId != "") {
            if (this.clientShiftDetails.filter(option => option.toString() == (scheduleId)).length > 0) {
                return true;
            }
            else {
                return false;
            }
        }
        else {
            return true;
        }
    }

    onShow() {
        this.showMore = !this.showMore;
    }

    togglePanel() {
        this.panelOpenState = !this.panelOpenState
    }

    onExpandText(parentNote: any): void {
        parentNote.isTextExpand = true;
        parentNote.sliceValue = parentNote.comment.length;
    }

    onExpandChildNote(parentNote: any): void {
        parentNote.showAllChiledNote = true;
    }

    onFilterNote(searchValue: string) {
        if (searchValue != '') {
            if (this.filterStatus) {
                this.clientNotes = this.allclientNotes.filter((note: any) =>
                    note.id.toString().toLowerCase().includes(searchValue) && note.isCritical == true
                );
            }
            else {
                this.clientNotes = this.allclientNotes.filter((note: any) =>
                    note.id.toString().toLowerCase().includes(searchValue) && note.isCritical == false
                );
            }
        }
        else {
            this.clientNotes = this.allclientNotes;
        }
    }

    onFiltercriticalNote(event: any) {
        if (event.checked) {
            this.filterStatus = true;
            this.clientNotes = this.allclientNotes.filter((note: any) =>
                note.isCritical == true

            );
        }
        else {
            this.filterStatus = false;
            this.clientNotes = this.allclientNotes;
        }
    }

    onCollepsText(parentNote: any): void {
        parentNote.isTextExpand = false;
        parentNote.sliceValue = 1000;
    }

    fileSelectionChanged(id, event, isAdditionalNote?) {
        const files: FileList = event.target.files;
        if (files.length > 0)
            if (files[0].size / 1024 / 1024 < 5) {
                this.readFile(files[0], id, isAdditionalNote);
            }
            else {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.MaximumUploadFileSizeValidationMessage);
            }
    }

    readFile(file, id, isAdditionalNote?) {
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
                fileType: file.type,
                isDeleted: false

            };
            if (id == 0) {
                if (this.additionalFileDetail.filter(d => d.isDeleted == false).length < 3 && isAdditionalNote) {
                    this.additionalFileDetail.push(fileDetail);
                }
                else if (this.fileDetail.filter(d => d.isDeleted == false).length < 3 && !isAdditionalNote) {
                    this.fileDetail.push(fileDetail);
                }
                else {
                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                }
            }
            else {
                this.clientNotes.forEach(function (item) {
                    if (item.id == id) {
                        if (item.fileDetails.filter(d => d.isDeleted == false).length < 3) {
                            item.fileDetails?.push(fileDetail);
                        }
                        else {
                            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                        }
                    }
                    else {
                        item.childNotes?.forEach(function (childitem) {
                            if (childitem.id == id) {
                                if (childitem.fileDetails.filter(d => d.isDeleted == false).length < 3) {
                                    childitem.fileDetails?.push(fileDetail);
                                }
                                else {
                                    this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.UploadFileSize);
                                }
                            }
                        })
                    }

                });
            }
        }.bind(this);
    }

    removeSelectedFile(file) {
        return file.isDeleted = true;
    }

    removeSelectedFileFromExistingNote(fileDetails, fileName) {
        return fileDetails.find(item => item.originalFileName == fileName).isDeleted = true;
    }

    deleteParentNode(noteId: number, childId: number, isMobileUpload: boolean) {
        if (isMobileUpload == true) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.DeleteRestriction);
        }
        else {
            if (noteId != 0) {
                let modelObject = {
                    message: this.languageFileObject.default.App.Dashboard.ClientManage.DeleteConformMsg,
                    buttonOne: "Yes",
                    buttonTwo: "No"
                }
                const dialogRef = this.confirmationDialog.open(ConfirmationDialogComponent, { data: modelObject, disableClose: true, width: "330px", panelClass: "hcc-cd" });
                dialogRef.afterClosed().toPromise().then((res) => {
                    if (res) {
                        this.deleteNote(noteId, childId);
                    }
                });
            }
            else {
                this.deleteNote(noteId, childId);
            }
        }
    }

    deleteNote(noteId: number, childId: number) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + "Delete";
        const params: any = {
            "ParentNoteId": noteId,
            "ChildNoteId": childId != 0 ? childId : 0
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (childId == 0) {
                            this.specificNote = [];
                        }
                        else {
                            let index = this.specificNote[0].childNotes.findIndex((elm) =>
                                elm.id == childId
                            )
                            this.specificNote[0].childNotes.splice(index, 1)
                        }
                        this.resetValues();
                        this.getClientNotes();
                        this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.App.Dashboard.ClientManage.DeleteSuccessMsg, title: '' });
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

    navigateToShedule(sheduledId: number) {
        if (sheduledId != undefined && sheduledId > 0) {
            const url = this.router.serializeUrl(this.router.createUrlTree(['./dashboard/roster/roster-view-by-resource', { 'shiftId': sheduledId }]));
            window.open(url, '_blank');
        }
    }

    toggle() {
        this.show = !this.show;
        // Change the name of the button.
        this.subParentNoteCriticalStatus = false;
        this.formGroupNotes.get('additionalIsMobileShowStatus').setValue(false);
        if (!this.specificNote[0].isPrivate) {
            this.subParentNotePrivateStatus = false;
        }
        if (this.show)
            this.buttonName = "Hide";
        else
            this.buttonName = "Show";
    }

    getDateTimeView(date) {
        return moment(date).format(Constants.DATE_TIME_WITH_AM_PM);
    }

    setShiftIdMandatory() {
        var selectedCatagory = this.formGroupNotes.get('parentNoteCatagory').value;
        if (selectedCatagory) {
            var categoryId = this.clientNotesCategories.find(r => r.id == selectedCatagory).id;
            if (categoryId === ClientNoteCategory.ShiftNotes || categoryId === ClientNoteCategory.ShiftCancellation) {
                this.formGroupNotes.get('linkShiftId').addValidators(Validators.required);
                this.formGroupNotes.get('linkShiftId').markAsTouched();
                if (categoryId === ClientNoteCategory.ShiftNotes) {
                    this.formGroupNotes.get('additionalIsMobileShowStatus').setValue(true);
                    this.formGroupNotes.get('isMobileShowStatus').setValue(true);
                    this.formGroupNotes.get('isMobileShowStatus').disable();
                }
                else {
                    this.formGroupNotes.get('isMobileShowStatus').enable();
                    this.formGroupNotes.get('isMobileShowStatus').setValue(false);
                    this.formGroupNotes.get('additionalIsMobileShowStatus').setValue(false);
                }
            } else {
                this.formGroupNotes.get('linkShiftId').clearValidators();
                this.formGroupNotes.get('isMobileShowStatus').enable();
                this.formGroupNotes.get('isMobileShowStatus').setValue(false);
                this.formGroupNotes.get('additionalIsMobileShowStatus').setValue(false);

            }
            setTimeout(() => {
                this.formGroupNotes.get('linkShiftId').updateValueAndValidity({ onlySelf: true, emitEvent: false });
            });
        }
        else {
            this.formGroupNotes.get('isMobileShowStatus').enable();
            this.formGroupNotes.get('isMobileShowStatus').setValue(false);
        }
    }

    downloadNotes() {
        this.blockUIService.startBlockUILoader();
        this.applyFilter('download');
        const actionUrl = this.configService.clientNoteController + this.configService.getClientNotesCSV;
        const filterCreatedFromDate = this.filterFormGroup.controls.fromDate.value ? moment(this.filterFormGroup.controls.fromDate.value).utc() : null;
        var toDate = new Date(this.filterFormGroup.controls.toDate.value);
        toDate.setHours(toDate.getHours() + 24);
        const filterCreatedToDate = this.filterFormGroup.controls.toDate.value ? moment(toDate).utc() : null;
        var tempState = _lodash.cloneDeep(this.state);
        tempState.take = 0;
        tempState.skip = 0;
        const params: any = {
            "clientId": this.clientId ? this.clientId : 0,
            "fromDate": filterCreatedFromDate ? filterCreatedFromDate : null,
            "toDate": filterCreatedToDate ? filterCreatedToDate : null,
            ...tempState
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {

                        var csvData = data.returnObject;

                        if (csvData) {
                            this.downloadBase64File('application/octect-stream', csvData.fileContents, 'Client_Notes_' + this.clientId + '.csv');
                        }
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

    downloadBase64File(contentType, base64Data, fileName) {
        const linkSource = `data:${contentType};base64,${base64Data}`;
        const downloadLink = document.createElement("a");
        downloadLink.href = linkSource;
        downloadLink.download = fileName;
        downloadLink.click();
    }

    public getDropdownData() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configService.clientNoteController + this.configService.getClientNotesCreatedBy;
        const filterCreatedFromDate = this.filterFormGroup.controls.fromDate.value ? moment(this.filterFormGroup.controls.fromDate.value).utc() : null;
        let toDate = new Date(this.filterFormGroup.controls.toDate.value);
        toDate.setHours(toDate.getHours() + 24);
        const filterCreatedToDate = this.filterFormGroup.controls.toDate.value ? moment(toDate).utc() : null;
        
        const params: any = {
            "clientId": this.clientId ? this.clientId : 0,
            "fromDate": filterCreatedFromDate ? filterCreatedFromDate : null,
            "toDate": filterCreatedToDate
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.isInitialLoad = false;
                        this.allNoteCreatorsArray = data.returnObject;
                        this.noteCreatorsArray = this.allNoteCreatorsArray;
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

    onDateChange(): void {
        if (this.fromDate && this.toDate) {
            this.getDropdownData();
        }
    }
}
