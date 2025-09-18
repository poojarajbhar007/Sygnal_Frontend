
import { Component, EventEmitter, Inject, OnInit } from '@angular/core';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { ActivatedRoute, Router } from '@angular/router';
import { DataStateChangeEvent, GridDataResult, PagerSettings, SelectableMode, SelectableSettings } from '@progress/kendo-angular-grid';
import { State, process, GroupDescriptor } from '@progress/kendo-data-query';
import { finalize } from 'rxjs/operators';
import * as _ from 'underscore';
import { DataService } from '../../../../../shared/services/global/data.service';
import { FormHandlerService } from '../../../../../shared/services/global/form-handler.service';
import { NotificationHandlerService } from '../../../../../shared/services/global/notification.service';
import { PaginationConfigService } from '../../../../../shared/services/global/pagination-config.service';
import { UILoaderService } from '../../../../../shared/services/global/ui-loader.service';
import { Configuration } from '../../../../../shared/utilities/configuration';

@Component({
    selector: 'form-fields-dialog',
    templateUrl: './form-fields-dialog.component.html'
})

export class FormFieldsDialogComponent implements OnInit {

    public fieldList: any[] = [];
    public selectedDynamicFieldList: any[] = [];
    public selectedStaticFieldList: any[] = [];
    public gridData: GridDataResult;
    public state: State = {
        skip: 0,
        take: 10,
        group: [{ field: 'isDynamic' }]
    };
    public paginationConfig: PagerSettings;
    onAdd = new EventEmitter();
    private languageFile: any;
    public groups: GroupDescriptor[] = [{ field: "isDynamic" }];
    public isAllChecked = false;
    public isAdvancedSearchEnabled = false;
    public advancedSearchCriteria: any;
    public staticSearchCriteria: any;

    constructor(private route: ActivatedRoute, private blockUIService: UILoaderService, private router: Router, private formHandlerService: FormHandlerService,
        public dialogRef: MatDialogRef<FormFieldsDialogComponent>, @Inject(MAT_DIALOG_DATA) public data: any, private notificationService: NotificationHandlerService,
        private configs: Configuration, private _dataService: DataService, private paginationService: PaginationConfigService,
    ) {
        this.languageFile = configs.languageFileObject;
        this.paginationConfig = this.paginationService.updatePagination();
    }

    ngOnInit(): void {

        this.loadFormFieldList();
    }

    public dataStateChange(state: DataStateChangeEvent): void {
        this.state = state;
        this.gridData = process(this.fieldList, this.state);
    }

    public groupChange(groups: GroupDescriptor[]): void {
        this.groups = groups;
        this.loadProducts();
    }

    private loadProducts(): void {
        this.gridData = process(this.fieldList, { group: this.groups });
    }

    loadFormFieldList() {

        this.blockUIService.startBlockUILoader();
        const url = this.configs.backgroundTaskController + "GetEmployeeFormFields";
        var params: any = {};
        this._dataService.getAllByGet<any>(url, params)
            .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
            .subscribe(data => {
                if (data != null) {
                    if (!data.isError) {
                        //Bind grid data
                        const response = data.returnObject;
                        if (!_.isEmpty(response)) {
                            this.fieldList = response;
                            this.gridData = process(this.fieldList, this.state);
                        }
                    }
                    else {
                        this.notificationService.error(data.messages[0].description);
                    }
                }
            },
            error => () => {
                console.log('error');
                this.notificationService.error(null);
            });
    }

    public selectFields(data: any) {
        if (data.isSelected) {
            data.isSelected = false;
            this.isAllChecked = false;
            //removes field selection
            if (data.isDynamic) {
                this.selectedDynamicFieldList = _.reject(this.selectedDynamicFieldList, function (s) { return s == data.fieldId; });
            }
            else {
                this.selectedStaticFieldList = _.reject(this.selectedStaticFieldList, function (s) { return s == data.fieldName; });
            }
        }
        else {
            data.isSelected = true;
            if (data.isDynamic) {
                this.selectedDynamicFieldList.push(data.fieldId);
            }
            else {
                this.selectedStaticFieldList.push(data.fieldName);
            }
        }
    }

    selectAllFields(data: any) {
        this.selectedStaticFieldList = [];
        this.selectedDynamicFieldList = [];

        if (data && data.target.checked) {

            _.each(this.fieldList, function (field) {
                field.isSelected = true;
                if (field.isDynamic) {
                    this.selectedDynamicFieldList.push(field.fieldId);
                }
                else {
                    this.selectedStaticFieldList.push(field.fieldName);
                }
            }, this)
        }
        else if (data && !data.target.checked){           
            _.each(this.fieldList, function (field) {
                field.isSelected = false;
            }, this)
        }
    }

    private bindSaveData() {
        
        let saveObj = {};
        saveObj['employeeDynamicDownloadableFields'] = this.selectedDynamicFieldList;
        saveObj['employeeStaticDownloadableFields'] = this.selectedStaticFieldList;
        saveObj['employeeStaticFieldSearchCriteria'] = [];
        if (this.isAdvancedSearchEnabled)
            saveObj['employeeDynamicFieldSearchCriteria'] = this.advancedSearchCriteria;

        if (!_.isEmpty(this.staticSearchCriteria) && this.staticSearchCriteria.filters.length > 0) {
            let staticFilters: any[] = [];
            _.each(this.staticSearchCriteria.filters, function (filter) {
                staticFilters.push({ fieldName: filter.field, fieldValue: filter.value });
            }, this)
            saveObj['employeeStaticFieldSearchCriteria'] = staticFilters;
        }
        return saveObj;
    }

    public downloadTeamMemberRecords() {
        if (this.selectedDynamicFieldList.length == 0 && this.selectedStaticFieldList.length == 0) {
            this.notificationService.error(this.languageFile.default.App.Dashboard.Employee.NoFieldChosenErrorMsg);
        }
        else {
            let saveData = this.bindSaveData();

            this.blockUIService.startBlockUILoader();
            const url = this.configs.backgroundTaskController + "DownloadEmployee";

            this._dataService.add<any>(url, saveData)
                .pipe(finalize(() => this.blockUIService.stopBlockUILoader()))
                .subscribe(data => {
                    if (data != null) {
                        if (!data.isError) {
                            this.dialogRef.close({ event: 'Cancel' });
                            this.notificationService.sucess({ customDisplayMsg: this.languageFile.default.Shared.ToastrMessages.Title.SuccessfullyDownloaded, title: "" });
                        }
                        else {
                            this.notificationService.error(data.messages[0].description);
                        }
                    }
                },
                error => () => {
                    console.log('error');
                    this.notificationService.error(null);
                });
        }
    }

    closeDialog(data) {
        this.dialogRef.close({ event: 'Cancel', data: data });
    }

}