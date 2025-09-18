import { Component, OnDestroy, OnInit, ViewChild, ElementRef, Input } from '@angular/core';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { State } from '@progress/kendo-data-query/dist/npm/state';
import moment from 'moment';
import * as _ from 'underscore';
import { Constants, GlobalFilters, ImageUploadRestrictions } from 'src/shared/constants/constant';
import { DataService } from 'src/shared/services/global/data.service';
import { NotificationHandlerService } from 'src/shared/services/global/notification.service';
import { PaginationConfigService } from 'src/shared/services/global/pagination-config.service';
import { StorageUserDetailsHandlerService } from 'src/shared/services/global/storageuserdetailshandler';
import { UILoaderService } from 'src/shared/services/global/ui-loader.service';
import { Configuration } from 'src/shared/utilities/configuration';
import { Subject, Subscription } from 'rxjs';
import { finalize, debounceTime, distinctUntilChanged } from 'rxjs/operators';
import { PageChangeEvent } from '@progress/kendo-angular-grid';
import { ConfirmationDialogComponent } from 'src/shared/components/confirmation-dialog/confirmation-dialog.component';
import * as _lodash from 'lodash';

@Component({
    selector: 'app-employee-notes',
    templateUrl: './employee-notes.component.html',
    styleUrls: ['./employee-notes.component.scss']
})
export class EmployeeNotesComponent implements OnInit, OnDestroy {
    @Input() currentEmployee: any;
    public imageRestrictions: string = ImageUploadRestrictions;
    private languageFileObject: any;
    public state: State;
    public globalSearchPlaceholder = '';
    public employeeId: number;
    public formGroupNotes: UntypedFormGroup;
    private formControlNames = ['id', 'parentNoteComment', 'parentNoteCatagory', 'assignedClients', 'fileDetail'];
    public clientList: any;
    public filterFormGroup: UntypedFormGroup;
    public allEmployeeNotes: any[] = [];
    public employeeNotes: any[] = [];
    public allNoteCreatorsArray = [];
    public noteCreatorsArray = [];
    public total = 0;
    public specificNote = [];
    public isViewMode: boolean = false;
    public isPrivateDisabled: boolean = false;
    public subParentNotePrivateStatus: boolean = false;
    public parentNotePrivateStatus: boolean = false;
    public parentNoteCriticalStatus: boolean = false;
    public subParentNoteCriticalStatus: boolean = false;
    public showSpecificNote: boolean = false;
    public filterEmployeeNotesCategories: any[] = [];
    public visibleIndices = new Set<string>();
    public visibleButton = new Set<string>();
    public isOpened: boolean = false;
    public fromDate = new Date();
    public toDate = new Date();
    public employeeNoteCategories: any[] = [];
    public allEmployeeNoteCategories = [];
    public defaultOption = { name: 'All', id: '-1' };
    public fileDetail: any[] = [];
    public show: boolean = false;
    public buttonName: any = 'Show';
    public noteNotAvailable: boolean = false;
    public contentId = "content-1";
    public categoriesPlaceHolder = {
        name: 'Select Category',
        value: null
    };
    public additionalFileDetail: any[] = [];
    public isViewShiftNotesAllowed: boolean = false;
    public isEditShiftNotesAllowed: boolean = false;
    public isAddShiftNotesAllowed: boolean = false;
    public isPrivateShiftNotesAllowed: boolean = false;
    public isPrivateChecked: boolean = false;
    public isFilterApplied: boolean = false;
    private searchSubscription: Subscription;
    public readonly searchSubject = new Subject<string | undefined>();
    @ViewChild('searchField') searchField: ElementRef;

    constructor(private _dataService: DataService, private router: Router, private route: ActivatedRoute,
        private notificationService: NotificationHandlerService,
        private blockUIService: UILoaderService,
        private storageHandler: StorageUserDetailsHandlerService,
        public paginationService: PaginationConfigService,
        private confirmationDialog: MatDialog,
        private configs: Configuration) {
        this.employeeId = this.route.snapshot.params['id'] != undefined ? this.route.snapshot.params['id'] : 0;
        this.imageRestrictions = this.configs.imageUploadRestrictions;
        this.languageFileObject = this.configs.languageFileObject;
        this.state = paginationService.state;
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        this.state.take = 20;
        this.globalSearchPlaceholder = GlobalFilters.Search + GlobalFilters.EmployeeNotes.join(', ');
    }


