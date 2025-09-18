import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings } from '@progress/kendo-angular-grid';
import { State,process, GroupDescriptor } from '@progress/kendo-data-query';
import { Candidate } from '../model/candidates';
import { Item } from '../model/item';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../shared/services/global/data.service';
import { Configuration } from '../../../../shared/utilities/configuration';
import { UILoaderService } from '../../../../shared/services/global/ui-loader.service';
import { NotificationHandlerService } from '../../../../shared/services/global/notification.service';
import { FormHandlerService } from '../../../../shared/services/global/form-handler.service';
import { PaginationConfigService } from '../../../../shared/services/global/pagination-config.service';
import { UntypedFormControl, UntypedFormGroup, Validators } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { AddItemsDialogComponent } from '../add-items-dialog/add-items-dialog.component';
import { config } from 'rxjs';
import { AddCandidatesDialogComponent } from '../add-candidates-dialog/add-candidates-dialog.component';
import { Location } from '@angular/common';
import { IReferenceData, ReferenceDataTypes } from '../../../../shared/models/reference-data.model';
import { ItemType } from '../model/item-type';
import { ItemSecondaryFields } from '../model/item-secondary';
import { ItemSecondaryFieldTeritorary } from '../model/item-secondaryfield-teritorary';
import { DynamicStatusDialogComponent } from '../../settings/dynamic-status-dialog/dynamic-status-dialog.component';
import { StatusType } from '../../../../shared/constants/constant';
import { LookupDetails } from '../../incidents/models/lookup.model';

@Component({
  selector: 'app-placement-create',
  templateUrl: './placement-create.component.html',
  styleUrls: ['./placement-create.component.scss']
})
export class PlacementCreateComponent implements OnInit {
    public placementId: number;
    public isCopy: boolean=false;

    public state: State = {
        skip: 0,
        take: 10
    };
    public paginationConfig: PagerSettings;

    public gridDataItem: GridDataResult;
    public itemList: Item[];

    public gridDataCandidates: GridDataResult;
    public candidatesList: Candidate[] = [];
    public gridCandidatesList: Candidate[] = [];

    public form: UntypedFormGroup;
    public isViewMode = false;

    public showCandidate = false;
    public formHeaderAnswersId: number = 0;;
    public formHeaderId: number = 0;;
    public isSaveClicked: boolean = false;
    public placementDynamicForm: UntypedFormGroup;
    public parentId: null;
    public employees: any;
    public businessPartners: any;

    private languageFileObject: any;

    public refList: any;
    public itemTypeList: any[] = Array();

    public statusDetail: LookupDetails;

    constructor(private route: ActivatedRoute
        , private _dataService: DataService
        , private configs: Configuration
        , private blockUIService: UILoaderService
        , private notificationService: NotificationHandlerService
        , private router: Router
        , private formHandlerService: FormHandlerService
        , private paginationService: PaginationConfigService
        , private itemdialog: MatDialog
        , private formsHandler: FormHandlerService
        , private location: Location) {
        this.paginationConfig = this.paginationService.updatePagination();
        this.route.params.subscribe(params => {
            this.placementId = params['placementId'];
            this.isCopy = this.route.snapshot.params['isCopy'] === undefined ? false : this.route.snapshot.params['isCopy'] === 'false' ? false : true;
            this.isViewMode = this.route.snapshot.params['isViewMode'] === undefined ? false : this.route.snapshot.params['isViewMode'] === 'false' ? false : true;
        });
        this.languageFileObject = this.configs.languageFileObject;
    }

    ngOnInit(): void {
        this.getReferenceData();
        this.initForm();
        if (this.placementId !== null && this.placementId !== undefined && !this.isCopy) {
            this.isViewMode = true;
            this.form.disable();
            this.placementDynamicForm.disable();
        }
        if (this.isCopy === true) {
            this.copyPlacementData();
        }
        this.getEmpsnBps();
    }

    getReferenceData() {
        var refData = this.route.snapshot.data['referenceData']['returnObject'];
        if (refData !== null) {
            this.refList = _.sortBy(_.where(refData, { typeId: ReferenceDataTypes.ITEM_TYPES }) as IReferenceData[], 'name');    
            this.bindItemTypeList();
        }
    }

    bindItemTypeList() {

        _.each(this.refList, function (item) {
            var obj = { 'name': item.name, itemTypeId: +item.value };
            this.itemTypeList.push(obj)
        }, this);
    }