    ngOnInit(): void {
        this.initializeFormControls();
        this.defaultFilter();
        if (this.employeeId) {
            this.getEmployeeNotes();
            this.getEmployeeClients();
        }
  
        this.getEmployeeNoteCategories();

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

    public invokeGlobalSearch(event) {
        this.isFilterApplied = false;
        this.filterFormGroup.reset();
        this.state.filter.filters = [];
        this.state.filter.logic = 'and';
        if (event.length > 0) {
            this.state.filter.filters = [
                {
                    field: "Comment",
                    value: event,
                    operator: "contains"
                },
                {
                    field: 'IsDeleted',
                    value: false,
                    operator: "eq"
                }
            ];
        }
        this.getEmployeeNotes();
    }

    fileSelectionChanged(id, event, isAdditionalNote?) {
        const files: FileList = event.target.files;
        if (files.length > 0)
            if (files[0].size / 1024 / 1024 < 5) {
                this.readFile(files[0], id, isAdditionalNote);
            }
            else {
                this.notificationService.error(this.languageFileObject.default.App.Dashboard.Employee.EmployeeNotes.MaximumUploadFileSizeValidationMessage);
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
                this.employeeNotes.forEach(function (item) {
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

    public _filterCategory(value: string) {
        this.employeeNoteCategories = this.allEmployeeNoteCategories.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
    }

    public toggleFilterisDeleted(event) {
        this.filterFormGroup.get('isDeleted').setValue(event.checked)
    }

    public _filterCreatorId(value: string) {
        this.noteCreatorsArray = this.allNoteCreatorsArray.filter(
            (s) => s.name.toLowerCase().indexOf(value.toLowerCase()) !== -1
        );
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

    onChildCommentInput(parentNote: number) {
        let noteControlName = parentNote.toString() + '-Aditional'
        let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
        this.noteNotAvailable = false;
        if (!noteInputValue) {
            this.noteNotAvailable = true;
        }
    }

    addChildComment(parentNote: number) {
        let employeeNote: any = {};
        let noteControlName = parentNote.toString() + '-Aditional';
        let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
        this.noteNotAvailable = false;
        if (!noteInputValue) {
            this.noteNotAvailable = true;
            return;
        }
        employeeNote.ParentNodeId = parentNote;
        employeeNote.employeeId = this.employeeId;
        employeeNote.comment = noteInputValue;
        employeeNote.childNoteNumber = 0;
        employeeNote.formatedChildNoteId = null;
        employeeNote.sliceValue = null;
        employeeNote.showAllChiledNote = null;
        employeeNote.isTextExpand = null;
        employeeNote.ClientNoteCategoryId = this.employeeNotes.find(x => x.id === parentNote).employeeNoteCategory.id;
        employeeNote.FileDetails = this.additionalFileDetail == null ? [] : this.additionalFileDetail;
        this.saveEmployeeNote(employeeNote);
        this.setCancelChildNote(parentNote);
        this.getEmployeeNotes();
        this.additionalFileDetail = [];
    }

    setCancelChildNote(val: any) {
        this.fileDetail = [];
        this.visibleIndices.delete(val);
        this.visibleIndices.delete(val + "-edit");
        this.visibleIndices.delete(val + "-addChildNote");
        this.visibleIndices.delete(val + "-saveChildNote");
        this.visibleIndices.delete(val + "-cancelChildNote");
        this.visibleIndices.delete(val + "-addChildNoteClick");
        this.getEmployeeNotes();
    }

    removeSelectedFileFromExistingNote(fileDetails, fileName) {
        return fileDetails.find(item => item.originalFileName == fileName).isDeleted = true;
    }

    getDateTimeView(date) {
        return moment(date).format(Constants.DATE_TIME_WITH_AM_PM);
    }

    getEmployeeNoteById(id: any) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController + "getEmployeeNoteById";
        var params: any = {
            id: id == null ? 0 : id
        };
        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        if (!_.isEmpty(data.returnObject)) {
                            this.bindFormData(data.returnObject);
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
    bindFormData(data: any) {
        this.formGroupNotes.get('id').patchValue(data.id);
        this.formGroupNotes.get('parentNoteComment').patchValue(data.comment);
        this.formGroupNotes.get('parentNoteCatagory').patchValue(data.employeeNoteCategoryId);
        const savedClients = [];
        _.each(data.assignedClients, function (obj) {
            let filteredClient = this.clientList.filter(f => f.id === obj);
            const tmpObj = { value: String(filteredClient[0].clientId), name: filteredClient[0].clientName };
            if (filteredClient !== null && filteredClient.length > 0) {
                savedClients.push(tmpObj);
            }
        }, this);
        this.formGroupNotes.get('assignedClients').patchValue(savedClients);
        this.fileDetail = data.fileDetails;
    }


    getEmployeeNotes() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController + this.configs.getEmployeeNotes;
        const filterCreatedFromDate = this.filterFormGroup.controls.fromDate.value ? moment(this.filterFormGroup.controls.fromDate.value).utc() : null;
        var toDate = new Date(this.filterFormGroup.controls.toDate.value);
        toDate.setHours(toDate.getHours() + 24);
        const filterCreatedToDate = this.filterFormGroup.controls.toDate.value ? moment(toDate).utc() : null;

        const params: any = {
            "employeeId": this.employeeId ? this.employeeId : 0,
            "fromDate": filterCreatedFromDate ? filterCreatedFromDate : null,
            "toDate": filterCreatedToDate ? filterCreatedToDate : null,
            ...this.state
        };
        this._dataService.getAllByPost<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.allEmployeeNotes = data.returnObject.data[0];
                        this.employeeNotes = this.allEmployeeNotes;
                        this.allNoteCreatorsArray = data.returnObject.data[1];
                        this.noteCreatorsArray = this.allNoteCreatorsArray;
                        this.total = data.returnObject.total;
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

    getEmployeeClients() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController + this.configs.getEmployeeClients;
        const params: any = {
            "employeeId": this.employeeId
        };

        this._dataService.getAllByGet<any>(actionUrl, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.clientList = data.returnObject;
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

    public openNote(item) {
        this.specificNote = [];
        this.isViewMode = false;
        if (item) {
            this.checkIsDeleted(item)
            if (item.childNotes) {
                item.childNotes.map((data) => {
                    this.checkIsDeleted(data)
                })
            }
            this.showSpecificNote = true;
            this.specificNote.push(item);
        }
        else {
            this.showSpecificNote = false;
        }
    }

    removeSelectedFile(file) {
        return file.isDeleted = true;
    }


    public onPageChange(state: PageChangeEvent): void {
        this.state.skip = state.skip;
        this.state.take = state.take;
        this.getEmployeeNotes();
    }

    public checkIsDeleted(data) {
        if (data.isDeleted) {
            this.isViewMode = true;
        }
    }

    generateDynamicControlls() {
        _.each(this.employeeNotes, function (note, i) {
            if (!this.formGroupNotes.get(note.id.toString())) {
                this.formGroupNotes.addControl(note.id.toString(), new UntypedFormControl({ value: '', disabled: false }, [Validators.required]))
            }
            else {
                this.formGroupNotes.get(note.id.toString()).setValue('');
                this.formGroupNotes.get(note.id.toString()).markAsUntouched();
            }
        }, this);
    }


    private initializeFormControls() {
        this.formGroupNotes = new UntypedFormGroup({});
        _.each(this.formControlNames, function (controlName, i) {
            if (controlName === 'assignedClients') {
                this.formGroupNotes.addControl(controlName, new UntypedFormControl({ value: false, disabled: false }));
            }
            else {
                this.formGroupNotes.addControl(controlName, new UntypedFormControl({ value: null, disabled: false }, [Validators.required]));
            }
        }, this);

        let pastDate = (moment().subtract(30, 'days')).startOf('day').toDate();
        let today = moment(new Date()).startOf('day').toDate();

        this.filterFormGroup = new UntypedFormGroup({
            clientId: new UntypedFormControl(null),
            fromDate: new UntypedFormControl(pastDate),
            toDate: new UntypedFormControl(today),
            creatorId: new UntypedFormControl(null),
            employeeNoteCategoryId: new UntypedFormControl(),
            isDeleted: new UntypedFormControl(false)
        });
    }

    getEmployeeNoteCategories() {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController + this.configs.getEmployeeNoteCategories;

        this._dataService.getAllByGet<any>(actionUrl)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.employeeNoteCategories = data.returnObject;
                        this.allEmployeeNoteCategories = data.returnObject;
                        this.filterEmployeeNotesCategories = [this.defaultOption].concat(this.employeeNoteCategories);
                        this.filterFormGroup.controls['EmployeeNoteCategoryId'].patchValue([this.defaultOption]);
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

    addupdateComment(valueType: number, subNoteId: number, fileDetails: [], isMobileUpload: boolean, isParentNoteUpdate: boolean) {
        if (isMobileUpload == true) {
            this.notificationService.error(this.languageFileObject.default.App.Dashboard.ClientManage.DeleteRestriction);
        }
        else {
            let employeeNote: any = {};
            let noteControlName = valueType == 1 ? subNoteId.toString() + '-Aditional' : subNoteId.toString() + '-c';
            let noteInputValue = (<HTMLInputElement>document.getElementById(noteControlName.toString())).value;
            employeeNote.id = subNoteId;
            employeeNote.employeeId = this.employeeId;
            employeeNote.comment = noteInputValue;
            let clientsAssigned = this.specificNote[0].employeeNoteClients.map(({ clientId }) => Number(clientId));
            employeeNote.AssignedClients = clientsAssigned;
            employeeNote.FileDetails = fileDetails == null ? [] : fileDetails;
            this.saveEmployeeNoteEdit(employeeNote, subNoteId);
            this.setCancelMode(subNoteId);
        }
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
        let employeeNote: any = {};
        let comment = this.formGroupNotes.get('parentNoteComment').value;
        employeeNote.ParentNodeId = parentNoteId == 0 ? null : parentNoteId;
        employeeNote.employeeId = this.employeeId;
        employeeNote.comment = comment;
        employeeNote.childNoteNumber = 0;
        employeeNote.formatedChildNoteId = null;
        employeeNote.sliceValue = null;
        let tmpAssignedClients = this.formGroupNotes.get('assignedClients').value;
        if (tmpAssignedClients && tmpAssignedClients != null && tmpAssignedClients.length > 0) {
            employeeNote.AssignedClients = tmpAssignedClients.map(({ clientId }) => Number(clientId));
        }
        employeeNote.EmployeeNoteCategoryId = this.formGroupNotes.get('parentNoteCatagory').value;
        employeeNote.FileDetails = this.fileDetail;
        this.saveEmployeeNote(employeeNote);
    }

    resetValues() {
        this.formGroupNotes.get('parentNoteComment').setValue('');
        this.formGroupNotes.get('parentNoteCatagory').setValue(null);
        this.formGroupNotes.get('assignedClients').setValue(null);
        this.formGroupNotes.get('parentNoteComment').markAsUntouched();
        this.formGroupNotes.get('parentNoteCatagory').markAsUntouched();
        this.fileDetail = [];
        const inputElement = document.getElementById("text") as HTMLInputElement;
        const inputEvent = new Event("input", {
            bubbles: true,
            cancelable: true
        });
        inputElement.dispatchEvent(inputEvent);
        this.noteNotAvailable = false;
    }

    toggle() {
        this.show = !this.show;
        if (this.show)
            this.buttonName = "Hide";
        else
            this.buttonName = "Show";
    }

    downloadNotes() {
        this.blockUIService.startBlockUILoader();
        this.applyFilter('download');
        const actionUrl = this.configs.employeeNoteController + "ExportEmployeeNotes";
        const filterCreatedFromDate = this.filterFormGroup.controls.fromDate.value ? moment(this.filterFormGroup.controls.fromDate.value).utc() : null;
        var toTade = new Date(this.filterFormGroup.controls.toDate.value);
        toTade.setHours(toTade.getHours() + 24);
        const filterCreatedToDate = this.filterFormGroup.controls.toDate.value ? moment(toTade).utc() : null;
        var tempState = _lodash.cloneDeep(this.state);
        tempState.take = 0;
        tempState.skip = 0;
        const params: any = {
            "EmployeeId": this.employeeId ? this.employeeId : 0,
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
                            this.downloadBase64File('application/octect-stream', csvData.fileContents, 'Employee_Notes_' + this.employeeId + '.csv');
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

    public searchFilter(event) {
        this.searchSubject.next(event);
    }

    saveEmployeeNote(employeeNote) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController;
        this._dataService.getAllByPost<any>(actionUrl, employeeNote)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        this.show = false;
                        let savedNote = data.returnObject;
                        this.resetValues();
                        this.getEmployeeNotes();
                        this.notificationService.sucess(null);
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

    saveEmployeeNoteEdit(clientNote, subNoteId: number) {
        this.blockUIService.startBlockUILoader();
        const actionUrl = this.configs.employeeNoteController;
        this._dataService.getAllByPost<any>(actionUrl, clientNote)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        let savedNote = data.returnObject;
                        this.resetValues();
                        this.getEmployeeNotes();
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

    public applyFilter(mode: string) {
        this.searchField.nativeElement.value = '';
        let nestedFilters = [];
        let categoryFilterArray = [];
        let clientFilterArray = [];
        let creatorFilterArray = [];
        this.specificNote = [];
        this.state.skip = 0;
        this.state.take = 20;
        this.isOpened = false;
        if (this.filterFormGroup.controls.employeeNoteCategoryId.value) {
            let categoryAllOptionContains = this.filterFormGroup.controls.employeeNoteCategoryId.value?.find(r => r.id == -1);
            if (!categoryAllOptionContains) {
                this.filterFormGroup.controls.employeeNoteCategoryId.value.forEach((item) => {
                    categoryFilterArray.push({ field: 'EmployeeNoteCategoryId', value: item.id, operator: "eq" })
                })
                nestedFilters.push({ logic: 'or', filters: categoryFilterArray })
            }
        }

        if (this.filterFormGroup.controls.clientId.value) {

            this.filterFormGroup.controls.clientId.value.forEach((item) => {
                let tmpClientName = this.clientList.find(a => a.clientId == item.clientId)
                if (tmpClientName) {
                    clientFilterArray.push({ field: 'ClientNames', value: tmpClientName.clientName.replace('(Inactive)', '').trim(), operator: "contains" })
                }
            });
            if (clientFilterArray.length > 0) {
                nestedFilters.push({ logic: 'or', filters: clientFilterArray });
            }
        }
        nestedFilters.push({ field: 'IsDeleted', value: this.filterFormGroup.controls.isDeleted.value, operator: "eq" })
        if (this.filterFormGroup.controls.creatorId.value && this.filterFormGroup.controls.creatorId.value != "-1") {
            creatorFilterArray.push({ field: 'UpdatedBy', value: this.filterFormGroup.controls.creatorId?.value, operator: "eq" });
            creatorFilterArray.push({ field: 'CreatedBy', value: this.filterFormGroup.controls.creatorId?.value, operator: "eq" });
            nestedFilters.push({ logic: 'or', filters: creatorFilterArray });
        }
        this.state.filter = { filters: nestedFilters, logic: 'and' }
        if (this.filterFormGroup.controls.employeeNoteCategoryId.value || this.filterFormGroup.controls.creatorId.value || this.filterFormGroup.controls.isDeleted.value) {
            this.isFilterApplied = true;
        } else {
            this.isFilterApplied = false;
        }
        if (mode == 'filter') {
            this.getEmployeeNotes();
        }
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
        const actionUrl = this.configs.employeeNoteController + "Delete";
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
                        this.getEmployeeNotes();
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
        this.filterFormGroup.get('fromDate').setValue(pastDate);
        this.filterFormGroup.get('toDate').setValue(today);
        this.filterFormGroup.get('employeeNoteCategoryId').setValue([this.defaultOption]);
        this.filterFormGroup.get('clientId').setValue(null);
        this.filterFormGroup.get('isDeleted').setValue(false);
        this.defaultFilter();
        this.isOpened = false;
        this.getEmployeeNotes();
    }

    toggleFilterModal() {
        this.isOpened = !this.isOpened;
    }
}