    getEmpsnBps() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + "GetEmpBpDetails";
        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.employees = data.returnObject.employees;
                            this.businessPartners = data.returnObject.businessPartners;
                            if (this.isCopy != true) {
                                this.loadPlacementData();
                            }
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

    getallBps() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.businessPartnerController;

        this._dataService.getAllByGet<any>(url)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.businessPartners = data.returnObject;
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
      
    initForm() {
        this.form = new UntypedFormGroup({
            id: new UntypedFormControl(''),
            name: new UntypedFormControl('', Validators.required),
            sequenceNo: new UntypedFormControl({ value: '', disabled: true }),
            itemList: new UntypedFormControl(),
            candidatesList: new UntypedFormControl(),
            businessPartner: new UntypedFormControl(),
            employee: new UntypedFormControl(),
            rosterAdmin: new UntypedFormControl()
        });
        this.placementDynamicForm = new UntypedFormGroup({});
    }

    edit() {
        this.isViewMode = false;
        this.form.enable();
        this.form.get('sequenceNo').disable();
        this.placementDynamicForm.enable();
    }

    loadPlacementData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + "GetPlacementDetailsById";
        var params: any = {
            id: this.placementId == null ? 0 : this.placementId
        };
        this._dataService.getAllByGet<any>(url,params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            if (this.placementId == null) {
                                this.formHeaderAnswersId = (data.returnObject.formHeaderAnswerId != null && data.returnObject.formHeaderAnswerId != undefined) ? data.returnObject.formHeaderAnswerId : 0;
                                this.formHeaderId = (data.returnObject.formHeaderId != null && data.returnObject.formHeaderId != undefined ) ? data.returnObject.formHeaderId : 0;
                            }
                            else {
                                this.bindData(data);
                            }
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

    copyPlacementData() {
        this.blockUIService.startBlockUILoader();
        const url = this.configs.placementController + "CopyPlacement";
        var params: any = {
            id: this.placementId
        };
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        if (!_.isEmpty(data.returnObject)) {
                            this.parentId = data.returnObject.parentId;
                            this.bindData(data);                            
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

    bindData(data: any) {
        this.itemList = data.returnObject.itemList;
        this.gridDataItem = process(this.itemList, this.state);

        this.candidatesList = data.returnObject.candidatesList;

        if (this.candidatesList != null && this.candidatesList.length > 0) {
            this.gridCandidatesList = this.candidatesList.map(x => Object.assign({}, x));
        }
        this.updateCandidatesGrid();
        this.bindFormData(data.returnObject);
        if (this.itemList !== undefined && this.itemList.length > 0) {
            this.showCandidate = true;
        }
        if (this.candidatesList.find(x => x.isAccepted == true) != null) {
            this.employeeAccept = true;
        }
    }

    bindFormData(object: any) {
        this.form.get('id').patchValue(object.id);
        this.form.get('name').patchValue(object.name);
        if (this.isCopy) {
            this.form.get('sequenceNo').patchValue('');
        }
        else {
            this.form.get('sequenceNo').patchValue(object.sequenceNo);
        }
        if (object.employeeId !== null && object.employeeId && this.employees != undefined && this.employees.length > 0) {
            this.form.get('employee').patchValue(this.employees.find(x => x.id == object.employeeId));
        }
        if (object.businessPartnerId !== null && object.businessPartnerId && this.businessPartners != undefined && this.businessPartners.length > 0) {
            this.form.get('businessPartner').patchValue(this.businessPartners.find(x => x.id == object.businessPartnerId));
        }
        if (object.rosterAdminId !== null && object.rosterAdminId && this.employees != undefined && this.employees.length > 0) {
            this.form.get('rosterAdmin').patchValue(this.employees.find(x => x.id == object.rosterAdminId));
        }
        this.form.get('itemList').patchValue(object.itemList);
        this.form.get('candidatesList').patchValue(object.candidatesList);
        this.formHeaderAnswersId = object.formHeaderAnswerId != null ? object.formHeaderAnswerId : 0;
        this.formHeaderId = object.formHeaderId != null ? object.formHeaderId : 0;
        this.statusDetail = object.statusDetail;
    }

    public dataStateChangeItem(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridDataItem = process(this.itemList, this.state);
    }

    public dataStateChangeCandidates(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridDataCandidates = process(this.gridCandidatesList, this.state);
    }

    removeItem(item: Item) {
        if (this.itemList.length == 1 && this.candidatesList.length > 0) {
            this.notificationService.warning({ title: "Warning", customDisplayMsg: "At leaset one item should be there" });
        }
        else {
            this.itemList.forEach((value, index) => {
                if (value.itemId == item.itemId) this.itemList.splice(index, 1);
            });
            if (this.itemList.length > 0) {
                this.showCandidate = true;
            }
            else {
                this.showCandidate = false;
            }
            this.updateCandidatesGrid();
            this.gridDataItem = process(this.itemList, this.state);
            this.form.get('itemList').setValue(this.itemList);  
        }       
    }

    addItems(type: string, dataItem: Item) {
        let editItem;
        let editItemList: Item[] = [];
        if (type == 'edit') {
            editItem = this.itemList.find(x => x.itemId == dataItem.itemId);
            editItemList.push(editItem);
        }
        else if (type == 'add') {
            editItemList = this.itemList;
        }
        const dialogRef = this.itemdialog.open(AddItemsDialogComponent, {            
            data: {
                itemData: editItemList, // item list of placement 
                type: type,
                itemTypeList: this.itemTypeList
            },
            width: '800px',
            height: '100%',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe(result => {            
            if (result !== undefined) {
                if (type == 'add') {
                    for (var r of result) {
                        if (this.itemList === undefined) { this.itemList = []; }
                        this.itemList.push(r);
                    }
                }
                else {
                    this.removeExsistsItems(result);
                }
                
                this.form.get('itemList').setValue(this.itemList);
                this.gridDataItem = process(this.itemList, this.state);
                if (this.itemList.length > 0) {
                    this.showCandidate = true;
                    this.updateCandidatesGrid();
                }
                else {
                    this.showCandidate = false;
                }
            }
        });
    }

    removeExsistsItems(model: Item[]) {
        if (model !== null && model != undefined && model.length > 0) {
            for (var m of model) {
                this.removeElementFromArray(m);
            }
        }
    }

    removeElementFromArray(element: Item) {
        let index = this.itemList.findIndex(x => x.itemId === element.itemId);
        this.itemList.forEach((value, index) => {
            if (value.itemId == element.itemId) this.itemList.splice(index, 1);
        });
        this.itemList.splice(index, 0, element);  
    }

    save() {
        this.isSaveClicked = true;
        if (this.form.valid && this.placementDynamicForm.valid) {
            this.blockUIService.startBlockUILoader();
            const model = this.form.getRawValue();
            let saveObj = this.dataTobeSave(model);
            const url = this.configs.placementController + "SaveObj";
            this._dataService.add<any>(url, saveObj)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    this.isSaveClicked = false;
                    if (data != null) {
                        if (!data.isError) {
                            if (this.placementId == null && this.placementId == undefined) {
                                const urllist = this.router.url.split(';');                                
                                const url = this.router.createUrlTree([urllist[0], { placementId: Number(data.returnObject) }]).toString();
                                this.location.go(url.toString());
                                this.isViewMode = false;
                                this.placementId = Number(data.returnObject);
                                this.loadPlacementData();
                            }
                            if (this.isCopy == true) {
                                const urllist = this.router.url.split(';');
                                const url = this.router.createUrlTree([urllist[0], { placementId: Number(data.returnObject) }]).toString();
                                this.location.go(url.toString());
                                this.isCopy = false;
                                this.notificationService.sucess({ customDisplayMsg: this.languageFileObject.default.Shared.ToastrMessages.Message.SuccessMessageCopy, title: this.languageFileObject.default.Shared.ToastrMessages.Title.Success });
                                this.isViewMode = false;
                                this.placementId = Number(data.returnObject);
                                this.loadPlacementData();
                            }
                            else {
                                this.notificationService.sucess(null);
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
        else {
            this.formsHandler.formValidation(this.form);
            this.formsHandler.formValidation(this.placementDynamicForm);
        }
    }

    dataTobeSave(model: any) {
        var obj = {};
        obj['id'] = (model.id == "" || model.id == null || model.id == undefined) ? 0 : model.id;
        obj['name'] = model.name;
        obj['sequenceNo'] = model.sequenceNo == "" ? 0 : model.sequenceNo;
        obj['itemList'] = model.itemList;
        obj['parentId'] = this.parentId;
        obj['employeeId'] = model.employee != null && model.employee != undefined ? model.employee.id:null;
        obj['businessPartnerId'] = model.businessPartner != null && model.businessPartner != undefined ? model.businessPartner.id : null;
        obj['rosterAdminId'] = model.rosterAdmin != null && model.rosterAdmin != undefined ? model.rosterAdmin.id : null;
        //if (model && model.candidatesList) {
        //    model.candidatesList.forEach(s => {
        //        s.itemList = [];
        //        s.hccTEmployeeItem = [];
        //        s.employeeName = null;
        //    });
        //}
        obj['candidatesList'] = model.candidatesList;
        const dynamicFormData = this.formHandlerService.refineFormData(this.placementDynamicForm.getRawValue());
        if (dynamicFormData != null && dynamicFormData != undefined) {
            dynamicFormData['id'] = this.formHeaderAnswersId;
            obj['dynamicFormResponse'] = dynamicFormData;
        }

        return obj;
    }

    public employeeAccept = false;

    acceptCandidate(candidate: Candidate) {
        candidate.isAccepted = true;
        this.employeeAccept = true;   
        let uc = this.candidatesList.find(x => x.employeeId == candidate.employeeId);
        uc.isAccepted = true;
    }

    deselectCandidate(candidate: Candidate) {
        candidate.isAccepted = false;
        this.employeeAccept = false;
        let uc = this.candidatesList.find(x => x.employeeId == candidate.employeeId);
        uc.isAccepted = false;
    }

    removeCandidate(dataItem: Candidate) {
        this.candidatesList.forEach((value, index) => {
            if (value.employeeId == dataItem.employeeId) this.candidatesList.splice(index, 1);
        });
        this.gridCandidatesList.forEach((value, index) => {
            if (value.employeeId == dataItem.employeeId) this.gridCandidatesList.splice(index, 1);
        });
        this.gridDataCandidates = process(this.gridCandidatesList, this.state);
        this.form.get('candidatesList').setValue(this.candidatesList);  
    }

    updateCandidatesGrid() {
        let list: Candidate[] = [];
        if (this.candidatesList !== null && this.candidatesList.length > 0) {
            list = this.candidatesList.map(x => Object.assign({}, x));
        }

        for (var l of list) {
            let itemL: Item[] = [];
            itemL = l.itemList.map(x => Object.assign({}, x));
            l.itemList = itemL;
            for (var i of itemL) {
                let secL: ItemSecondaryFields[] = [];
                secL = i.secondaryList.map(x => Object.assign({}, x));
                i.secondaryList = secL;
                for (var s of secL) {
                    let terL: ItemSecondaryFieldTeritorary[] = [];
                    terL = s.teritoraryList.map(x => Object.assign({}, x));
                    s.teritoraryList = terL; 
                }
            }
        }
        
        this.gridCandidatesList = [];
        for (var c of list) {
            this.setCandidateStatus(c);
        }
        this.form.get('candidatesList').setValue(this.candidatesList);
        this.gridDataCandidates = process(this.gridCandidatesList, this.state);        
    }

    addCandidates() {
        const dialogRef = this.itemdialog.open(AddCandidatesDialogComponent, {
            data: {
                candidatesData: this.candidatesList, // candidates list of placement 
            },
            maxWidth: '600px'
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {
                for (var r of result) {
                    if (this.candidatesList === undefined) { this.candidatesList = []; }
                    this.candidatesList.push(r);
                }
                //this.candidatesList.push(result);
                this.updateCandidatesGrid();
                this.form.get('candidatesList').setValue(this.candidatesList);
                this.gridDataCandidates = process(this.gridCandidatesList, this.state);
            }
        });
    }

    setCandidateStatus(selectedCandidate: Candidate) {
        let ilist = selectedCandidate.itemList;
        
        let list: Item[] = [];
        let newCandidateItemList: Item[] = [];
        for (var i of this.itemList) {
            var obj = ilist.find(x => x.itemId == i.itemId);   
            if (obj != null) {
                let index: any = [];
                for (var cs of obj.secondaryList) {
                    var exists = i.secondaryList.find(x => x.secondaryFieldId == cs.secondaryFieldId && x.isSelected == true);
                    if (exists == null) {
                        index.push(obj.secondaryList.findIndex(x => x.secondaryFieldId === cs.secondaryFieldId));                        
                    }
                    let indext: any = [];
                    for (var ct of cs.teritoraryList) {
                        var existsT = exists.teritoraryList.find(x => x.teritoraryFieldId == ct.teritoraryFieldId && x.isSelected == true);
                        if (existsT == null) {
                            indext.push(cs.teritoraryList.findIndex(x => x.teritoraryFieldId === ct.teritoraryFieldId))
                        }
                    }
                    for (var ind of indext) {
                        cs.teritoraryList.splice(ind, 1);
                    }
                }
                for (var ind of index) {
                    obj.secondaryList.splice(ind, 1);
                }
                list.push(obj);
            }
            else {
                newCandidateItemList.push(i);
            }
        }
        let employeeStatus: number = 0;
        for (var i of this.itemList) {
            let status: number = 0;
            var item = list.find(x => x.itemId == i.itemId);
            if (item != null) {
                for (var s of i.secondaryList) {
                    if (s.isSelected == true) {
                        var ss = item.secondaryList.find(x => x.secondaryFieldId == s.secondaryFieldId);
                        if (ss != null) {
                            ss.sEmpStatus = true;
                            ss.sEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Completed;
                            for (var t of s.teritoraryList) {                                
                                if (t.isSelected == true) {
                                    var tt = ss.teritoraryList.find(x => x.teritoraryFieldId == t.teritoraryFieldId);
                                    if (tt != null) {
                                        tt.tEmpStatus = true;
                                        tt.tEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Completed;                                     
                                    }
                                    else {
                                        var newter = s.teritoraryList.find(x => x.teritoraryFieldId == t.teritoraryFieldId);
                                        if (newter != null) {
                                            newter.tEmpStatus = false;
                                            newter.tEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete; 
                                            if (ss.teritoraryList != undefined) {
                                                ss.teritoraryList.push(newter);
                                            }
                                            else {
                                                ss.teritoraryList = [];
                                                ss.teritoraryList.push(newter);
                                            }
                                        }
                                        status =status + 1;                                        
                                    }
                                }

                            }
                        }
                        else {
                            var newsec = i.secondaryList.find(x => x.secondaryFieldId == s.secondaryFieldId);
                            if (newsec != null) {
                                newsec.sEmpStatus = false;
                                newsec.sEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
                                for (var addt of newsec.teritoraryList) {
                                    addt.tEmpStatus = false;
                                    addt.tEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
                                }
                                if (item.secondaryList != undefined) {
                                    item.secondaryList.push(newsec);
                                }
                                else {
                                    item.secondaryList = [];
                                    item.secondaryList.push(newsec);
                                }
                            }
                            status =status + 1;                          
                        }
                    }
                    else {
                        continue;
                    }
                }
            }
            else {
                var newItem = newCandidateItemList.find(x => x.itemId == i.itemId);
                for (var s of newItem.secondaryList) {
                    s.sEmpStatus = false;
                    s.sEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
                    for (var t of s.teritoraryList) {
                        t.tEmpStatus = false;
                        t.tEmpStatusLbl = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
                    }
                }
                status=status + 1;        
                employeeStatus = employeeStatus+1;
                //break;
            }

            if (status == 0 && item != null) {
                item.itemStatus = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Completed;
                item.success = true;
            }
            else if (item != null) {
                item.itemStatus = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
                item.success = false;
                employeeStatus = employeeStatus + 1;
            }
        }
        if (employeeStatus == 0) {
            selectedCandidate.itemStatus = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.Completed;
            selectedCandidate.success = true;
        }
        else {
            selectedCandidate.itemStatus = this.languageFileObject.default.App.Dashboard.Placement.PlacementStatus.InComplete;
            selectedCandidate.success = false;
        }
        if (list != null && list.length > 0) {
            let concatList: Item[] = [];
            concatList =  list.concat(newCandidateItemList);
            selectedCandidate.itemList = [];
            selectedCandidate.itemList = concatList;
        }
        else {
            selectedCandidate.itemList = [];
            selectedCandidate.itemList = newCandidateItemList;
        }
        this.gridCandidatesList.push(selectedCandidate);
    }

    navigateToRoute() {
        this.router.navigate(['./dashboard/placement']);
    }

    public rowCallback = (args) => ({
        'hide-row': !args.dataItem.isSelected
    });

   // #region update status dialog
   updateStatus() {
       const dialogRef = this.itemdialog.open(DynamicStatusDialogComponent, {
            data: {
               id: this.placementId,
               currentStatusId: this.statusDetail != undefined ? this.statusDetail.value : 0,
               statusTypeId: StatusType.Placement
            },
            width: '500px',
            height: '100%',
            position: { right: '0', top: '0' }
        });

        dialogRef.afterClosed().subscribe(result => {
            if (result !== undefined) {
                this.statusDetail = result;
            }
        });
    }
   //#endregion
}
